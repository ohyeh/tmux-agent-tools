// `Host` for plain node (collector, TUI, MCP, CLI verbs). The engine-only capabilities
// answer observably: no submit, no in-process agents (p0-contract.md §9).
import { execFile } from 'node:child_process'
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { wrapperCall, type Host } from './workers.ts'

const NODE_FLOOR = [22, 18, 0]

export function nodeFloorError(article = 'the '): string | undefined {
  const version = process.versions.node
  const have = version.split('.').map(Number)
  const below = NODE_FLOOR.findIndex((n, i) => have[i]! !== n)
  if (below >= 0 && have[below]! < NODE_FLOOR[below]!) {
    return `node ${version} is below ${article}floor ${NODE_FLOOR.join('.')}`
  }
}
export type NodeHostOptions = {
  owner?: string
  cwd?: string
  /** File-backed store (UI preferences only, §1: the ledger never lives in a store). */
  storePath?: string
  submit?: Host['submit']
  log?: (text: string) => void
}

export function nodeHost(opts: NodeHostOptions = {}): Host {
  const log = opts.log ?? ((text: string) => process.stderr.write(`${text}\n`))
  const readStore = async (): Promise<Record<string, unknown>> => {
    if (!opts.storePath) return {}
    try {
      return JSON.parse(await readFile(opts.storePath, 'utf8')) as Record<string, unknown>
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
      throw error
    }
  }
  const writeStore = async (data: Record<string, unknown>) => {
    if (!opts.storePath) throw new Error('tmux-agent: this host has no store')
    const tmp = `${opts.storePath}.${process.pid}.tmp`
    await writeFile(tmp, JSON.stringify(data))
    await rename(tmp, opts.storePath)
  }
  const host: Host = {
    now: async () => Date.now(),
    owner: () => opts.owner,
    cwd: () => opts.cwd,
    envTmuxAgentDir: async () => process.env.TMUX_AGENT_DIR,
    envXdgStateHome: async () => process.env.XDG_STATE_HOME,
    envHome: async () => process.env.HOME,
    envPath: async () => process.env.PATH,
    envTermProgram: async () => process.env.TERM_PROGRAM,
    envTmuxPane: async () => process.env.TMUX_PANE,
    envTmuxSocket: async () => process.env.TMUX_AGENT_TMUX_SOCKET || process.env.TMUX?.split(',')[0],
    envSshTty: async () => process.env.SSH_TTY,
    envHcTerminal: async () => process.env.HC_TERMINAL_ID,
    read: path => readFile(path, 'utf8'),
    write: async (path, text) => {
      await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
      await writeFile(path, text)
    },
    stat: async path => {
      const st = await stat(path)
      return { mtimeMs: st.mtimeMs, size: st.size }
    },
    exists: async path =>
      stat(path).then(
        () => true,
        (error: NodeJS.ErrnoException) => {
          if (error.code === 'ENOENT') return false
          throw error
        },
      ),
    list: async path => (await readdir(path, { withFileTypes: true })).map(d => ({ name: d.name, kind: d.isDirectory() ? 'dir' : 'file' })),
    storeGet: async key => (await readStore())[key],
    storeSet: async (key, value) => writeStore({ ...(await readStore()), [key]: value }),
    storeKeys: async () => Object.keys(await readStore()),
    storeDelete: async key => {
      const data = await readStore()
      delete data[key]
      await writeStore(data)
    },
    submit: opts.submit ?? (async () => ({ drop: 'this host cannot submit a prompt' })),
    toast: text => log(text),
    log,
    // The same wrapper seam as the mod (workers.ts wrapperCall): binary + TMUX_AGENT_DIR.
    run: async (argv, cwd, timeoutMs) => {
      const call = await wrapperCall(host, argv)
      // ponytail: TMUX_AGENT_TMUX_SOCKET prefixes `tmux` with `-S` so a test can
      // drop TMUX and still miss the default server. Ceiling: `agent-tmux` execs
      // tmux itself and unsets TMUX, so it does not see this socket. Upgrade:
      // pass the same `-S` from the wrapper.
      const sock = process.env.TMUX_AGENT_TMUX_SOCKET
      const cmd = [...call.argv]
      if (sock && cmd[0] === 'tmux' && cmd[1] !== '-S' && cmd[1] !== '-L') cmd.splice(1, 0, '-S', sock)
      const env = call.env ? { ...process.env, ...call.env } : undefined
      return new Promise(resolve => {
        execFile(cmd[0]!, cmd.slice(1), { cwd, timeout: timeoutMs, encoding: 'utf8', ...(env ? { env } : {}) }, (error, stdout, stderr) => {
          const code = error ? (typeof error.code === 'number' ? error.code : -1) : 0
          // execFile's own flag for a child it killed at the ceiling: the only timeout evidence a caller gets.
          const timedOut = !!error && (error as { killed?: boolean }).killed === true
          // A signal ended the child: there is no exit code, so the result cannot prove the command finished.
          const signal = error ? (error as { signal?: string | null }).signal : undefined
          resolve({
            exitCode: code,
            stdout,
            stderr: stderr || (error && typeof error.code !== 'number' ? String(error) : ''),
            ...(timedOut ? { timedOut: true } : {}),
            ...(signal ? { signal } : {}),
          })
        })
      })
    },
    agentList: async () => [],
  }
  return host
}

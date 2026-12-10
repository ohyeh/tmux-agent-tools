import type {
  EngineInterface,
  HookFailure,
  ProcessRunResult,
  Register,
  RenderElement,
} from 'claude-code'
import {
  newGate,
  TOOL as CORE_TOOL,
  TELL_TOOL as CORE_TELL_TOOL,
  STOP_TOOL as CORE_STOP_TOOL,
  PEEK_TOOL as CORE_PEEK_TOOL,
  KEYS_TOOL as CORE_KEYS_TOOL,
  RELOAD_TOOL as CORE_RELOAD_TOOL,
  PANEL_TOOL as CORE_PANEL_TOOL,
  PEEK_DEFAULT,
  STATE_COLOR,
  PEEK_MAX,
  BASH_GATE_RE,
  HELP_RE,
  PANEL_KEY,
  FOLD_KEY,
  POLL_MS,
  ORPHAN_MS,
  MIRROR_MS,
  MIRROR_ROWS,
  STOP_CONFIRM_MS,
  STOP_REPEAT_MS,
  CLEAR_ID,
  PANEL_ACCENT,
  MIRROR_MIN_ROWS,
  HERDR_BAND_LINES,
  TERMINAL,
  NAME_RE,
  shq,
  type AssignInput,
  type TellInput,
  type StopInput,
  type PeekInput,
  type AwaitInput,
  awaitWorker,
  AWAIT_MAX_SECONDS,
  AWAIT_DEFAULT_SECONDS,
  type KeysInput,
  type Host,
  displayCells,
  padCells,
  agentTmuxShown,
  runnableCwd,
  wrapperCall,
  type Panel,
  type PanelRow,
  type Gate,
  parseJson,
  rootOf,
  readOrEmpty,
  type Finished,
  scan,
  outstanding,
  collectorDown,
  elapsed,
  panelRows,
  mirrorOf,
  mirrorProject,
  reconcile,
  type Outcome,
  setRows,
  othersLine,
  fitCells,
  rowGlyph,
  rowLabel,
  clearButtonLabel,
  stopButtonLabel,
  agentTmuxBin,
  readHc,
  herdrLabel,
  hcId,
  hcFinished,
  mirrorHc,
  stopHc,
  sendHc,
  interruptHc,
  isOwnHc,
  type HcAgent,
  claimTui,
  releaseTui,
  ageText,
  focusTui,
  openInTerminal,
  dropLaunchFile,
  isPaneId,
  tuiLaunchPath,
  appLabel,
  processId,
  TUI_PENDING_MS,
  rememberPanel,
  tellWorker,
  stopAll,
  stopWorker,
  cancelEpisode,
  unlockWorker,
  peekWorker,
  peekProject,
  pressKeys,
  trustWorkerHooks,
  idOf,
  interruptWorker,
  heartbeat,
  handoffOwner,
  reconcileOnce,
  assignWorker,
  assignHc,
  hcFirst,
  resumeWorker,
  KEYS_ALLOWED,
  type TmuxDispatch as CoreDispatch,
  type TmuxStalled as CoreStalled,
} from './lib/workers.ts'
import type { TmuxDispatch, TmuxStalled } from '../types'

/**
 * The mod's own version, printed in the panel title so a session can tell which
 * code it is running. Observed 2026-09-18: a session reloaded after the 0.7.1
 * update and its panel still showed the 0.7.0 bug, and nothing on screen said
 * which code had drawn it. `test-version-sync-smoke` holds this to
 * `.claude-plugin/plugin.json`.
 */
const MOD_VERSION = '0.57.10'

/**
 * A cut stdout (over the engine's 4 MiB limit, 2.1.287 `isStdoutTruncated`) is not an answer:
 * the caller sees a rejection, as for a failed run, so a partial `tmux ls` never replaces the
 * fleet (Sol r9). The mod's captures are one screen, so this only fires on a broken child.
 */
/**
 * The engine's `$.process.run` rejects when the child cannot start, is aborted, or is still running at the
 * ceiling. Read out of the 2.1.330 engine (`M3a`): all three throw one `HooksError` built by
 * `DVe(name, method, command)` — `failed to start: …`, `aborted`, or `aborted: still running after <N>ms` —
 * so no structured timeout signal exists to read. Nothing here classifies that text: a
 * rejection travels on untouched, and a write that ends without an exit code is the
 * caller's to report as delivery unknown.
 */
async function wholeRun(argv: readonly string[], ran: Promise<{ exitCode: number; stdout: string; stderr: string; isStdoutTruncated: boolean }>) {
  const r = await ran
  if (r.isStdoutTruncated) throw new Error(`${argv[0]}: stdout over the 4 MiB output limit was cut; not an answer`)
  return r
}

// Tool names as literals here: the engine resolves a `tool.call` matcher only
// from a constant in this file (imported ones validate as `tool=?`). The core
// keeps its copy for the text it writes; this check fails typecheck on drift.
/** The core's log lines start with `tmux-agent: ` for the node hosts' log files; `$.ui.log` adds the plugin name itself. */
const engineLine = (text: string) => text.replace(/^tmux-agent: /, '')
const TOOL = 'mcp__tmux-agent__assign'
const TELL_TOOL = 'mcp__tmux-agent__tell'
const STOP_TOOL = 'mcp__tmux-agent__stop'
const PEEK_TOOL = 'mcp__tmux-agent__peek'
const KEYS_TOOL = 'mcp__tmux-agent__keys'
const RELOAD_TOOL = 'mcp__tmux-agent__reload'
const PANEL_TOOL = 'mcp__tmux-agent__panel'
const AWAIT_TOOL = 'mcp__tmux-agent__await'
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
// The $.tmux contract (types/index.d.ts) must stay self-contained, so it restates
// the record types; these two lines hold it to the core's definitions.
const TOOL_NAMES_MATCH_CORE: Same<
  [typeof TOOL, typeof TELL_TOOL, typeof STOP_TOOL, typeof PEEK_TOOL, typeof KEYS_TOOL, typeof RELOAD_TOOL, typeof PANEL_TOOL],
  [typeof CORE_TOOL, typeof CORE_TELL_TOOL, typeof CORE_STOP_TOOL, typeof CORE_PEEK_TOOL, typeof CORE_KEYS_TOOL, typeof CORE_RELOAD_TOOL, typeof CORE_PANEL_TOOL]
> = true
const CONTRACT_MATCHES_CORE: Same<[TmuxDispatch, TmuxStalled], [CoreDispatch, CoreStalled]> = true
void TOOL_NAMES_MATCH_CORE
void CONTRACT_MATCHES_CORE
const RUNTIME_LINE = /^\s*runtime:\s*tmux\/(\S+)\s*$/m
const WAITER_TYPE = 'tmux-agent:tmux-waiter'
const WAITER_SYSTEM = [
  'You wait for one tmux worker this plugin already launched. You do not do the task.',
  'You have Bash only. Do not edit files and do not talk to the worker.',
  'Follow the user message: one Bash poll at a time, then answer with the worker name, status, summary, and result path. Nothing else.',
].join('\n')

function stripRuntimeLine(prompt: string): string {
  return prompt.split('\n').filter(line => !RUNTIME_LINE.test(line)).join('\n')
}

/**
 * Settings PreToolUse hooks never fire for a mod's tools, so the review-dispatch gate
 * named by TMUX_AGENT_DISPATCH_GATE runs here, before every model-initiated dispatch,
 * with a PreToolUse-shaped stdin. Unset: no gate. Exit 2: deny with its stderr. Exit 0:
 * allow, its stderr as `note`. Anything else (missing file, other exit, spawn error,
 * timeout) denies: a broken gate must not pass silently.
 */
async function runDispatchGate(
  $: Pick<EngineInterface, 'env' | 'fs' | 'process'>,
  toolName: string,
  input: Record<string, string>,
  session: { id?: string; cwd?: string },
): Promise<{ deny: string } | { note?: string }> {
  const gatePath = await $.env.get('TMUX_AGENT_DISPATCH_GATE')
  if (!gatePath) return {}
  if (!(await $.fs.exists(gatePath))) return { deny: `tmux-agent: dispatch gate ${gatePath} (TMUX_AGENT_DISPATCH_GATE) does not exist` }
  const stdin = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: toolName, tool_input: input, session_id: session.id ?? '', cwd: session.cwd ?? '' })
  let r: ProcessRunResult
  try {
    r = await $.process.run(['bash', gatePath], { stdin })
  } catch (error) {
    return { deny: `tmux-agent: dispatch gate ${gatePath} did not run (${error instanceof Error ? error.message : String(error)})` }
  }
  const stderr = r.stderr.trim()
  if (r.exitCode === 2) return { deny: stderr || `tmux-agent: dispatch gate ${gatePath} denied (exit 2, no reason)` }
  if (r.exitCode !== 0) return { deny: `tmux-agent: dispatch gate ${gatePath} failed (exit ${r.exitCode})${stderr ? `: ${stderr}` : ''}` }
  return stderr ? { note: stderr } : {}
}

/** A spawn's description, reduced to a worker base name. Empty or illegal → `worker`. */
function workerBase(description: string): string {
  const raw = description.replace(/[^A-Za-z0-9_.-]/g, '').replace(/^[^A-Za-z0-9]+/, '').slice(0, 64)
  return NAME_RE.test(raw) ? raw : 'worker'
}

/**
 * The waiter's one user turn. Paths are absolute.
 * ponytail: the 60-minute cap is this instruction, not a timer in the mod. A waiter
 * that ignores it stays until the engine ends it; the collector then delivers with prompt.submit.
 */
function waiterPrompt(stateDir: string, name: string): string {
  const result = `${stateDir}/result.json`
  const exit = `${stateDir}/launch.exit`
  const log = `${stateDir}/mod-assign.log`
  // agent-tmux writes result.json as `pending` at launch: only a terminal status ends
  // the wait (live 2026-09-26 a waiter saw the placeholder and answered `pending`).
  const done = `grep -Eq '"status"[[:space:]]*:[[:space:]]*"(${[...TERMINAL].join('|')})"' ${shq(result)} 2>/dev/null`
  const poll = `for i in $(seq 1 108); do ${done} && break; [ -f ${shq(exit)} ] && [ "$(cat ${shq(exit)})" != 0 ] && break; sleep 5; done`
  return [
    `Wait for tmux worker "${name}".`,
    `Result file: ${result}`,
    `Launch exit file: ${exit}`,
    `Launch log: ${log}`,
    'Run ONE Bash call at a time. Each call must finish within 540 seconds. Set the Bash tool timeout to 600000.',
    'The command is:',
    poll,
    'Repeat that Bash call until result.json has a final status (success, failed, blocked, needs-input) or the launch failed. A `pending` status is not final. Stop after 60 minutes regardless.',
    `Then cat ${shq(result)}. If the launch failed (launch.exit exists and is not 0, or result.json is missing), cat the tail of ${shq(log)} instead.`,
    `Answer with only: worker name ${name}, status, summary, and result path ${result}. Nothing else.`,
  ].join('\n')
}
export const register: Register = on => {
  // Per activation, shared by every entry point below.
  /** When the rows were last read (ms). The header prints its age; a stuck read makes it grow (BD7). */
  let rowsAt: number | undefined
  const panel: Panel = { open: false, rows: [], all: [], showAll: false, generation: 0, internal: 0, internalMissLogged: false }
  /**
   * The bound world, kept at activation scope because the panel's command hook
   * needs it too and `engine.create` is the only place it can be built.
   */
  let world: Host | undefined
  /**
   * `$.agent.list` is on the session `$`, not on `engine.create`'s `$`
   * (`NoEngineInterface`). The panel's host is built at `engine.create`, so it
   * calls through this slot, which `session.start` fills.
   */
  let listAgents: Host['agentList'] = () => Promise.reject(new Error('tmux-agent: agent.list before the session binds'))
  let sessionCwd: string | undefined
  let sessionId: string | undefined
  const previousOwners = new Set<string>()
  let identityRead: Promise<unknown> = Promise.resolve()
  /** session.start fires once per load, not on /resume; read the live id at every entry. */
  const idNow = (ask: () => Promise<string>): Promise<string | undefined> => {
    const read = identityRead.then(async () => {
      const id = await ask()
      if (!id) return sessionId
      if (sessionId && sessionId !== id) previousOwners.add(sessionId)
      sessionId = id
      previousOwners.delete(id)
      if (world) for (const from of previousOwners) {
        if (await handoffOwner(world, from, id)) previousOwners.delete(from)
      }
      return sessionId
    })
    identityRead = read.catch(error => world?.log(`tmux-agent: session identity refresh failed: ${String(error)}`))
    return read
  }
  /** False after a failed `$.agent.register`: the spawn hook then denies, as 0.9 did. */
  let waiterReady = false
  let waiterRegisterLogged = false
  const gate: Gate = newGate()
  /**
   * A hook that throws or overruns is absent: the engine runs `next(e)` for it, so a
   * refused call would pass. Each gating hook takes a `.catch` that logs why, then answers.
   * shortcut: logs through the bound host, so a failure before the session binds is not
   * logged (the answer still says why); log through `$` if that case ever matters.
   */
  const hookFailed = (where: string, error: HookFailure): string => {
    const why = error.message ? `${error.kind}: ${error.message}` : error.kind
    try {
      world?.log(`${where} hook failed (${why})`)
    } catch {
      // A surface with no log keeps the answer the handler gives.
    }
    return why
  }
  /** The answer of a tool this mod serves, when its hook failed: why, never a bare error. */
  const toolFailed = (tool: string, error: HookFailure) => ({
    deny: `tmux-agent: ${tool} failed (${hookFailed(tool, error)}); it may have partly run — check /workers or ${PEEK_TOOL} before repeating it`,
  })
  /**
   * Worker notices reach the running turn. `$.prompt.submit` is a turn of its own,
   * once the session is idle, so a worker that finished mid-turn waited for that
   * turn to end (live 2026-10-03: 20 min). While the main loop's turn runs,
   * `submit` parks the notice: the next main-loop tool result carries it as
   * context, or the turn's end submits it. Core acks only on the answer `submit`
   * resolves, so exactly-once stays in core.
   */
  let mainTurn = false
  type Parked = {
    text: string
    at?: number
    prompt: Host['submit']
    resolve: (answer: Awaited<ReturnType<Host['submit']>>) => void
    reject: (error: unknown) => void
  }
  const parked: Parked[] = []
  const submitVia = (prompt: Host['submit'], now: () => Promise<number>): Host['submit'] => async text => {
    if (!mainTurn) return prompt(text)
    // Parked before any await, so a turn that ends meanwhile still flushes it;
    // the time it was ready lands after, for the stamp.
    let item!: Parked
    const answer = new Promise<Awaited<ReturnType<Host['submit']>>>((resolve, reject) => {
      item = { text, prompt, resolve, reject }
      parked.push(item)
    })
    // A clock that fails costs only the stamp; a throw here would read as a
    // refusal while the notice stays parked and is delivered anyway.
    item.at = await now().catch(() => undefined)
    return answer
  }
  const hhmm = (ms: number) => new Date(ms).toTimeString().slice(0, 5)
  /** The notice as delivered: when it was ready and when it reached the session. */
  const stamped = (p: Parked, now: number) => {
    if (p.at === undefined) return p.text
    const min = Math.floor((now - p.at) / 60_000)
    return min >= 1 ? `${p.text}\n(ready ${hhmm(p.at)}, delivered ${hhmm(now)}: ${min} min later)` : p.text
  }
  // turn.step carries agentId (absent on the main loop) on every model request.
  on('turn.step', async function* ($, e, next) {
    if (!e.agentId) mainTurn = true
    return yield* next(e)
  })
  // Every end of a turn (answer, aborted, error, refusal) fires this, so a parked
  // notice never outlives its turn. It is released before the hooks beneath run:
  // one of them may await reconcile, whose pass waits on this very submit. The
  // submit is not awaited here: it resolves once the session is idle, which
  // waits for this hook.
  on('turn.complete', async ($, e, next) => {
    if (!(e as { agentId?: string }).agentId) {
      mainTurn = false
      const now = await $.clock.now()
      for (const p of parked.splice(0)) void p.prompt(stamped(p, now)).then(p.resolve, p.reject)
    }
    return next(e)
  })
  // Registered before every other tool.call hook, so it wraps their results too.
  // Only the model's own call (origin engine): a plugin's `$.tool.call` result
  // carries no context to the model.
  on('tool.call', async ($, e, next) => {
    const r = await next(e)
    if (next.origin.plugin !== 'engine' || (e as { agentId?: string }).agentId || !parked.length || !r || (r as { deny?: string }).deny !== undefined) return r
    const now = await $.clock.now()
    const items = parked.splice(0)
    for (const p of items) p.resolve({})
    const done = r as { context?: readonly string[] }
    return { ...r, context: [...(done.context ?? []), items.map(p => stamped(p, now)).join('\n\n')] } as typeof r
  }).catch(($, e, next) => {
    // Only notices ride on this hook: the call itself goes on (a replay when it already ran).
    hookFailed('tool.call notice', next.error)
    return next(e)
  })
  /**
   * `/workers probe on|off|show`: which surfaces this session's band reaches, for the
   * desktop and mobile live runs (plan-app-surfaces A1). Off unless turned on; the
   * on/off state and epoch live in `$.store` per session id, the events in
   * `<state root>/<session id>/surfaces.jsonl`. `$.fs.write` replaces the whole file,
   * so every step runs on one chain, and a line is kept only once its write landed.
   */
  /** `lost`/`lastError` are kept with the epoch, so a hot reload cannot reset the loss count to 0. */
  type ProbeState = { on: boolean; epoch: string; start: number; lost?: number; lastError?: string }
  // ponytail: one epoch is capped at 1 MiB (the fs limit is 4 MiB per read/write) and a fresh
  // `on` drops older epochs; raise the cap if a live run ever needs more lines.
  const PROBE_MAX_BYTES = 1 << 20
  /** After a failed load, render and attach retry no sooner than this; a command always retries. */
  const PROBE_RETRY_MS = 10_000
  const probe = {
    sid: undefined as string | undefined,
    state: undefined as ProbeState | undefined,
    path: '',
    lines: [] as string[],
    rendered: new Set<string>(),
    /** Every lost observation of this epoch stays counted until a fresh `on`: absence is not proof while it is not 0. */
    errors: 0,
    lastError: '',
    loadError: '',
    loadFailedAt: -Infinity,
    /** Observations dropped while no load had succeeded; charged to the epoch once one does (if it is on). */
    missed: 0,
    /** Set when a loss could not be saved with the epoch: the count shown may be low. */
    lossUnsaved: false,
    /**
     * Set when this activation bound an epoch it did not start (a hot reload or a new process),
     * on or off: a loss the earlier activation could not save leaves no trace, so this epoch
     * cannot prove an absence. Only a fresh `on` clears it; `off` keeps it.
     */
    restored: false,
    chain: Promise.resolve() as Promise<unknown>,
  }
  const probeKey = (sid: string) => `probe:${sid}`
  /** Appends `step` to the chain; the chain itself never rejects. */
  const probeRun = <T>(step: () => Promise<T>): Promise<T> => {
    const done = probe.chain.then(step)
    probe.chain = done.catch(() => undefined)
    return done
  }
  const probeErr = (what: string, error: unknown) => `${what}: ${error instanceof Error ? error.name : typeof error}: ${String(error)}`
  /** The prerequisites, as a blocker sentence; nothing is guessed. */
  const probePrereq = async (): Promise<{ sid: string; root: string } | string> => {
    const w = world
    if (!w) return 'the mod did not bind (prerequisite)'
    if (!sessionId) return 'no session id yet (prerequisite)'
    const root = await rootOf(w)
    if (!root) return 'no state root: TMUX_AGENT_DIR, XDG_STATE_HOME and HOME are all unset (prerequisite)'
    return { sid: sessionId, root }
  }
  /**
   * Binds the probe to this session (again after a hot reload). Only a complete load binds;
   * a failure is a named storage blocker and stays retryable. A file that is there but cannot
   * be read is never taken as empty: rewriting it would erase its evidence.
   */
  const probeLoad = async (): Promise<string> => {
    const pre = await probePrereq()
    if (typeof pre === 'string') return pre
    if (probe.sid === pre.sid) return ''
    const w = world!
    const path = `${pre.root}/${pre.sid}/surfaces.jsonl`
    let saved: unknown
    let text: string
    try {
      saved = await w.storeGet(probeKey(pre.sid))
    } catch (error) {
      return probeErr('probe store read', error)
    }
    try {
      text = await w.read(path)
    } catch (error) {
      if (await w.exists(path).catch(() => true)) return probeErr(`probe read ${path}`, error)
      text = ''
    }
    const st = saved && typeof saved === 'object' ? (saved as ProbeState) : undefined
    const lines = text.split('\n').filter(Boolean)
    probe.sid = pre.sid
    probe.state = st
    probe.path = path
    probe.lines = lines
    probe.rendered = new Set(
      lines.flatMap(l => {
        const j = parseJson(l) as { epoch?: unknown; kind?: unknown; surface?: unknown } | undefined
        return j?.epoch === st?.epoch && j?.kind === 'render' && typeof j?.surface === 'string' ? [j.surface] : []
      }),
    )
    probe.errors = st?.lost ?? 0
    probe.lastError = st?.lastError ?? ''
    probe.restored = st !== undefined
    if (probe.missed && st?.on) await probeLost(`probe load failed while observing (${probe.missed} dropped): ${probe.loadError}`, probe.missed)
    probe.missed = 0
    probe.loadError = ''
    return ''
  }
  /** Loads for a hook caller: a failed load is retried after PROBE_RETRY_MS, not on every render. */
  const probeLoadQuiet = async (): Promise<boolean> => {
    const w = world
    if (probe.loadError && w && (await w.now()) - probe.loadFailedAt < PROBE_RETRY_MS) {
      probe.missed += 1
      return false
    }
    const blocker = await probeLoad()
    if (!blocker) return true
    probe.missed += 1
    probe.loadError = blocker
    probe.loadFailedAt = w ? await w.now() : 0
    return false
  }
  /** Counts `n` lost observations and saves the count with the epoch; a failed save is shown, never hidden. */
  const probeLost = async (error: string, n = 1): Promise<void> => {
    probe.errors += n
    probe.lastError = error
    const w = world
    if (!w || !probe.sid || !probe.state) return
    probe.state = { ...probe.state, lost: probe.errors, lastError: error }
    try {
      await w.storeSet(probeKey(probe.sid), probe.state)
    } catch {
      probe.lossUnsaved = true
    }
  }
  /** One event, when the probe is on; `once` de-dups within the epoch (a render per surface). */
  const probeNote = (fields: Record<string, unknown>, once?: string): Promise<void> =>
    probeRun(async () => {
      if (!(await probeLoadQuiet())) return
      const w = world
      if (!w || !probe.state?.on || !probe.path) return
      if (once && probe.rendered.has(once)) return
      const line = JSON.stringify({ epoch: probe.state.epoch, at: new Date(await w.now()).toISOString(), ...fields })
      const text = `${[...probe.lines, line].join('\n')}\n`
      if (new TextEncoder().encode(text).length > PROBE_MAX_BYTES) {
        await probeLost(`probe capacity: this epoch is over ${PROBE_MAX_BYTES} bytes; /workers probe on starts a fresh one`)
        return
      }
      try {
        await w.write(probe.path, text)
        probe.lines.push(line)
        if (once) probe.rendered.add(once)
      } catch (error) {
        await probeLost(probeErr('probe write', error))
      }
    })
  /** What `show` prints: the latest epoch's summary (an absence verdict reads this), then its last 20 lines. */
  const probeShow = (): string => {
    const st = probe.state
    const mine = probe.lines.filter(l => (parseJson(l) as { epoch?: unknown } | undefined)?.epoch === st?.epoch)
    const count = new Map<string, number>()
    for (const l of mine) {
      const j = parseJson(l) as { kind?: unknown; surface?: unknown } | undefined
      const k = `${String(j?.kind)}${typeof j?.surface === 'string' ? `:${j.surface}` : ''}`
      count.set(k, (count.get(k) ?? 0) + 1)
    }
    const summary = st ? [...count].map(([k, n]) => `${k}×${n}`).join(' · ') || 'nothing yet' : ''
    return [
      `probe: session ${probe.sid ?? '(none)'} · ${st?.on ? 'on' : 'off'} · epoch ${st?.epoch ?? '(none)'}` +
        `${st ? ` since ${new Date(st.start).toISOString()}` : ''} · mod ${MOD_VERSION}`,
      `lost observations this epoch: ${probe.errors}${probe.lossUnsaved ? '+ (a loss could not be saved; the count may be low)' : ''}` +
        `${probe.errors || probe.lossUnsaved ? ` (last: ${probe.lastError}) — an absence below is not proof` : ''}`,
      ...(st && probe.restored
        ? ['restored after a reload: a loss before it may be unsaved — an absence below is not proof; /workers probe on starts a clean epoch']
        : []),
      ...(st ? [`this epoch, all lines: ${summary}`] : []),
      `file: ${probe.path || '(none)'}`,
      ...(st ? mine.slice(-20) : []),
    ].join('\n')
  }

  on('engine.create', async ($, e, next) => {
    const beneath = await next(e)
    const host: Host = {
      now: () => beneath.clock.now(),
      owner: () => sessionId,
      cwd: () => sessionCwd,
      envTmuxAgentDir: () => beneath.env.get('TMUX_AGENT_DIR'),
      envXdgStateHome: () => beneath.env.get('XDG_STATE_HOME'),
      envHome: () => beneath.env.get('HOME'),
      envPath: () => beneath.env.get('PATH'),
      envTermProgram: () => beneath.env.get('TERM_PROGRAM'),
      // The band never asks for the pane or socket here; keep the permission surface narrow.
      envTmuxPane: async () => undefined,
      envTmuxSocket: async () => undefined,
      envSshTty: () => beneath.env.get('SSH_TTY'),
      envHcTerminal: () => beneath.env.get('HC_TERMINAL_ID'),
      read: path => beneath.fs.read(path),
      write: (path, text) => beneath.fs.write(path, text),
      stat: path => beneath.fs.stat(path),
      exists: path => beneath.fs.exists(path),
      list: path => beneath.fs.list(path),
      storeGet: key => beneath.store.get(key),
      storeSet: (key, value) => beneath.store.set(key, value),
      storeKeys: () => beneath.store.keys(),
      storeDelete: key => beneath.store.delete(key),
      submit: submitVia(text => beneath.prompt.submit({ text }), () => beneath.clock.now()),
      toast: text => beneath.ui.toast(text),
      log: text => beneath.ui.log(engineLine(text)),
      run: async (argv, cwd, timeoutMs) => {
        const call = await wrapperCall(host, argv)
        return wholeRun(call.argv, beneath.process.run(call.argv, { cwd: await runnableCwd(host, cwd), timeoutMs, ...(call.env ? { env: call.env } : {}) }))
      },
      agentList: () => listAgents(),
    }
    world = host
    // A hot reload re-runs engine.create but not session.start, so the ids
    // would stay unset until the next session; ask the engine here as well.
    void idNow(() => beneath.session.id()).catch(() => undefined)
    void beneath.session.cwd().then(cwd => { sessionCwd ||= cwd }).catch(() => undefined)
    const tmux: EngineInterface['tmux'] = {
      outstanding: () => outstanding(host),
      // The early id read above can land before the engine answers it (a hot reload,
      // a harness that binds hooks late): ask again, since no id means no collecting (§3).
      reconcile: async () => {
        await idNow(() => beneath.session.id())
        return reconcileOnce(host, gate)
      },
      stalled: async () => [...gate.stalled.values()],
    }
    return { ...beneath, tmux }
  })

  on('session.start', async ($, e, next) => {
    sessionCwd = e.cwd
    // The transcript's name. A missing id stays missing: assign and tell refuse,
    // and `idNow` stores the real id when the engine answers (§3). Never mint `local-*`.
    sessionId = (await $.session.id().catch(() => undefined)) || undefined
    listAgents = () => $.agent.list()
    try {
      await $.agent.register({
        name: 'tmux-waiter',
        description: 'tmux-agent internal: waits for one tmux worker result. The mod dispatches it for a `runtime: tmux/<profile>` brief; never call it directly',
        prompt: WAITER_SYSTEM,
        tools: ['Bash'],
        model: 'sonnet',
        omitClaudeMd: true,
      })
      waiterReady = true
    } catch (error) {
      if (!waiterRegisterLogged) {
        waiterRegisterLogged = true
        const kind = error instanceof Error ? error.name : typeof error
        try {
          await $.ui.log(`tmux-waiter register failed: ${kind}: ${String(error)}`)
        } catch {
          // The spawn hook still denies. A surface with no log does not take the session down.
        }
      }
    }
    const host: Host = {
      now: () => $.clock.now(),
      owner: () => sessionId,
      cwd: () => sessionCwd,
      envTmuxAgentDir: () => $.env.get('TMUX_AGENT_DIR'),
      envXdgStateHome: () => $.env.get('XDG_STATE_HOME'),
      envHome: () => $.env.get('HOME'),
      envPath: () => $.env.get('PATH'),
      envTermProgram: () => $.env.get('TERM_PROGRAM'),
      // The band never asks for the pane or socket here; keep the permission surface narrow.
      envTmuxPane: async () => undefined,
      envTmuxSocket: async () => undefined,
      envSshTty: () => $.env.get('SSH_TTY'),
      envHcTerminal: () => $.env.get('HC_TERMINAL_ID'),
      read: path => $.fs.read(path),
      write: (path, text) => $.fs.write(path, text),
      stat: path => $.fs.stat(path),
      exists: path => $.fs.exists(path),
      list: path => $.fs.list(path),
      storeGet: key => $.store.get(key),
      storeSet: (key, value) => $.store.set(key, value),
      storeKeys: () => $.store.keys(),
      storeDelete: key => $.store.delete(key),
      submit: submitVia(text => $.prompt.submit({ text }), () => $.clock.now()),
      toast: text => $.ui.toast(text),
      log: text => $.ui.log(engineLine(text)),
      run: async (argv, cwd, timeoutMs) => {
        const call = await wrapperCall(host, argv)
        return wholeRun(call.argv, $.process.run(call.argv, { cwd: await runnableCwd(host, cwd), timeoutMs, ...(call.env ? { env: call.env } : {}) }))
      },
      agentList: () => listAgents(),
    }

    await $.command.register({
      name: 'workers',
      description: 'Show or hide the workers panel; /workers N selects row N, /workers stop <name>, /workers tell <name> <text>, /workers cancel <name> <seq>, /workers unlock <name> [confirm], /workers probe on|off|show, /workers hide',
    })

    await $.tool.register({
      name: 'assign',
      description:
        'Dispatch a brief to an agent-tmux worker and treat it as a teammate. profile is any agent-tmux ' +
        'cli or profile name: codex, agy, cursor, grok, claude, or a custom ~/.config/agent-tmux/profiles/<name>.conf ' +
        '(e.g. a second claude started with its own --settings file through a provider gateway). Returns at once; ' +
        'the collector session reconciles result.json and submits a prompt when the worker finishes. ' +
        'Follow up with mcp__tmux-agent__tell, dismiss with mcp__tmux-agent__stop. ' +
        'The default first=hc tries herdr-core for claude, codex, grok or agy profiles and falls back to tmux before launch if hc is unavailable or ineligible. An hc receipt names the hc commands to use. Set first=tmux or TMUX_AGENT_FIRST=tmux to try tmux first. ' +
        'brief must contain GOAL, ACCEPTANCE, REPORT and a non-empty MODEL section. MODEL: current-system Mermaid with transitions/invariants, a system-model.json path, or none — reason for read-only/search work.',
      inputSchema: {
        type: 'object',
        properties: {
          profile: { type: 'string', description: 'agent-tmux profile or cli name' },
          name: {
            type: 'string',
            description: 'worker base name; a 5-character suffix is added after a dot (e.g. review → review.k3x9a) — use the name the receipt returns for every later call',
          },
          dir: { type: 'string', description: 'absolute working directory for the worker' },
          brief: {
            type: 'string',
            description:
              'the task, with GOAL, ACCEPTANCE, REPORT and non-empty MODEL sections; MODEL holds current-system Mermaid plus transitions/invariants, a system-model.json path, or none — reason for read-only/search work; the wrapper prepends the result.json path and scope instructions',
          },
        },
        required: ['profile', 'name', 'dir', 'brief'],
      },
    })

    await $.tool.register({
      name: 'tell',
      description:
        'Send a follow-up to a worker this session dispatched (the name assign returned, or a /workers row). ' +
        'Starts a new episode: its result.json is reset and the collector wakes you again when the worker ' +
        'answers. Use it to give a teammate its next task or a correction.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'worker name as dispatched (e.g. review.k3x9a)' },
          text: { type: 'string', description: 'the message; multi-line is fine' },
        },
        required: ['name', 'text'],
      },
    })

    await $.tool.register({
      name: 'stop',
      description:
        'Stop a worker this session dispatched and drop it from the panel. Nothing further will be ' +
        "delivered for it; read its result.json first if you still need it. `all: true` stops every worker " +
        'of this project that still has a tmux session — the ones you forgot to close — and removes this ' +
        'session\'s own finished hc terminals (`hc rm`).',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'worker name as dispatched' },
          all: { type: 'boolean', description: 'stop every live worker of this project instead of one' },
        },
      },
    })

    await $.tool.register({
      name: 'await',
      description:
        'Wait for one episode of a worker and return its result in THIS loop — for a workflow agent or subagent, ' +
        'whose result the collector would otherwise deliver only to the owner session. Blocks up to max_seconds, ' +
        `then returns the terminal result, or pending with a progress snapshot (call again). A read: it acks nothing, ` +
        'so the owner session still gets one notice. In the main loop, peek once and watch its product files, then end the turn; the collector wakes you on its result.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'worker name as the assign receipt returned it' },
          seq: { type: 'number', description: 'episode number (1 = the assign, each tell adds one); default the latest' },
          max_seconds: { type: 'number', description: `seconds to wait (default ${AWAIT_DEFAULT_SECONDS}, max ${AWAIT_MAX_SECONDS})` },
        },
        required: ['name'],
      },
    })

    await $.tool.register({
      name: 'peek',
      description:
        'Look at a worker mid-flight, or at a project tmux session currently listed on /workers: ' +
        'the last N lines of its pane (ANSI stripped). A worker also reports running, idle, gone, or needs input. ' +
        'One call, one snapshot; do not loop on it — the collector wakes this session when a worker finishes. ' +
        'A name that is neither a worker nor a current project row is refused.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'worker name as dispatched' },
          lines: { type: 'number', description: `pane lines to return (default ${PEEK_DEFAULT}, max ${PEEK_MAX})` },
        },
        required: ['name'],
      },
    })

    await $.tool.register({
      name: 'reload',
      description:
        'Reload this session\'s plugins and skills, so an update already installed with `claude plugin update` ' +
        'or `npx skills update -g` takes effect without a restart. Runs /reload-plugins, then /reload-skills, ' +
        'once the current turn ends; the panel title then shows the new mod version.',
      inputSchema: { type: 'object', properties: {} },
    })

    await $.tool.register({
      name: 'panel',
      description:
        'Open or close the workers panel above the prompt, the same as the person typing /workers. ' +
        'Open it after assigning workers so the person can watch them.',
      inputSchema: {
        type: 'object',
        properties: { action: { type: 'string', enum: ['open', 'close'], description: 'default open' } },
      },
    })

    await $.tool.register({
      name: 'keys',
      description:
        'Press keys in a worker pane to answer a trust/permission/login dialog it is parked on. ' +
        `Allowed: ${[...KEYS_ALLOWED].join(' ')}. Peek first; keys is not how you talk to a worker — tell is.`,
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'worker name as dispatched' },
          keys: { type: 'array', items: { type: 'string' }, description: 'tmux key names, pressed in order' },
        },
        required: ['name', 'keys'],
      },
    })

    // The clock is NOT gated on a pane being open: waking a session nobody is
    // watching is the whole point, and `plugin-authoring` ("Work that outlives a
    // dispatch") names session.start + clock.every + prompt.submit as the way.
    //
    // Every session collects (0.7.0): a session that can dispatch but never
    // collects hands the result back to the person, which is the gap this mod
    // exists to close. Per-session acks (0.5.2) and owner-only delivery (0.6.0)
    // keep several collectors from duplicating.
    // The folded header (counts and their age) refreshes once a minute: every poll cost a folded session
    // ~25 s of CPU per 120 s more than a hidden one (#12, 2026-12-11). The header shows its age.
    const FOLDED_REFRESH_MS = 60_000
    let foldedAt = 0
    $.clock.every(POLL_MS, async () => {
      await idNow(() => $.session.id())
      const refreshFolded = panel.folded ? panel.refresh : undefined
      await reconcileOnce(host, gate)
      if (panel.folded && panel.refresh === refreshFolded && Date.now() - foldedAt >= FOLDED_REFRESH_MS) {
        foldedAt = Date.now()
        void refreshFolded?.()
      }
    })
    // The heartbeat on its own clock: reconcileOnce joins an in-flight pass, so
    // one pass slower than ORPHAN_MS (stall probes over a busy fleet) stopped the
    // beat, and a second session in this repo adopted — and took the delivery of
    // — workers this live session dispatched (observed 2026-09-26). A paused
    // collector still goes quiet on purpose, so its workers can be adopted.
    $.clock.every(POLL_MS, async () => {
      await idNow(() => $.session.id())
      if (!gate.paused || (gate.session !== undefined && gate.session !== host.owner())) await heartbeat(host, gate)
    })
    // A killed own hc worker is closed: `hc rm` its record too, so finished rows do not pile up in /workers
    // and workers-tui. A row that ended by itself stays (its screen can be the only copy of its result), and
    // so do the rows already killed at the first sweep: clearing those is `[ clear ]`, the person's call.
    let hcKept: Set<string> | undefined
    let sweepMissLogged = false
    $.clock.every(POLL_MS, async () => {
      try {
        const me = await host.envHcTerminal()
        if (!me) return
        const killed = ((await readHc(host)) ?? []).filter(a => a.parent === me && a.address !== me && hcFinished(a) && a.reason === 'killed')
        if (!hcKept) {
          hcKept = new Set(killed.map(a => a.address))
          return
        }
        for (const a of killed) {
          if (hcKept.has(a.address)) continue
          const out = await stopHc(host, a)
          // A failed rm is tried once: the row stays for `[ clear ]` and the log says why.
          if (!out.ok) {
            hcKept.add(a.address)
            host.log(`tmux-agent: ${out.text}`)
          }
        }
      } catch (error) {
        // Once per session, as the band's hc ls read: a slow remote hc machine timed out every tick and logged every tick.
        if (!sweepMissLogged) {
          sweepMissLogged = true
          host.log(`tmux-agent: killed hc sweep failed: ${String(error)}`)
        }
      }
    })

    // Catch up on whatever finished while no collector was alive, through the same
    // gate the tick uses: a slow startup scan is joined, never duplicated.
    // The startup scan does NOT probe for stalls: `session.start` is on the
    // engine's hook budget, and a sweep of subprocesses is exactly what overruns
    // it. The tick picks them up ten seconds later, which is soon enough for a
    // condition measured in quarter-hours.
    await reconcileOnce(host, gate, false)

    // The panel is there from the session start (and again after a reload), folded until the person opens it,
    // unless they hid it in this session: through the same code /workers runs.
    const hidden = await host.storeGet(PANEL_KEY).catch((error: unknown) => {
      host.log(`tmux-agent: panel state unreadable: ${String(error)}`)
      return undefined
    })
    panel.folded = (await host.storeGet(FOLD_KEY).catch(() => undefined)) !== 'open'
    if (!(Array.isArray(hidden) && hidden.includes(sessionId))) {
      $.clock.after(0, async () => {
        if (panel.open) return
        const failed = await openPanel(
          () => void $.ui.invalidate('ui.render'),
          (ms, fn) => $.clock.every(ms, fn),
        ).catch((err: unknown) => String(err))
        if (failed) host.log(`tmux-agent: reopening the panel failed: ${failed}`)
      })
    }

    return next(e)
  })

  /**
   * One action from the panel: runs against the bound world, tells the person
   * how it went in a toast, and redraws. The panel never awaits it — a render
   * hook has no business waiting on a subprocess.
   */
  const act = async (what: string, fn: (host: Host) => Promise<Outcome>) => {
    const host = world
    if (!host) return
    let out: Outcome
    try {
      out = await fn(host)
    } catch (error) {
      out = { ok: false, text: String(error) }
    }
    host.toast(`tmux-agent: ${what} — ${out.ok ? 'ok' : 'FAILED'}: ${out.text.slice(0, 200)}`)
    if (!out.ok) host.log(`tmux-agent: ${what} failed: ${out.text}`)
    panel.mirror = undefined
  }

  /**
   * `[ ⧉ tui ]`: claim the session's TUI slot (pending), then open it where the
   * person is: a tmux split (B1) or a new window in their terminal app (B2). A TUI
   * that already runs is focused by its locator; one that is starting, or whose
   * owner cannot be proven, is reported and nothing else is opened. A command to
   * copy is never the result. `after` is the render hook's `$.clock.after`.
   */
  const openTuiBand = async (host: Host, pane: string | undefined, after: (ms: number, fn: () => Promise<void>) => unknown): Promise<Outcome> => {
    const session = host.owner()
    const cwd = host.cwd()
    if (!session || !cwd) return { ok: false, text: 'no session id or cwd yet' }
    const { bin, missing } = await agentTmuxBin(host)
    if (missing) return { ok: false, text: missing }
    const found = await host.run(
      ['/bin/sh', '-c', 'w=$(command -v "$1") && w=$(realpath "$w") && e="${w%/*}/workers-tui" && [ -x "$e" ] && printf "%s\\n" "$e"', 'sh', bin],
      cwd,
      5_000,
    )
    const entry = found.stdout.trim().split('\n')[0]
    if (found.exitCode !== 0 || !entry) {
      return { ok: false, text: `no workers-tui beside ${bin}${found.stderr.trim() ? `: ${found.stderr.trim()}` : ''}; an older skill install? update it and re-run its install-bin` }
    }
    const root = await rootOf(host)
    if (!root) return { ok: false, text: 'no state root: TMUX_AGENT_DIR, XDG_STATE_HOME and HOME are all unset' }
    const home = await host.envHome()
    const launchDir = home ? `${home}/.warp/launch_configurations` : undefined
    const me = await processId(host)
    const claim = await claimTui(host, root, session, me, { state: 'pending', ...(launchDir ? { launchDir } : {}) })
    switch (claim.kind) {
      case 'occupied-ready': {
        const raised = await focusTui(host, claim)
        if ('refused' in raised) return { ok: false, text: `TUI 已在執行，但無法切過去：${raised.refused}` }
        if (raised.raised === 'pane') return { ok: true, text: `TUI 已在執行，已切到 tmux pane ${claim.locator?.kind === 'tmux' ? claim.locator.pane : ''}`.trim() }
        const app = appLabel(claim.locator?.kind)
        return { ok: true, text: `TUI 已在執行，已把 ${app} 帶到前景${raised.tabTitle ? `，請找分頁「${raised.tabTitle}」` : ''}` }
      }
      case 'occupied-pending':
        return { ok: true, text: 'TUI 正在啟動（另一次開啟尚未接手），沒有開新視窗；稍後再按' }
      case 'occupied-unknown':
        return { ok: false, text: '無法確認 TUI 是否已在執行（佔用者狀態不明），沒有開新視窗也沒有切換；稍後再按' }
      case 'stale':
        return { ok: false, text: 'TUI 的佔用紀錄剛被別人改過，沒有開新視窗；再按一次' }
      default:
        break
    }
    const token = claim.claim.token
    // The TUI does not inherit this commander's HC_TERMINAL_ID (a split-window inherits the tmux server's env;
    // a new app tab its own), so pass it: the band's env is the one that knows which hc rows are this session's.
    const hcParent = await host.envHcTerminal()
    const dir = await host.envTmuxAgentDir()
    const launchFile = launchDir ? tuiLaunchPath(launchDir, session, token) : undefined
    const release = () =>
      releaseTui(host, root, session, token, 'launcher', me).catch(error => {
        host.log(`tmux-agent: tui claim release failed: ${String(error)}`)
        return false
      })
    try {
      const opened = await openInTerminal(
        host,
        {
          argv: [entry, '--session', session, '--cwd', cwd, '--claim', token, ...(hcParent ? ['--hc-parent', hcParent] : [])],
          cwd,
          env: dir ? { TMUX_AGENT_DIR: dir } : {},
          session,
          launchToken: token,
          ...(launchDir ? { launchDir } : {}),
          ...(pane && isPaneId(pane) ? { pane } : {}),
        },
        'tmux-agent tui',
        true,
      )
      if (opened.kind === 'failed') {
        await release()
        host.log(`tmux-agent: tui open command: ${opened.command}`)
        return { ok: false, text: `無法開啟 TUI：${opened.error}${opened.stderr.trim() ? `：${opened.stderr.trim()}` : ''}` }
      }
      // The TUI turns the pending claim ready when it starts. If it never does, this
      // releases only the record this press made (still pending); a ready record stays.
      after(TUI_PENDING_MS, async () => {
        if (!(await release())) return
        if (launchFile) {
          const left = await dropLaunchFile(host, launchFile, '/')
          if (left) host.log(`tmux-agent: tui launch file ${launchFile} remains: ${left}`)
        }
        host.toast('tmux-agent: tui — FAILED: TUI 沒有在 30 秒內接手，已取消這次開啟；再按 [ ⧉ tui ] 重試')
      })
      if (opened.kind === 'split') return { ok: true, text: `TUI 已開在 ${opened.locator.pane}，在 ${pane} 旁` }
      return { ok: true, text: `已送出 ${appLabel(opened.terminal)} 開啟 TUI 的要求，TUI 接手後才算就緒${opened.notice ? `；${opened.notice}` : ''}` }
    } catch (error) {
      await release()
      throw error
    }
  }

  // The band above the prompt, NOT a `Pane`. Observed 2026-09-17 on two
  // machines: a Pane docks to the right of the transcript from 110 columns
  // (fullscreen layout) and sits inline under `CLAUDE_CODE_NO_FLICKER=0` or in
  // tmux — the same panel in two places depending on the monitor. Worse, its
  // Buttons only take a mouse click in the fullscreen layout and a `hotkey` is
  // honoured nowhere but the band (claude-code.d.ts: ButtonProps.hotkey), so the
  // inline Pane could not be pressed at all. The band is always above the
  // prompt, in both layouts, and its Buttons press on a digit from an empty
  // composer or a letter while the band is focused (ctrl+x tab).
  // Observe only (no redraw): the probe's proof that a desktop or phone client joined.
  on('session.attach', async ($, e, next) => {
    void probeNote({ kind: 'attach', surface: e.surface, clientId: e.clientId })
    return next(e)
  })
  on('session.detach', async ($, e, next) => {
    void probeNote({ kind: 'detach', surface: e.surface, clientId: e.clientId, reason: e.reason })
    return next(e)
  })
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // Before the closed-panel return: a closed band still proves the site is raised.
    // Queued, never awaited: the draw and its one `next(e)` do not wait on a write.
    if (probe.state?.on || probe.sid !== sessionId) {
      void probeNote(
        { kind: 'render', surface: e.surface, bodyColumns: e.props.bodyColumns, maxRows: e.props.maxRows, panelOpen: panel.open },
        e.surface,
      )
    }
    // Closed, or a survey holds the band: whatever the plugins below draw.
    if (!panel.open || e.props.hasSurvey) return next(e)
    const below = await next(e)
    const elements = $.ui.resolve(e)
    const { Box, Text, Button } = elements
    // AbovePrompt is raised on the terminal and desktop only (claude-code.d.ts,
    // 2.1.287); both tables carry Input. The guard keeps the union type honest
    // without a cast.
    const Input = 'Input' in elements ? elements.Input : undefined
    const width = e.props.bodyColumns
    // Rows the band may take, less the list: the mirror is the tail that fits.
    // Kept under `maxRows` on purpose: a tree taller than the band scrolls and
    // "a bare digit arms none of its Buttons' hotkeys" (claude-code.d.ts:
    // AbovePrompt.maxRows) — overflow would take the row hotkeys with it.
    const now = await $.clock.now()
    const down = collectorDown(gate)
    // A stop asks twice: one stray press (a letter with the band focused)
    // stopped a worker in the 2026-09-25 live probe.
    const pressTwice = async (id: string, fire: () => void) => {
      const at = await $.clock.now()
      const was = panel.armedStop
      // A second press, not a held key's repeat: the confirm needs a beat.
      if (was?.id === id && at < was.until && at - was.from >= STOP_REPEAT_MS) {
        panel.armedStop = undefined
        fire()
        return
      }
      // A repeat inside the beat slides it: a held key never confirms.
      if (was?.id === id && at < was.until) {
        panel.armedStop = { ...was, from: at }
        return
      }
      panel.armedStop = { id, from: at, until: at + STOP_CONFIRM_MS }
      $.ui.invalidate('ui.render')
    }
    // The header names the keys: this is the only place a person learns them.
    // `r`/`x`/`q` press only while the band is focused; digits from an empty
    // prompt. Manual re-read, for when the clock's last answer looks wrong.
    // No prose help in the bar: the slash commands live in the compact line.
    // The title, `[ refresh ]` and `[ hide ]`; a blank filler is padded so the bar
    // spans the row up to the engine's own `[-]` collapse control, which the band
    // draws over its last cells (observed live: it covered `[ hide ]`).
    const tmuxRunning = panel.rows.filter(r => !r.project && !r.incomplete).length
    // Which session this panel belongs to, so a row's `@<id>` reads against it
    // (asked 2026-09-26: the 專案 count told less than whose panel it is; the
    // project rows still say 專案 themselves).
    const me = world?.owner()
    // hc agents this session's hc terminal started: counted (live only), listed, selectable, mirrorable, and stoppable.
    const herdrRows = Array.isArray(panel.herdr) ? panel.herdr : []
    // OWNER for the hc row actions: readHerdrBand lists only rows of this session's own hc terminal, so its env id is the owner.
    let panelHcOwner: string | undefined = typeof panel.hcOwner === 'string' ? panel.hcOwner : undefined
    if (panelHcOwner === undefined && world) {
      // Once per render, cached on the panel: resolving it is one env read on the host.
      void world.envHcTerminal().then(id => {
        if (id && panel.hcOwner !== id) {
          panel.hcOwner = id
          $.ui.invalidate('ui.render')
        }
      })
    }
    const herdrCount = panel.herdr === undefined ? '' : ` · hc ${panel.herdr === '?' ? '?' : panel.herdr.filter(a => !hcFinished(a)).length}`
    const tally = `tmux ${tmuxRunning} · 內部 ${panel.internal}${herdrCount}`
    const counts = `${me ? `@${me.slice(0, 8)} · ` : ''}${tally}`
    // `[ clear ]` stops every worker this mod started and removes finished own hc rows; drawn only when one exists.
    const clearable = panel.rows.some(r => !r.project) || herdrRows.some(hcFinished)
    const clearArmed = panel.armedStop?.id === CLEAR_ID && now < panel.armedStop.until
    const clearLabel = `✕ ${clearButtonLabel(clearArmed)}`
    // One glyph per action, every glyph one cell (East Asian Width N, so a CJK
    // terminal does not widen it). What goes first when the bar is short: the
    // words beside a glyph, then the name; the counts never.
    const cellsOf = (words: boolean) =>
      displayCells(words ? '[ + new ][ ↻ refresh ][ ⧉ tui ]' : '[ + ][ ↻ ][ ⧉ ]') +
      (clearable ? displayCells(`[ ${clearLabel} ]`) : 0) +
      displayCells(words ? '[ ▾ fold ]' : '[ ▾ ]') +
      displayCells('[ hide ]') +
      displayCells(' [-]')
    const full = ` workers v${MOD_VERSION} · ${counts} `
    const rowsAge = rowsAt === undefined ? '' : ageText(now, { running: false, queued: false, lastOk: rowsAt })
    const age = rowsAge ? ` · ${rowsAge}` : ''
    // The age takes part in the choice: the button words go before the age does.
    const words = displayCells(`${full.trimEnd()}${age} `) + cellsOf(true) <= width
    const addLabel = words ? '+ new' : '+'
    const refreshLabel = words ? '↻ refresh' : '↻'
    const tuiLabel = words ? '⧉ tui' : '⧉'
    // A desktop draws native buttons; on the accent background they read as greyed out
    // (2026-10-02 screenshot). There only the title Text carries the accent.
    const barBg = e.surface === 'desktop' ? undefined : PANEL_ACCENT
    const buttonCells = cellsOf(words)
    // The name and version always stay (mods/README.md rule 11): the session id goes first, then the counts.
    const name = ` workers v${MOD_VERSION} `
    // The age of the rows read (BD7): a stuck read shows as a growing number, not a frozen list.
    // Inline the button words go before it, then the session id; when it still does not fit
    // it gets its own row below the bar, so it is visible at every width.
    const short = ` workers v${MOD_VERSION} · ${tally}`
    const titleText = (age ? [`${full.trimEnd()}${age} `, full, `${short}${age} `] : [full]).concat(`${short} `, name).find(t => displayCells(t) + buttonCells <= width) ?? name
    const titleCells = displayCells(titleText) + buttonCells
    const hintRoom = Math.max(0, width - titleCells)
    // Drawn only when the bar left the age out and a row is spare: a taller tree scrolls and
    // disarms the digits, and the mirror keeps its floor (set below, once the layout is known).
    let ageRow = false
    // Every row the tree draws is counted here, so it stays inside `maxRows`: a
    // taller tree scrolls, and a scrolling band arms none of its digit hotkeys.
    // Goals show only in the overview (no row selected); a selected row adds its
    // tell line and a one-line summary. A fleet longer than the band is cut, the
    // selected row kept, with a "+N more" line.
    const others = othersLine(panel.all)
    const selIndex = panel.rows.findIndex(r => r.id === panel.selected)
    const selected = selIndex >= 0 ? panel.rows[selIndex] : undefined
    const hcSelIndex = selected ? -1 : herdrRows.findIndex(a => hcId(a.address) === panel.selected)
    const selectedHc = hcSelIndex >= 0 ? herdrRows[hcSelIndex] : undefined
    const layout = (sel: PanelRow | undefined, withAgeRow: boolean, selHc?: HcAgent, reserveHint = false) => {
      const hasSel = !!(sel || selHc)
      // Selected: its tell/stop line, its summary (worker only), and one row for the mirror's rule
      // or the "too short to mirror" line, whichever is drawn.
      const fixed =
        1 +
        (withAgeRow ? 1 : 0) +
        (panel.adding ? 1 : 0) +
        (down ? 1 : 0) +
        (others ? 1 : 0) +
        (hasSel ? 2 + (sel?.summary ? 1 : 0) : reserveHint ? 1 : 0) +
        (panel.rows.length ? 0 : 1)
      // A selection is for watching that row: the list gives way to the
      // mirror's floor (and its hint line) before it gives way to nothing.
      const reserve = hasSel ? 1 + MIRROR_MIN_ROWS : 0
      const fitsAt = (perRow: number, n: number) =>
        fixed + n * perRow + (n < panel.rows.length ? 1 : 0) + reserve <= e.props.maxRows
      // Each goal line costs a worker row: goals are drawn only when every
      // worker fits with its goal, so they never push a worker off the band.
      const goals = !hasSel && fitsAt(2, panel.rows.length)
      const perRow = goals ? 2 : 1
      let shown = panel.rows.length
      while (shown > 1 && !fitsAt(perRow, shown)) shown -= 1
      return { shown, goals, used: fixed + shown * perRow + (shown < panel.rows.length ? 1 : 0) }
    }
    if (rowsAge !== '' && !panel.folded && !titleText.includes('更新')) {
      const base = (selected
        ? layout(selected, false)
        : selectedHc
          ? layout(undefined, false, selectedHc)
          : layout(panel.rows[0], false, panel.rows[0] ? undefined : herdrRows[0])
      ).used
      const minHc = !selected && (selectedHc || (!panel.rows[0] && herdrRows.length)) ? (herdrRows.length > 1 ? 2 : 1) : 0
      ageRow = e.props.maxRows - base - minHc - 1 >= MIRROR_MIN_ROWS + 1
    }
    // herdr lines yield before any worker row, goal line and the mirror's floor: the workers are
    // laid out without them, and they take only what is left (none rather than go compact).
    const herdrFor = (used: number, reserveMirror: boolean) =>
      Math.max(0, Math.min(HERDR_BAND_LINES, herdrRows.length, e.props.maxRows - used - (reserveMirror ? 1 + MIRROR_MIN_ROWS : 0)))
    const hcShownFor = (lines: number, allowSingleSel: boolean) =>
      lines < herdrRows.length ? (allowSingleSel && lines === 1 ? 1 : Math.max(0, lines - 1)) : lines
    const sliceHerdr = (shownCount: number) => {
      const firstHc = selectedHc && shownCount > 0 ? Math.max(0, Math.min(hcSelIndex - shownCount + 1, herdrRows.length - shownCount)) : 0
      return { firstHc, items: herdrRows.slice(firstHc, firstHc + shownCount) }
    }
    let laid = layout(selected, ageRow, selectedHc)
    let herdrLines = herdrFor(laid.used, !!(selected || selectedHc))
    let herdrShown = hcShownFor(herdrLines, false)
    if (selectedHc && herdrShown === 0) {
      herdrLines = herdrFor(laid.used, false)
      herdrShown = hcShownFor(herdrLines, true)
    }
    let { firstHc: hcFirst, items: shownHerdr } = sliceHerdr(herdrShown)
    const drawnSelHc = selectedHc && shownHerdr.some(a => a.address === selectedHc.address) ? selectedHc : undefined
    const selNeeds = laid.used + Math.max(1, herdrLines) + 1 + MIRROR_MIN_ROWS
    if (selectedHc && !drawnSelHc) {
      laid = layout(undefined, ageRow, undefined, true)
      herdrLines = herdrFor(laid.used, false)
      herdrShown = hcShownFor(herdrLines, false)
      ;({ firstHc: hcFirst, items: shownHerdr } = sliceHerdr(herdrShown))
    }
    const { shown: shownRows, goals } = laid
    const used = laid.used + herdrLines
    const first = selected ? Math.max(0, Math.min(selIndex - shownRows + 1, panel.rows.length - shownRows)) : 0
    const hidden = panel.rows.length - shownRows
    // The mirror is sized for the layout a selection draws — before the press
    // too, since the clock captures on the height the last render allowed. It
    // takes what is left after its "see it whole" line.
    const firstUsed = layout(panel.rows[0], ageRow, panel.rows[0] ? undefined : herdrRows[0]).used
    const room =
      e.props.maxRows -
      (selected || drawnSelHc
        ? used
        : firstUsed + herdrFor(firstUsed, !!(panel.rows[0] || herdrRows[0]))) -
      1
    // 0 means "do not mirror", which is the honest answer for a surface that
    // cannot fit even one line of work under the target's own chrome.
    panel.rows_available = selectedHc && !drawnSelHc ? 0 : room >= MIRROR_MIN_ROWS ? Math.min(MIRROR_ROWS * 2, room) : 0
    const children: RenderElement[] = []
    // Smaller than the least full layout (one row and its controls): only the
    // title bar and, room permitting, what still works — the typed commands.
    // Overflowing would scroll the band and disarm the digits (astra, 34e2a1e:
    // maxRows 3 drew 4).
    const compact = used > e.props.maxRows
    if (compact) panel.rows_available = 0

    // A stall is a warning, not a footnote: it keeps its colour (never dim-only).
    if (down && !compact) children.push(Text({ color: 'yellow', wrap: 'truncate-end', children: `⚠ ${down}` }))
    // A coloured title bar marks where the panel starts, so its rows do not read
    // as the session's own output. Background, not a border: a border costs two
    // of the band's few rows, and the mirror needs them.
    children.push(
      Box({
        flexDirection: 'row',
        backgroundColor: barBg,
        children: [
          Text({ bold: true, color: 'black', backgroundColor: PANEL_ACCENT, children: titleText }),
          // Resume a CLI session by id as a teammate; the field is one row below.
          Button({
            key: 'add',
            label: addLabel,
            hotkey: 'n',
            onPress: () => {
              panel.adding = !panel.adding
              $.ui.invalidate('ui.render')
            },
          }),
          // Refresh returns to the overview: an open row closes, as pressing the row
          // again would (asked 2026-09-29), and a pending confirm is dropped.
          Button({
            key: 'refresh',
            label: refreshLabel,
            hotkey: 'r',
            onPress: () => {
              panel.selected = undefined
              panel.mirror = undefined
              panel.armedStop = undefined
              $.ui.invalidate('ui.render')
              void panel.refresh?.()
            },
          }),
          // The full-screen TUI: a split beside this pane in tmux, a new window in
          // the person's terminal app elsewhere (T10).
          Button({
            key: 'tui',
            label: tuiLabel,
            hotkey: 't',
            onPress: () => void act('tui', async host => openTuiBand(host, await $.env.get('TMUX_PANE'), (ms, fn) => $.clock.after(ms, fn))),
          }),
          ...(clearable
            ? [
                Button({
                  key: 'clear',
                  label: clearLabel,
                  hotkey: 'c',
                  onPress: () =>
                    pressTwice(CLEAR_ID, () =>
                      void act('clear', async host => {
                        const out = await stopAll(host, gate, undefined, await host.envHcTerminal())
                        void panel.refresh?.()
                        return out
                      }),
                    ),
                }),
              ]
            : []),
          Text({ color: barBg ? 'black' : undefined, dimColor: !barBg, backgroundColor: barBg, wrap: 'truncate-end', children: padCells('', hintRoom) }),
          // Last and apart from refresh: hiding is undone by /workers, but it should
          // not sit one key away from the button people press most.
          // Fold keeps the title bar (counts and the stall line still show); hide takes the band away.
          Button({
            key: 'fold',
            label: words ? (panel.folded ? '▸ open' : '▾ fold') : panel.folded ? '▸' : '▾',
            onPress: () => {
              panel.folded = !panel.folded
              $.ui.invalidate('ui.render')
              if (!panel.folded) void panel.refresh?.()
              const w = world
              if (w) void w.storeSet(FOLD_KEY, panel.folded ? 'folded' : 'open').catch(err => w.log(`tmux-agent: fold not saved: ${String(err)}`))
            },
          }),
          Button({ key: 'close', label: 'hide', hotkey: 'q', onPress: () => void panel.close?.() }),
        ],
      }),
    )
    if (ageRow) children.push(Text({ dimColor: true, wrap: 'truncate-end', children: ` ${rowsAge}` }))

    if (panel.folded) {
      panel.rows_available = 0
      panel.shownHerdr = []
      panel.shownHerdrFirst = 0
      return Box({ flexDirection: 'column', children: [below, ...children] })
    }
    if (compact) {
      panel.shownHerdr = []
      panel.shownHerdrFirst = 0
      if (e.props.maxRows >= 2) {
        children.push(
          Text({
            dimColor: true,
            wrap: 'truncate-end',
            children: `${panel.rows.length} worker(s); band too short (${e.props.maxRows} rows) — /workers N · /workers stop <name> · /workers tell <name> <text>`,
          }),
        )
      }
      return Box({ flexDirection: 'column', children: [below, ...children] })
    }
    panel.shownHerdr = shownHerdr
    panel.shownHerdrFirst = hcFirst
    // Enter resumes; a refusal leaves the field open with a toast saying why;
    // Enter on nothing closes it (grok-bot-watch's `[ + ]`).
    if (panel.adding && Input) {
      children.push(
        Input({
          key: 'resume-input',
          label: '  + ',
          placeholder: '[profile] <session-id> [name]',
          submitLabel: 'resume',
          autoFocus: true,
          onSubmit: (value: string) => {
            if (!value.trim()) {
              panel.adding = false
              $.ui.invalidate('ui.render')
              return
            }
            void act('resume', async host => {
              const out = await resumeWorker(host, value)
              if (out.ok) {
                panel.adding = false
                void panel.refresh?.()
              }
              return out
            })
          },
        }),
      )
    }
    if (!panel.rows.length) {
      children.push(Text({ dimColor: true, children: 'No workers outstanding.' }))
    }
    for (const [i, r] of panel.rows.entries()) {
      if (i < first || i >= first + shownRows) continue
      if (r.project) {
        const label = rowLabel(r, r.id === panel.selected)
        children.push(
          Box({
            flexDirection: 'row',
            children: [
              Text({ color: 'blue', bold: true, children: rowGlyph(r) }),
              Button({
                key: r.id,
                label: label.slice(0, Math.max(10, width - 5)),
                ...(i < 9 ? { hotkey: String(i + 1), plain: true as const } : {}),
                onPress: () => {
                  panel.selected = panel.selected === r.id ? undefined : r.id
                  panel.mirror = undefined
                  panel.armedStop = undefined
                  $.ui.invalidate('ui.render')
                },
              }),
            ],
          }),
        )
        continue
      }
      const label = rowLabel(r, r.id === panel.selected)
      // A Button takes no colour, so the state is coloured beside it: a dot before
      // the row and, on the selected row, its state word restated in that colour.
      const color = STATE_COLOR[r.state]
      children.push(
        Box({
          flexDirection: 'row',
          children: [
            // finished and delivered share cyan; the glyph tells "reported" apart.
            Text({ color, bold: true, children: rowGlyph(r) }),
            Button({
              key: r.id,
              label: label.slice(0, Math.max(10, width - 5)),
              // Rows 1–9 press on a bare digit from an empty prompt; the tenth
              // and later still take focus + Enter. `plain` draws `1: name`.
              ...(i < 9 ? { hotkey: String(i + 1), plain: true as const } : {}),
              onPress: () => {
                // A second press on the selected row deselects, which is also how the
                // mirror is turned off without closing the panel.
                panel.selected = panel.selected === r.id ? undefined : r.id
                panel.mirror = undefined
                panel.armedStop = undefined
                $.ui.invalidate('ui.render')
              },
            }),
          ],
        }),
      )
      if (r.d.goal && goals) {
        children.push(
          Text({
            dimColor: true,
            wrap: 'truncate-end',
            children: `    ${r.d.goal}`.slice(0, Math.max(10, width)),
          }),
        )
      }
      if (r.id !== panel.selected) continue
      const armed = panel.armedStop?.id === r.id && now < panel.armedStop.until
      // The selected row is the one you are working with: a line to type the
      // next message and a way to dismiss it, right here — no tool call, no
      // shell. Both route through the same functions the tools use.
      children.push(
        Box({
          flexDirection: 'row',
          children: [
            ...(Input
              ? [
                  Input({
                    key: `tell:${r.id}`,
                    placeholder: 'message — Enter sends',
                    submitLabel: 'send',
                    onSubmit: (value: string) => {
                      const text = value.trim()
                      if (!text) return
                      void act(`tell ${r.d.name}`, host => tellWorker(host, r.d, text))
                    },
                  }),
                ]
              : []),
            // Interrupt, then type: that is steering. Only a turn in flight has one to stop.
            ...(r.state === 'running' || r.state === 'stalled'
              ? [
                  Text({ children: '  ' }),
                  Button({
                    key: `interrupt:${r.id}`,
                    label: '↯ interrupt',
                    hotkey: 'i',
                    onPress: () => void act(`interrupt ${r.d.name}`, host => interruptWorker(host, r.d)),
                  }),
                ]
              : []),
            Text({ children: '  ' }),
            Button({
              key: `stop:${r.id}`,
              label: `✕ ${stopButtonLabel(r.d.name, armed)}`,
              hotkey: 'x',
              onPress: () => pressTwice(r.id, () => void act(`stop ${r.d.name}`, host => stopWorker(host, gate, r.d))),
            }),
            ...(armed ? [Text({ color: 'red', children: `  ends its tmux session · ${Math.ceil((panel.armedStop!.until - now) / 1000)}s` })] : []),
          ],
        }),
      )
      if (r.summary) {
        // Finished: its own words are what you want to read, not its pane tail.
        children.push(
          // One line, counted in the budget above; the whole text is in result.json.
          Text({ color: r.summary.startsWith('success') ? 'green' : 'yellow', wrap: 'truncate-end', children: `    ${r.summary}`.slice(0, Math.max(10, width)) }),
        )
      }
    }

    // Selectable hc rows: the same digit hotkeys, mirror, arm-then-confirm stop and clear on finished as worker rows,
    // and the same selected-row actions a tmux row has — the tell Input (`hc send`) and the interrupt button
    // (`hc interrupt`) — on a live row whose parent is this session's hc terminal. The title keeps the live count;
    // a cut list ends on `+N more`.
    for (const [idx, a] of shownHerdr.entries()) {
      const hcTarget = hcId(a.address)
      const isSel = drawnSelHc?.address === a.address
      const hcIdx = panel.rows.length + hcFirst + idx
      children.push(
        Button({
          key: hcTarget,
          label: `${isSel ? '› ' : '  '}${herdrLabel(a)}`.slice(0, Math.max(10, width - 5)),
          ...(hcIdx < 9 ? { hotkey: String(hcIdx + 1), plain: true as const } : {}),
          onPress: () => {
            panel.selected = panel.selected === hcTarget ? undefined : hcTarget
            panel.mirror = undefined
            panel.armedStop = undefined
            $.ui.invalidate('ui.render')
          },
        }),
      )
      if (!isSel) continue
      // The verb is in the arm id: a live row that finishes inside the window re-arms instead of turning kill into rm.
      const hcArm = hcFinished(a) ? `${hcTarget}#rm` : hcTarget
      const armed = panel.armedStop?.id === hcArm && now < panel.armedStop.until
      const hcEndHint = hcFinished(a) ? 'removes this finished hc terminal' : 'ends its hc terminal'
      const hcOwn = isOwnHc(a, panelHcOwner)
      // The same two actions a tmux row's selected line has, on an own live row: type (hc send), then interrupt.
      const hcActions =
        Input && hcOwn && !hcFinished(a)
          ? [
              Input({
                key: `tell:${hcTarget}`,
                placeholder: 'message — Enter sends',
                submitLabel: 'send',
                onSubmit: (value: string) => {
                  const text = value.trim()
                  if (!text) return
                  void act(`send ${a.address}`, host => sendHc(host, a.address, text, panelHcOwner))
                },
              }),
              Text({ children: '  ' }),
              Button({
                key: `interrupt:${hcTarget}`,
                label: '↯ interrupt',
                hotkey: 'i',
                onPress: () => void act(`interrupt ${a.address}`, host => interruptHc(host, a.address, panelHcOwner)),
              }),
            ]
          : []
      children.push(
        Box({
          flexDirection: 'row',
          children: [
            ...hcActions,
            Text({ children: '  ' }),
            Button({
              key: `stop:${hcTarget}`,
              label: `✕ ${stopButtonLabel(a.name ?? a.address, armed)}`,
              hotkey: 'x',
              onPress: () =>
                pressTwice(hcArm, () =>
                  void act(`stop ${a.address}`, async host => {
                    const out = await stopHc(host, a)
                    if (out.ok) {
                      if (panel.selected === hcTarget) {
                        panel.selected = undefined
                        panel.mirror = undefined
                      }
                      void panel.refresh?.()
                    }
                    return out
                  }),
                ),
            }),
            ...(armed ? [Text({ color: 'red', children: `  ${hcEndHint} · ${Math.ceil((panel.armedStop!.until - now) / 1000)}s` })] : []),
          ],
        }),
      )
    }
    if (herdrLines > 0 && herdrShown < herdrRows.length && !(drawnSelHc && herdrLines === 1)) {
      children.push(Text({ dimColor: true, wrap: 'truncate-end', children: `  +${herdrRows.length - herdrShown} more hc agents (hc ls)`.slice(0, Math.max(10, width)) }))
    }
    // Every fixed line truncates: a wrapped line is a row the budget above
    // never counted, and one row past maxRows scrolls the band and disarms the digits.
    if (hidden) children.push(Text({ dimColor: true, wrap: 'truncate-end', children: `  +${hidden} more — /workers N selects row N` }))
    // Others' workers as one line that is also the filter: `a` lists them row by
    // row and back. Display only — tell, stop and peek reach every row either way.
    if (others) {
      children.push(
        Box({
          flexDirection: 'row',
          children: [
            Text({ color: others.running ? 'green' : undefined, dimColor: !others.running, children: '◌ ' }),
            Button({
              key: 'others',
              // The toggle word leads so a narrow band cuts holders, never the action.
              // `◌ ` and the button's `[ ]` take 6 cells; one more wraps the band.
              label: fitCells(`${panel.showAll ? '只看自己' : '展開'} · ${others.text}`, Math.max(10, width - 6)),
              hotkey: 'a',
              onPress: () => {
                panel.showAll = !panel.showAll
                setRows(panel, panel.all)
                panel.mirror = undefined
                $.ui.invalidate('ui.render')
              },
            }),
          ],
        }),
      )
    }

    // No room this render, no mirror: its rule, lines and hint would overflow.
    const shown = panel.mirror && panel.mirror.id === panel.selected && (panel.rows_available ?? 0) > 0 ? panel.mirror : undefined
    // `selected`, not `panel.selected`: a worker that left the list (stopped,
    // exited) is no selection, and its stale id drew a "too short" line past
    // maxRows (cursor, 34e2a1e).
    if (!shown && (selected || selectedHc) && panel.rows_available === 0) {
      // The numbers are the message: "too short" alone cannot be acted on, and
      // the first person to hit this asked whether some cap they never set was
      // the cause. Printing both ends the guessing in one look.
      const needs = selectedHc && !drawnSelHc ? selNeeds : used + 1 + MIRROR_MIN_ROWS
      children.push(
        Text({
          dimColor: true,
          wrap: 'truncate-end',
          children:
            `Band too short to mirror — enlarge the window. ` +
            `(band ${e.props.maxRows} rows; needs ${needs})`,
        }),
      )
    }
    if (shown) {
      const row = panel.rows.find(r => r.id === shown.id)
      const hc = row ? undefined : herdrRows.find(a => hcId(a.address) === shown.id)
      children.push(Text({ dimColor: true, children: '─'.repeat(Math.max(3, Math.min(width, 60))) }))
      // A failed capture says so; it is not an empty pane (T1 C2b).
      if (shown.error) children.push(Text({ color: 'yellow', wrap: 'truncate-end', children: `capture failed: ${shown.error}` }))
      // The capture was sized by an earlier render; this one may have less room.
      for (const line of shown.lines.slice(Math.max(0, shown.lines.length - (panel.rows_available ?? 0)))) {
        children.push(Text({ wrap: 'truncate-end', children: line.slice(0, Math.max(10, width)) || ' ' }))
      }
      if (row || hc) {
        children.push(
          Text({
            dimColor: true,
            wrap: 'truncate-end',
            // The binary the mod itself runs: off PATH, a bare name would not resolve.
            children: hc
              ? `See it whole: hc attach ${hc.address}`
              : row!.project
                ? `See it whole: tmux attach -t ${row!.d.name}`
                : `See it whole: ${agentTmuxShown} ${row!.d.profile} attach ${row!.d.name}`,
          }),
        )
      }
    }

    // Ours under whatever the plugins below drew: one band, shared.
    return Box({ flexDirection: 'column', children: [below, ...children] })
  })

  // The one way the panel closes — `/workers` again, `/workers hide` or the `[ hide ]` button. There
  // is no engine close for a band, so the teardown lives here and both paths call
  // it: no route can leave the mirror clock running against rows nobody sees.
  // `$` itself is never passed here: the engine's static rule lets `$` reach
  // only functions declared at the top of the file. The redraw comes as a closure.
  const closePanel = (redraw: () => void) => {
    panel.open = false
    panel.adding = false
    const w = world
    if (w) void rememberPanel(w, false).catch(err => w.log(`tmux-agent: panel state not saved: ${String(err)}`))
    panel.selected = undefined
    panel.mirror = undefined
    panel.shownHerdr = undefined
    panel.shownHerdrFirst = undefined
    panel.generation += 1
    panel.timer?.cancel()
    panel.timer = undefined
    panel.refresh = undefined
    panel.close = undefined
    redraw()
  }

  /**
   * Running in-process agents. A rejection becomes `內部 ?` and one log line;
   * it must not fail the row refresh or the render.
   */
  const readInternal = async (host: Host): Promise<void> => {
    try {
      const listed = await host.agentList()
      panel.internal = listed.filter(a => a.status === 'running').length
      panel.internalMissLogged = false
    } catch (error) {
      panel.internal = '?'
      if (!panel.internalMissLogged) {
        panel.internalMissLogged = true
        const kind = error instanceof Error ? error.name : typeof error
        host.log(`tmux-agent: agent.list failed: ${kind}: ${String(error)}`)
      }
    }
  }

  /**
   * hc agents whose `parent` is this session's hc terminal (`HC_TERMINAL_ID`), itself excluded,
   * as readInternal: a failure becomes `hc ?`, and a second failure in a row logs one line, once per
   * session (one slow `hc ls` at session start is not worth a log); no `HC_TERMINAL_ID`, no `hc` on PATH or
   * no running core leaves it unset (no segment, and hc is not run).
   */
  const readHerdrBand = async (host: Host): Promise<void> => {
    try {
      const me = await host.envHcTerminal()
      panel.herdr = me ? (await readHc(host))?.filter(a => a.parent === me && a.address !== me) : undefined
      panel.herdrMisses = 0
    } catch (error) {
      panel.herdr = '?'
      panel.herdrMisses = (panel.herdrMisses ?? 0) + 1
      // Once per session: a flapping remote machine alternates misses and hits, which logged every cycle.
      if (panel.herdrMisses === 2 && !panel.herdrMissLogged) {
        panel.herdrMissLogged = true
        const kind = error instanceof Error ? error.name : typeof error
        host.log(`tmux-agent: hc ls failed: ${kind}: ${String(error)}`)
      }
    }
    if (!Array.isArray(panel.herdr)) {
      panel.shownHerdr = undefined
      panel.shownHerdrFirst = undefined
    } else if (panel.shownHerdr) {
      const live = new Set(panel.herdr.map(a => a.address))
      panel.shownHerdr = panel.shownHerdr.filter(a => live.has(a.address))
    }
    if (panel.selected?.startsWith('hc:') && !(Array.isArray(panel.herdr) && panel.herdr.some(a => hcId(a.address) === panel.selected))) {
      panel.selected = undefined
      if (panel.mirror?.id.startsWith('hc:')) panel.mirror = undefined
      if (panel.armedStop?.id.startsWith('hc:')) panel.armedStop = undefined
    }
  }

  // Opens the panel: the /workers toggle, and session.start after a reload closed it
  // (a plugin's own $.command.run skips its own command hook, so /workers cannot be
  // replayed). `$` stays out, per the static rule above: its two uses come as closures.
  const openPanel = async (
    redraw: () => void,
    every: (ms: number, fn: () => Promise<void>) => { cancel: () => void },
  ): Promise<string | undefined> => {
    const bound = world
    if (!bound) return 'workers panel unavailable: the mod did not bind.'
    // Mark it open BEFORE the first await. A close landing during that await
    // would otherwise be undone here, and the timer installed below would
    // outlive the panel — a second /workers then installing another one.
    panel.open = true
    panel.close = () => closePanel(redraw)
    redraw()
    void rememberPanel(bound, true).catch(err => bound.log(`tmux-agent: panel state not saved: ${String(err)}`))
    const mine = panel.generation
    const root = await rootOf(bound)
    const [first] = await Promise.all([panelRows(bound, gate, root), readInternal(bound), readHerdrBand(bound)])
    if (panel.generation !== mine || !panel.open) return 'workers panel closed.'
    setRows(panel, first)
    rowsAt = await bound.now()
    // The pane drew once, empty, while the rows were being read; without this
    // the first real frame waits for the 2s clock and the person sees
    // "No workers outstanding" over a fleet that is there (observed 2026-09-17).
    redraw()
    // One re-read of the rows, shared by the clock and the [refresh] button.
    // Single-flight: a `tmux ls` slower than the tick is not joined by the next.
    const refresh = async (): Promise<boolean> => {
      if (panel.refreshing) return false
      panel.refreshing = true
      try {
        const root = await rootOf(bound)
        const [rows] = await Promise.all([panelRows(bound, gate, root), readInternal(bound), readHerdrBand(bound)])
        if (panel.generation !== mine || !panel.open) return false
        setRows(panel, rows)
        rowsAt = await bound.now()
        return true
      } finally {
        panel.refreshing = false
      }
    }
    // A refresh that throws is logged, never lost: a silent panel is the one
    // failure the person cannot tell from an empty fleet.
    panel.refresh = async () => {
      try {
        if (await refresh()) redraw()
      } catch (error) {
        bound.log(`tmux-agent: panel refresh failed: ${String(error)}`)
      }
    }
    if (panel.timer) panel.timer.cancel()
    // Two independent jobs on one tick (BD7): the rows read and the mirror capture.
    // A slow or stuck rows read never skips the mirror, and a capture in flight
    // never skips the rows. Each is single-flight on its own.
    panel.timer = every(MIRROR_MS, async () => {
      if (!panel.open || panel.generation !== mine || panel.folded) return
      const paint = () => {
        if (panel.open && panel.generation === mine) redraw()
      }
      // Each job paints when its own result lands. Waiting for both held a finished mirror behind a slow rows read, and the reverse.
      const rowsJob = refresh()
        .then(fresh => {
          if (fresh) paint()
          return fresh
        })
        .catch(error => {
          bound.log(`tmux-agent: panel refresh failed: ${String(error)}`)
          return false
        })
      // Single-flight: a capture slower than the 2s tick must not start a second
      // subprocess on top of itself, and two in-flight captures could land out of
      // order and show older output than what is already on screen.
      const mirrorJob = async (): Promise<boolean> => {
        if (panel.capturing) return false
        const row = panel.rows.find(r => r.id === panel.selected)
        const hc = row ? undefined : (Array.isArray(panel.herdr) ? panel.herdr.find(a => hcId(a.address) === panel.selected) : undefined)
        // No selection, no capture: the mirror is the only thing here that costs a
        // process, and it costs it for one worker at a time.
        // A zero here is the render telling us the pane is too short to mirror
        // usefully; spending a subprocess on it would buy an empty box.
        if ((row || hc) && (panel.rows_available ?? MIRROR_ROWS) > 0) {
          panel.capturing = true
          try {
            const cap = hc
              ? await mirrorHc(bound, hc.address, panel.rows_available ?? MIRROR_ROWS)
              : row!.project
                ? await mirrorProject(bound, row!.d.name, panel.rows_available ?? MIRROR_ROWS)
                : await mirrorOf(bound, row!.d, panel.rows_available ?? MIRROR_ROWS)
            // The selection may have moved, or the panel closed, while this ran.
            const targetId = row ? row.id : hcId(hc!.address)
            if (panel.generation === mine && panel.open && panel.selected === targetId) {
              panel.mirror = { id: targetId, ...cap }
            }
          } finally {
            panel.capturing = false
          }
        } else {
          panel.mirror = undefined
        }
        paint()
        return true
      }
      await Promise.all([rowsJob, mirrorJob().catch(error => {
        bound.log(`tmux-agent: panel mirror failed: ${String(error)}`)
        return false
      })])
    })
    return undefined
  }

  on('command.run', { command: 'workers' }, async ($, e) => {
    await idNow(() => $.session.id())
    const redraw = () => void $.ui.invalidate('ui.render')
    // Typed forms of the panel's controls. They work in any terminal: a letter
    // hotkey presses only while the band is focused, and the chord that focuses
    // it (ctrl+x tab) may never reach the pty — observed 2026-09-25 in Warp.
    const parsed = /^(\S+)(?:\s+(\S+))?(?:\s([\s\S]*))?$/.exec(e.args.trim())
    const verb = parsed?.[1] ?? ''
    const target = parsed?.[2] ?? ''
    // The message as typed: newlines and indentation are the person's.
    const message = parsed?.[3] ?? ''
    if (verb) {
      const bound = world
      if (!bound) return { text: 'unavailable — the mod did not bind.' }
      if (verb === 'trust') {
        if (e.origin.kind !== 'composer') return { text: `the owner must type /workers trust ${target || '<name>'} in the Claude Code prompt; agent and plugin calls cannot trust hooks` }
        if (!NAME_RE.test(target) || message.trim()) return { text: '/workers trust <name>' }
        const reviewed = new Map(gate.blockedDetails)
        const d = (await scan(bound, { claim: false })).visible.find(w => w.name === target)
        if (!d) return { text: `no worker "${target}" in this project` }
        const out = await trustWorkerHooks(bound, d, reviewed.get(idOf(d)))
        if (panel.open) void panel.refresh?.()
        return { text: out.text }
      }
      if (verb === 'probe') {
        await idNow(() => $.session.id())
        if (target !== '' && target !== 'show' && target !== 'on' && target !== 'off') return { text: '/workers probe on|off|show' }
        const text = await probeRun(async () => {
          const blocker = await probeLoad()
          if (blocker) return `probe: blocked — ${blocker}; nothing written.`
          if (target === 'on' || target === 'off') {
            const st: ProbeState =
              target === 'on'
                ? { on: true, epoch: crypto.randomUUID(), start: await bound.now() }
                : { ...(probe.state ?? { epoch: '', start: 0 }), on: false }
            try {
              await bound.storeSet(probeKey(probe.sid!), st)
            } catch (error) {
              return `probe: blocked — ${probeErr('probe store write', error)}; still ${probe.state?.on ? 'on' : 'off'}.`
            }
            probe.state = st
            if (target === 'on') {
              // A fresh epoch: older epochs leave the file (bounded), de-dup and the loss count reset.
              probe.lines = []
              probe.rendered = new Set()
              probe.errors = 0
              probe.lastError = ''
              probe.lossUnsaved = false
              probe.restored = false
            }
          }
          return ''
        })
        if (text) return { text }
        if (target === 'on') await probeNote({ kind: 'loaded', version: MOD_VERSION, session: sessionId, probe: 'on' })
        return { text: await probeRun(async () => probeShow()) }
      }
      if (verb === 'hide') {
        if (panel.open) closePanel(redraw)
        return { text: 'workers panel hidden; /workers shows it again.' }
      }
      if (verb === 'resume') {
        // The `[ + ]` field's typed form: surfaces with no Input (mobile), and
        // terminals where the band's focus chord never arrives.
        const out = await resumeWorker(bound, e.args.trim().slice(verb.length))
        if (out.ok && panel.open) void panel.refresh?.()
        return { text: `resume — ${out.ok ? 'ok' : 'FAILED'}: ${out.text}` }
      }
      if (verb === 'cancel' || verb === 'unlock') {
        // By name, like stop/tell: an episode cancel never touches the pane (§5); unlock is
        // maintenance only and refuses a holder it cannot prove gone.
        if (!target) return { text: verb === 'cancel' ? '/workers cancel <name> <seq> [--force]' : '/workers unlock <name> [confirm]' }
        await idNow(() => $.session.id())
        const word = message.trim()
        const [seqWord = '', flag] = word.split(/\s+/)
        const out =
          verb === 'cancel'
            ? await cancelEpisode(bound, target, /^[0-9]+$/.test(seqWord) && (!flag || flag === '--force') ? Number(seqWord) : NaN, { force: flag === '--force' })
            : await unlockWorker(bound, target, word || undefined)
        if (panel.open) void panel.refresh?.()
        return { text: `${verb} "${target}" — ${out.ok ? 'ok' : 'FAILED'}: ${out.text.slice(0, 400)}` }
      }
      const fresh = panel.open ? undefined : await panelRows(bound, gate, await rootOf(bound))
      // Numbers index what is drawn; names reach every row, folded ones too.
      const rows = fresh ?? panel.rows
      const named = fresh ?? panel.all

      if (/^[0-9]+$/.test(verb)) {
        // Selecting is harmless, so N is simply row N of the current list (worker rows, then shown hc rows).
        const idx = Number(verb) - 1
        const row = rows[idx]
        if (row) {
          panel.selected = row.id
          panel.mirror = undefined
          panel.armedStop = undefined
          if (panel.open) {
            redraw()
            return { text: `row ${verb} "${row.d.name}" selected.` }
          }
        } else {
          const hcRows = panel.open && Array.isArray(panel.shownHerdr) ? panel.shownHerdr : []
          const hcFirst = panel.shownHerdrFirst ?? 0
          const hc = hcRows[idx - rows.length - hcFirst]
          if (!hc) return { text: `no row ${verb} (${rows.length + hcRows.length} shown).` }
          panel.selected = hcId(hc.address)
          panel.mirror = undefined
          panel.armedStop = undefined
          if (panel.open) {
            redraw()
            return { text: `row ${verb} "${hc.name ?? hc.address}" selected.` }
          }
        }
      } else if (verb === 'stop' || verb === 'tell') {
        // Names only. Row numbers move whenever the list refreshes — the engine
        // redraws right after — so `stop 2` ended a worker other than the one the
        // person read as row 2 (cursor, 34e2a1e and d20cdcc). A number answers
        // with the name it stands for now, to type back.
        if (/^[0-9]+$/.test(target)) {
          const now = rows[Number(target) - 1]
          const hint = verb === 'tell' ? ' <text>' : ''
          return {
            text: now
              ? `row ${target} is "${now.d.name}" right now — ${verb} takes a name: /workers ${verb} ${now.d.name}${hint}`
              : `no row ${target}; ${verb} takes a name (${rows.map(r => r.d.name).join(', ') || 'none'}).`,
          }
        }
        const row = named.find(r => r.d.name === target)
        if (!row) {
          if (verb === 'stop' && target) {
            const me = await bound.envHcTerminal()
            if (me) {
              if (target === me) return { text: `refusing to stop "${target}" — this session's own hc terminal.` }
              let hc = panel.open && Array.isArray(panel.herdr) ? panel.herdr.find(a => a.address === target) : undefined
              if (!hc) {
                let listed: HcAgent[] | undefined
                try {
                  listed = await readHc(bound)
                } catch (error) {
                  return { text: `stop "${target}" — FAILED: ${(error instanceof Error ? error.message : String(error)).slice(0, 300)}` }
                }
                hc = listed?.find(a => a.address === target && a.parent === me && a.address !== me)
                if (!hc && listed?.some(a => a.address === target)) {
                  return { text: `refusing to stop "${target}" — not owned by this session (@${me}).` }
                }
              }
              if (hc) {
                const out = await stopHc(bound, hc)
                if (out.ok && panel.selected === hcId(hc.address)) {
                  panel.selected = undefined
                  panel.mirror = undefined
                  panel.armedStop = undefined
                }
                if (panel.open) void panel.refresh?.()
                return { text: `stop "${hc.address}" — ${out.ok ? 'ok' : 'FAILED'}: ${out.text.slice(0, 300)}` }
              }
            }
          }
          return { text: `no worker "${target}" (${named.map(r => r.d.name).join(', ') || 'none'}).` }
        }
        if (row.project) return { text: 'read-only project session' }
        let out: Outcome
        if (verb === 'stop') {
          // Typing the row or name is the confirmation; the button asks twice.
          out = await stopWorker(bound, gate, row.d)
        } else {
          const text = message.trim() ? message : ''
          if (!text) return { text: '/workers tell <name> <text> — the message is missing.' }
          out = await tellWorker(bound, row.d, text)
        }
        if (panel.open) void panel.refresh?.()
        return { text: `${verb} "${row.d.name}" — ${out.ok ? 'ok' : 'FAILED'}: ${out.text.slice(0, 300)}` }
      } else {
        return { text: '/workers [N | stop <name> | tell <name> <text> | cancel <name> <seq> | unlock <name> [confirm] | resume [profile] <session-id> [name] | hide]' }
      }
    }
    if (panel.open) {
      closePanel(redraw)
      return { text: 'workers panel closed.' }
    }
    const failed = await openPanel(redraw, (ms, fn) => $.clock.every(ms, fn))
    if (failed) return { text: failed }
    return {
      text:
        'workers panel opened above the prompt. 1-9 on an empty prompt selects a row; ' +
        '/workers stop <name>, /workers tell <name> <text>, /workers hide work anywhere (letter keys r/x/q need the band focused).',
    }
  })

  on('tool.call', { tool: TOOL }, async ($, e, next) => {
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    const input = e as unknown as AssignInput
    const owner = await idNow(() => $.session.id())
    const gated = await runDispatchGate($, TOOL, { profile: input.profile, name: input.name, dir: input.dir, brief: input.brief }, { id: owner, cwd: sessionCwd })
    if ('deny' in gated) return gated
    const note = gated.note ? { context: [gated.note] } : {}
    // The plugin option `first` (/config) picks the backend tried first, and the TMUX_AGENT_FIRST env overrides it;
    // the other backend takes over only before any launch. A blank value means unset.
    const rows = await $.config.list().catch(() => [])
    const option = rows.find(row => row.key === 'tmux-agent.first')?.value
    const space = rows.find(row => row.key === 'tmux-agent.space')?.value
    const first = hcFirst((await $.env.get('TMUX_AGENT_FIRST'))?.trim() || (typeof option === 'string' ? option : undefined))
    let fellBack = ''
    // tmux only, where the caller needs result.json: a plugin's call (byo-provider's cli=tmux/<profile>) reads the
    // tmux receipt and polls await, and a brief that kept its `runtime: tmux/<profile>` line (the spawn hook's retry
    // path when no waiter is registered) asks for the collector. Neither exists for an hc worker.
    const hcAllowed = next.origin.plugin === 'engine' && !RUNTIME_LINE.test(input.brief ?? '')
    if (hcAllowed && (first || (await agentTmuxBin(host)).missing)) {
      // An option never set reads as '' (seen live), so empty means the default name; `off` asks for no tab.
      const named = typeof space === 'string' ? space.trim() : ''
      const hc = await assignHc(host, input, named === 'off' ? '' : named || undefined)
      if ('deny' in hc) return hc
      if ('receipt' in hc) return { result: first ? hc.receipt : `${hc.receipt} (agent-tmux is missing, so hc took it.)`, ...note }
      if (first) fellBack = ` (hc first fell back to tmux: ${hc.skip}.)`
    }
    const out = await assignWorker(host, input, {
      owner,
      ownerCwd: sessionCwd,
      down: () => collectorDown(gate),
    })
    if ('deny' in out) return { deny: out.deny }
    return { result: out.receipt + fellBack, ...note }
  }).catch(($, e, next) => toolFailed(TOOL, next.error))

  /**
   * The worker a `tell`/`stop` names, from the record `assign` wrote. Reported or
   * not does not matter here: a teammate that finished one task is exactly the
   * one you talk to next.
   */
  const dispatchNamed = async (host: Host, name: string) =>
    (await scan(host, { claim: false })).visible.find(d => d.name === name)
  const projectNamed = (name: string) => gate.projects.some(p => p.name === name)
  const READONLY_PROJECT = { deny: 'tmux-agent: read-only project session' }

  on('tool.call', { tool: TELL_TOOL }, async ($, e) => {
    const input = e as unknown as TellInput
    if (!NAME_RE.test(input.name ?? '')) return { deny: 'tmux-agent: name must match [A-Za-z0-9_.-], max 64 chars' }
    const text = (input.text ?? '').trim()
    if (!text) return { deny: 'tmux-agent: text is empty' }
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    await idNow(() => $.session.id())
    const d = await dispatchNamed(host, input.name)
    if (!d && projectNamed(input.name)) return READONLY_PROJECT
    if (!d) {
      return { deny: `tmux-agent: no worker "${input.name}" was dispatched by this mod (use the exact name the assign receipt returned, suffix included)` }
    }
    const gated = await runDispatchGate($, TELL_TOOL, { name: input.name, text: input.text }, { id: sessionId, cwd: sessionCwd })
    if ('deny' in gated) return gated
    const told = await tellWorker(host, d, text)
    if (!told.ok) return { deny: `tmux-agent: ${told.text}` }
    const down = collectorDown(gate)
    return {
      ...(gated.note ? { context: [gated.note] } : {}),
      result:
        `${told.text}. ` +
        (down
          ? `collector: NONE — ${down}. Nothing will wake you: check it with ${PEEK_TOOL}, and once it is idle read the result file named above with the Read tool`
          : 'collector: active — peek once to check its next action, then end the turn; a prompt arrives when it answers') +
        '.',
    }
  }).catch(($, e, next) => toolFailed(TELL_TOOL, next.error))

  on('tool.call', { tool: STOP_TOOL }, async ($, e) => {
    await idNow(() => $.session.id())
    const input = e as unknown as StopInput
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    if (input.all === true) return { result: `${(await stopAll(host, gate, undefined, await host.envHcTerminal())).text}.` }
    if (!NAME_RE.test(input.name ?? '')) return { deny: 'tmux-agent: name must match [A-Za-z0-9_.-], max 64 chars, or pass all: true' }
    const d = await dispatchNamed(host, input.name!)
    if (!d && projectNamed(input.name!)) return READONLY_PROJECT
    if (!d) return { deny: `tmux-agent: no worker "${input.name}" was dispatched by this mod` }
    return { result: `${(await stopWorker(host, gate, d)).text}.` }
  }).catch(($, e, next) => toolFailed(STOP_TOOL, next.error))

  on('tool.call', { tool: PEEK_TOOL }, async ($, e) => {
    await idNow(() => $.session.id())
    const input = e as unknown as PeekInput
    if (!NAME_RE.test(input.name ?? '')) return { deny: 'tmux-agent: name must match [A-Za-z0-9_.-], max 64 chars' }
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    const d = await dispatchNamed(host, input.name)
    if (!d) {
      if (!projectNamed(input.name)) return { deny: `tmux-agent: no worker "${input.name}" was dispatched by this mod` }
      const seen = await peekProject(host, input.name, typeof input.lines === 'number' ? input.lines : PEEK_DEFAULT)
      return seen.ok ? { result: seen.text } : { deny: `tmux-agent: ${seen.text}` }
    }
    // The wrapper says `running` for any live pane; a terminal result.json is
    // the honest word for a worker parked at its prompt after finishing.
    const raw = d.resultPath ? (parseJson(await readOrEmpty(host, d.resultPath)) as { status?: unknown } | undefined) : undefined
    const status = typeof raw?.status === 'string' && TERMINAL.has(raw.status) ? raw.status : undefined
    const out = await peekWorker(host, d, typeof input.lines === 'number' ? input.lines : PEEK_DEFAULT, status)
    return out.ok ? { result: out.text } : { deny: `tmux-agent: ${out.text}` }
  }).catch(($, e, next) => toolFailed(PEEK_TOOL, next.error))

  on('tool.call', { tool: AWAIT_TOOL }, async ($, e) => {
    await idNow(() => $.session.id())
    const input = e as unknown as AwaitInput
    if (!NAME_RE.test(input.name ?? '')) return { deny: 'tmux-agent: name must match [A-Za-z0-9_.-], max 64 chars' }
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    const eps = (await scan(host, { claim: false })).episodes.get(input.name) ?? []
    const d = typeof input.seq === 'number' ? eps.find(x => x.seq === input.seq) : eps.at(-1)
    if (!d) {
      return { deny: eps.length ? `tmux-agent: "${input.name}" has no episode ${input.seq} (episodes: ${eps.map(x => x.seq).join(', ')})` : `tmux-agent: no worker "${input.name}" was dispatched by this mod` }
    }
    const out = await awaitWorker(host, d, typeof input.max_seconds === 'number' ? input.max_seconds : AWAIT_DEFAULT_SECONDS, d === eps.at(-1))
    return out.ok ? { result: out.text } : { deny: `tmux-agent: ${out.text}` }
  }).catch(($, e, next) => toolFailed(AWAIT_TOOL, next.error))

  on('tool.call', { tool: KEYS_TOOL }, async ($, e) => {
    await idNow(() => $.session.id())
    const input = e as unknown as KeysInput
    if (!NAME_RE.test(input.name ?? '')) return { deny: 'tmux-agent: name must match [A-Za-z0-9_.-], max 64 chars' }
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    const d = await dispatchNamed(host, input.name)
    if (!d && projectNamed(input.name)) return READONLY_PROJECT
    if (!d) return { deny: `tmux-agent: no worker "${input.name}" was dispatched by this mod` }
    const keys = Array.isArray(input.keys) ? input.keys.filter((k): k is string => typeof k === 'string') : []
    const out = await pressKeys(host, d, keys)
    return out.ok ? { result: `${out.text}.` } : { deny: `tmux-agent: ${out.text}` }
  }).catch(($, e, next) => toolFailed(KEYS_TOOL, next.error))

  // The panel from the model's side: the same openPanel /workers runs, so it is
  // recorded for reopen after a reload exactly like a typed /workers.
  on('tool.call', { tool: PANEL_TOOL }, async ($, e) => {
    const close = (e as unknown as { action?: unknown }).action === 'close'
    const redraw = () => void $.ui.invalidate('ui.render')
    if (close) {
      if (!panel.open) return { result: 'workers panel is already closed.' }
      closePanel(redraw)
      return { result: 'workers panel closed.' }
    }
    if (panel.open) return { result: 'workers panel is already open.' }
    const failed = await openPanel(redraw, (ms, fn) => $.clock.every(ms, fn))
    return { result: failed ?? `workers panel opened above the prompt (${panel.rows.length} worker row(s)).` }
  }).catch(($, e, next) => toolFailed(PANEL_TOOL, next.error))

  // /reload-plugins cannot run inside the tool call (the turn waits on it and
  // $.command.run rejects there); a timer queues it for when the session is idle.
  // Before this, every update waited for the person to type /reload-plugins.
  // A call while one is queued joins it: two calls 0.7 s apart ran both reloads twice (10-22).
  let reloadQueued = false
  on('tool.call', { tool: RELOAD_TOOL }, async $ => {
    if (reloadQueued) return { result: `/reload-plugins and /reload-skills are already queued for when this turn ends (mod ${MOD_VERSION} now).` }
    reloadQueued = true
    $.clock.after(0, async () => {
      // Cleared before the commands run, so a later update gets its own reload.
      reloadQueued = false
      for (const command of ['reload-plugins', 'reload-skills'] as const) {
        await $.command.run({ command }).catch(err => $.ui.log(`/${command} failed: ${String(err)}`))
      }
    })
    return { result: `/reload-plugins and /reload-skills are queued for when this turn ends (mod ${MOD_VERSION} now).` }
  }).catch(($, e, next) => toolFailed(RELOAD_TOOL, next.error))

  // While this mod is loaded the wrapper verbs have tools, and the collector owns
  // the wait: a hand-typed `agent-tmux <cli> assign|status|...` from Bash would be
  // a second supervisor (or a dispatch the collector never hears about, because
  // only the tool writes dispatch.json). `--help` is inspection and passes.
  // A subagent's call (agentId set) passes: a tool result reaches the main loop
  // only, so a workflow conduit agent (consensus-gate, plan-pipeline `cli`) must
  // drive and wait on its worker from Bash itself (W42-16, live 2026-10-09).
  on('tool.call', { tool: 'Bash' }, ($, e, next) => {
    const command = (e as unknown as { command?: unknown }).command
    if ((e as { agentId?: string }).agentId) return next(e)
    if (typeof command !== 'string' || !BASH_GATE_RE.test(command) || HELP_RE.test(command)) return next(e)
    const verb = BASH_GATE_RE.exec(command)?.[2] ?? 'assign'
    const route =
      verb === 'assign'
        ? `${TOOL} (only the tool writes the dispatch record the collector reads)`
        : verb === 'send' || verb === 'send-wait'
          ? `${TELL_TOOL}`
          : verb === 'stop'
            ? `${STOP_TOOL}`
            : verb === 'status' || verb === 'capture' || verb === 'probe'
              ? `${PEEK_TOOL} (one snapshot of the pane and its state)`
              : undefined
    return {
      deny:
        `tmux-agent: do not run \`agent-tmux … ${verb}\` from Bash while the tmux-agent mod is loaded — ` +
        (route ? `use ${route}.` : 'the collector wakes this session when the worker finishes; /workers shows its state now.'),
    }
  }).catch(($, e, next) => {
    // Open on failure: a broken gate must not block every Bash call; the log names it.
    hookFailed('Bash gate', next.error)
    return next(e)
  })

  // The waiter stays offered: `isOffered: false` hides a type at dispatch as
  // well as in the listing, and the rewrite below is a model-facing dispatch —
  // live 2026-09-26 every runtime brief was refused, its worker already started.
  on('agent.spawn', async ($, e, next) => {
    const m = RUNTIME_LINE.exec(e.prompt)
    if (!m) return next(e)
    const profile = m[1] ?? ''
    if (!waiterReady) {
      return {
        deny: `tmux-agent: this brief names runtime tmux/${profile}; call ${TOOL} with profile "${profile}" instead of the Agent tool, and keep the runtime line in the brief: it keeps the worker on tmux, and the collector delivers its result.json.`,
      }
    }
    if (e.name) {
      return {
        deny: `tmux-agent: a runtime tmux/${profile} Agent call must not set name (a named spawn becomes an idle teammate); drop name`,
      }
    }
    const host = world
    if (!host) return { deny: 'tmux-agent: the mod did not bind' }
    const brief = stripRuntimeLine(e.prompt)
    const assignInput = { profile, name: workerBase(e.description), dir: e.cwd ?? sessionCwd ?? '', brief }
    const owner = await idNow(() => $.session.id())
    const gated = await runDispatchGate($, TOOL, assignInput, { id: owner, cwd: sessionCwd })
    if ('deny' in gated) return gated
    // shortcut: an Agent spawn result has no text channel to the model, so an exit-0 note is only logged; carry it on the Agent tool result if a gate note ever matters there.
    if (gated.note) host.log(`dispatch gate note (${assignInput.name}): ${gated.note}`)
    let spawned: Awaited<ReturnType<typeof next>> | undefined
    const assigned = await assignWorker(
      host,
      assignInput,
      {
        owner,
        ownerCwd: sessionCwd,
        down: () => collectorDown(gate),
        // Inside the action lock (§5, §8): the binding record names this lock's
        // token and is on disk before `next()` yields, so a collector tick cannot
        // submit E1 with no waiter. After the lock drops, that record is no waiter.
        bindWaiter: async (stateDir, token) => {
          const waiterPath = `${stateDir}/episodes/1/waiter`
          const name = stateDir.slice(stateDir.lastIndexOf('/') + 1)
          await host.write(waiterPath, JSON.stringify({ binding: true, token }))
          try {
            spawned = await next({
              ...e,
              subagentType: WAITER_TYPE,
              model: 'sonnet',
              background: true,
              description: name,
              prompt: waiterPrompt(stateDir, name),
            })
          } catch (error) {
            await host.write(waiterPath, '{}')
            throw error
          }
          if (!spawned || spawned.deny || !spawned.agentId) {
            await host.write(waiterPath, '{}')
            return
          }
          await host.write(waiterPath, JSON.stringify({ agentId: spawned.agentId }))
        },
      },
    )
    if ('deny' in assigned) return { deny: assigned.deny }
    if (!spawned) return { deny: `tmux-agent: waiter did not bind for "${assigned.name}"` }
    // Refused downstream (another plugin's spawn hook): the worker is already
    // running, so say so — a bare deny reads as "nothing started" and invites a
    // second dispatch. Without a waiter the collector delivers it as usual.
    if (spawned.deny) {
      return { deny: `${spawned.deny} — tmux worker "${assigned.name}" was dispatched anyway; the collector will deliver its result. Do not dispatch it again.` }
    }
    return spawned
  }).catch(($, e, next) => {
    const why = hookFailed('agent.spawn', next.error)
    // Called: the waiter spawn settled, and a replay hands that back without a second spawn.
    if (next.called || !RUNTIME_LINE.test(e.prompt)) return next(e)
    // Closed on failure: next(e) would run a runtime brief as an in-process agent.
    return {
      deny: `tmux-agent: runtime tmux/${RUNTIME_LINE.exec(e.prompt)?.[1] ?? ''} dispatch failed (${why}); a worker may already be running — check /workers before dispatching again`,
    }
  })
}

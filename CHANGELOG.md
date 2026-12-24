# Changelog

## Unreleased

- MCP server for Codex and Cursor: rebuilt with updated packages; `npm audit` goes from 10 known vulnerabilities to 0. Same five tools.

## v0.57.11 - 2026-12-11

- Reuse worker session lookup, snapshot formatting, command error handling, and Node version checks across entry points.

## v0.57.10 - 2026-12-11

- Workers band: a folded band refreshes its header once a minute instead of after every 10 s collector pass. Same load on 0.57.9: folded 52 s CPU per 120 s, hidden 28 s, and the same session hidden 24 s (#12).

## v0.57.9 - 2026-12-11

- Locks: a holder releasing a lock keeps retrying for about 5 s, with a jittered wait, while other collectors hold its maintenance section. Before, it gave up after about 1 s under three concurrent writers and leaked the snapshot lock, so every later read was stale. Checked: 10 rounds of 3 writers x 9 reads on state-root copies, 0 stale.
- Not verified: run-all-smokes (no tmux on this Mac).

## v0.57.8 - 2026-12-11

- Workers snapshot: a snapshot lock held more than 30 s by a live process is treated as leaked and taken over. A hot reload could drop the collecting activation before it released the lock; the holder was then the live Claude process, so every view stayed on one old snapshot. Checked on state-root copies with the real leaked lock: 40 s old is recovered, 5 s old is left alone.
- Not verified: run-all-smokes (no tmux on this Mac).

## v0.57.7 - 2026-12-11

- Workers snapshot: rows reused from the shared snapshot are re-tagged for the reading session. Before, a second session in the same cwd saw the collecting session's workers as its own and hid its own workers. Checked on a state-root copy: the viewer's cached view now equals its own fresh collection.
- Not verified: run-all-smokes (no tmux on this Mac).

## v0.57.6 - 2026-12-11

- Workers snapshot: a writer killed while holding `.snapshot.lock` is now recovered by the next collector (the lock age is read from the link itself; before, a dead holder left every view `stale`). A fresh view's `revision` is the collection number stored in the snapshot file, so two writer processes no longer report the same number for different collections. A view blocked by a dead process's maintenance guard reports `complete: false` with the guard path.
- Checked on real processes against copies of the real state root (kill -9 of the writer, two concurrent writers, `hc ls` failure shown as `hc ?`). Not verified: run-all-smokes (no tmux on this Mac), two-cwd and owner/viewer isolation.

## v0.57.5 - 2026-12-11

- Mod: the workers panel opens again at session start and after a reload, folded, unless the person hid it in that session (`[ hide ]`). Reverts de23d4f, which removed that open with the title "keep popup closed on session start"; the README and the #11 acceptance both say the folded title bar is there from the start. Collection and heartbeat were not affected.
- Not verified: the run-all-smokes suite (this Mac has no tmux); the reopen after `/reload-plugins` is checked live after install.

## v0.57.4 - 2026-12-11

- Workers: the band, the TUI and the dashboard/commander share one ledger snapshot (`.snapshot.json`, 2 s TTL) instead of each reading the ledger (75d561f). The folded band stops fast reads (ca5f5b8); the popup stays closed on session start (de23d4f); the TUI draws rows and the status line from the same snapshot (7556097).
- Why this release: these fixes sat on main under version 0.57.3, so `claude plugin update` reported "already at the latest version" and kept the old hook files.

- Mod: `mcp__tmux-agent__assign` reads the profile's `heuristic_family` when its `bin` is not a proven program name. A profile whose `bin` is a wrapper of claude or codex and that says `heuristic_family=claude` (or `codex`) now starts on hc and shows in herdr, instead of falling back to tmux. A `generic` family or none still falls back. The `codex` `--no-daemon` flag follows the same resolved family. Before, the list matched the `bin` name only, so a wrapper of claude on PATH never reached hc. A `bin` given as an absolute path still falls back to tmux (the PATH lookup does not take one).
- Verified (2026-12-08, working tree loaded with `claude --plugin-dir mods/tmux-agent`, installed mod switched off for that launch only): `assign` with a profile of `bin=<claude wrapper on PATH>` and `heuristic_family=claude` returned `launched "…" as hc t…, backend hc … a tab in the Herdr space "workers"`, and the worker answered its probe line on its pinned model. A profile with `bin=claude` still went to hc and answered.
- Not verified: the same `assign` through an installed release; `heuristic_family=codex` on a wrapper.

## v0.57.3 - 2026-11-28

- Tests: the unit, contract and smoke suites are removed: `mods/tmux-agent/tests/`, `mcp-adapter/test/`, the `*.contract|race|recover.node.ts` files, `lib/fixtures/`, `check-tmux-socket-isolation`, and every `scripts/test-*-smoke` but `test-version-sync-smoke` (it reads the real version files and rebuilds the real bundle). Owner: 「smoke 只是 fixture， 為啥不刪 浪費人力」「我們追求的真實的 e2e 可以用便宜模型測啊」. `AGENTS.md` and `docs/wiki/Contributing.md` now say: prove a change on the real system with workers on a cheap model.
- Not verified: nothing new in the mod or wrappers; the real assign check after this release runs on agy-flash.

## v0.57.2 - 2026-11-28

- Skills: `using-tmux-agent-tools` COLLECTOR step 1 now carries the same exception as SELECT: work that needs `result.json`, `await`, or `tell` keeps a `runtime: tmux/<profile>` line in the assign brief, and assign then always starts tmux. Before, step 1 said "Do not put a backend in the brief" and sent that work only to the Agent tool, against SELECT. The Agent tool with that line and no `name` still starts tmux through the result waiter. L2 post-hoc review A-06, round 2.
- Not verified: a live consensus-gate run that keeps the runtime line and awaits a tmux worker with the mod on.

## v0.57.1 - 2026-11-28

- Skills: `using-tmux-agent-tools` names the one case that keeps a backend in the brief: a `runtime: tmux/<profile>` line when the caller needs result.json, `await` or `tell` (a recipe that waits on the worker). L2 post-hoc review A-06.
- Not verified: a live consensus-gate run that keeps the runtime line and awaits a tmux worker with the mod on.

## v0.57.0 - 2026-11-28

- Skills: `using-tmux-agent-tools` routes in this order: a built-in dispatch tool that this runtime loaded (the mod's `assign`, which picks hc or tmux itself), else an hc terminal started by hand when hc is usable, else tmux. Work that needs the `result.json` collector, a remote start, or fanout, dialogue, dag, monitor or commander stays on tmux until hc has them. A `runtime: tmux/<profile>` Agent call is the way to get `result.json` from Claude Code.
- Mod: the plugin option `first` now defaults to `hc`: `mcp__tmux-agent__assign` tries herdr-core first and falls back to tmux before launch (no hc terminal, core down, program without a proven task flag). An unset or blank option means `hc`; set `first=tmux` to try tmux first. A non-empty `TMUX_AGENT_FIRST` overrides the option; a blank one counts as unset, so the option decides.
- Fix (mod): an `assign` called by another plugin through `$.tool.call` always starts a tmux worker. byo-provider's `cli=tmux/<profile>` route reads the tmux receipt and polls `mcp__tmux-agent__await` for `result.json`; under `first=hc` it got an hc receipt, failed with `assign gave no worker name`, and left the hc worker running. An `assign` whose brief keeps a `runtime: tmux/<profile>` line also starts tmux, and the spawn hook's deny when no waiter is registered now says to keep that line, so the retry keeps `result.json` and the collector instead of starting an hc worker. A `runtime: tmux/<profile>` Agent call already stayed on tmux (it calls the tmux path directly); a test now pins both.
- Mod band and `workers-tui`: every row names its backend after the selection marker, `tmux · ` on worker and project rows and `hc · ` on hc rows (the band's hc rows already had it), so tmux and hc workers can be told apart at a glance. The header counts are unchanged. A `workers-tui` row too narrow for the label and 5 cells of name or state gives up its number, then its marker blanks, then its glyph; last, the selected row's `›` gives way to reverse video, which takes no cell.
- Not verified: a real `assign` through the reloaded mod opening an hc worker; byo-provider routing through a live tmux profile; reverse video on a narrow selected row in a real terminal.

## v0.56.3 - 2026-11-27

- Mod: the killed-hc sweep on the collector clock now logs a failure at most once per session, as the band's `hc ls` read already did. With a remote hc machine on a slow relayed link, `hc ls --all --json` took 2.4–2.5 s in 3 of 5 runs, past the 2 s run cap, and every 10 s tick printed `tmux-agent: killed hc sweep failed: … still running after 2000ms` again. A failed sweep still skips that tick; the next tick tries again.
- Not verified: the live session after reload (the log line appearing at most once) is checked by the commander after this release, not by the suite.

## v0.56.2 - 2026-11-26

- Router skill: the product-file watch no longer depends on the brief naming products. Every brief names its products (its `WORKER_ARTIFACT`, plus any run dir or log), and the commander adds one before dispatch if it has none. Before, a brief with no product path left a quiet worker with no watch, the same gap as before 0.56.1.
- Not verified: no live commander session has run with the new text.

## v0.56.1 - 2026-11-26

- Commander supervision now matches the agent-scripts kernel (4.54.0), which wants a monitor that wakes on new products, errors, idleness and stalls.
  - After `assign`, `peek` once to check that the worker took the brief, arm a `Monitor` on the product files the brief names (wake on a new or changed file, an error line, or no change for the stall time), then end the turn. After a `tell` correction, `peek` once to check the next action. An hc launch: read the screen once.
  - The skill now lists what the collector really wakes on: a result, a launch failure, a pane gone with no result, a hook-trust dialog, a quota/login blocker. A quiet pane and other dialogs never wake the session (workers.ts: "Quiet with no blocker: an observation for the log, never a wake-up"); the product-file watch covers that gap.
  - A `peek` loop, a Bash `status`/`capture`, a proxy or a `result` wait is still a second supervisor; a watch on product files is not. The `assign`, `tell` and hc receipts, the `await` description and the router skill say this.
- Not verified: no live commander session has run with the new text.

## v0.56.0 - 2026-11-24

- `workers-tui` hc rows: live rows first, then finished. Each part lists this machine, then each remote machine (`<machine>/tN` addresses from `hc ls`) by name. Live rows put each parent before its children; finished rows go newest first. A dim title line (`── <machine>`, `── 已結束`, `── 已結束 · <machine>`) sits above each group but this machine's live rows; titles are not selectable, digits and `j`/`k` skip them, and `+N more` counts rows only. A remote row drops the machine prefix, which its title names. Verified on the live hc core (one local, two remote machines).
- Mod: the hc `assign` receipt now closes with `hc kill <address>`, then `hc rm <address>`; it said only `kill`, so every closed hc worker stayed as a finished row.
- Mod: the collector clock (10 s) runs `hc rm` on this session's own killed hc rows. A row that ended by itself stays (its screen can be the only copy of a result), and so do rows already killed at the first sweep, for `[ clear ]`. Verified live: an hc worker under this session's terminal, killed, left `hc ls --all` within one tick; another parent's finished rows stayed.

## v0.55.1 - 2026-11-23

- Tests: nine hc tests that only fed imagined Host results or repeated another test are removed; the node host's `timedOut` case now sits in the SIGTERM test.
- `sendHc` and `interruptHc` share one write path, and the hc preflight hands back the `hc` binary it already found. Review-round tags are gone from comments, test titles and these notes.
- `workers-tui` hc writes: the write-result check is back to what the two real hosts can return. `host.run` is an async function in both hosts (`host.node.ts` resolves `{ exitCode: number, stdout, stderr, timedOut?, signal? }`; the mod's `wholeRun` returns the engine's typed result or rejects with an `Error`), so the guards for a synchronous throw, a non-`Error` rejection, a non-object result, a non-integer exit code, a non-string stderr and a re-read getter are gone, and `captureError` no longer names a timeout from an `ETIMEDOUT` code or from words in the error text (the node host reports `timedOut`; the engine's text is passed through). Real outcomes read as before: exit 0 sent, exit N failed, `timedOut` / a signal / exit -1 / a rejection delivery unknown.

## v0.55.0 - 2026-11-23

- `workers-tui`: in 編輯, `t` on a live own-parent hc row opens the same prompt the worker `t` uses and sends with `hc send <address> <text>`; `i` runs `hc interrupt <address>` (hc presses the program's own stop key; it never kills). Another hc terminal's row, or an ended one, runs nothing and the hint says why. A failed call (hc exit non-zero, no core) shows in the status line and is never retried. `x`/`d` (kill/rm) act on own-parent rows only.
  - The owner terminal is `--hc-parent`: the band passes this session's `$HC_TERMINAL_ID`, because a split-window inherits the tmux server's env and a new app tab its own, so neither carries the commander's. `workers-tui` falls back to `$HC_TERMINAL_ID` for a manual launch from that shell.
  - Tests: a contract test pins the exact argv for both calls, a failed send, viewer/preview/other-parent/finished no-ops, `x` limited to own rows, the hints at 80 cols and `TMUX_AGENT_AMBIGUOUS_WIDTH=2`; a register test pins `--hc-parent t21` in the TUI argv. Two more tests: `readHc` puts a live row before a finished one whatever the `hc ls` order, and a failed `hc get` is never retried.
- `workers-tui` / band hc actions:
  - Sending and interrupting now re-read the target with one `hc get` right before the call, after the PATH and socket probes: same address, live, own parent, else no `hc` command and the status line says why. The prompt is bound to the address it opened on, so a selection change mid-typing cannot retarget it.
  - A draft survives an uncertain submit: a row that is missing or `hc ?` when Enter is pressed keeps the text and the prompt, and the same Enter sends once the row is listed again. A row that ends (or turns another parent's) while the prompt is open keeps the draft and names the reason.
  - Two ids are distinct: **self** (this process's `$HC_TERMINAL_ID`, used only to hide the terminal's own row) and **owner** (`--hc-parent`, else env) for the finished-row filter, `x`, `d`, `c` and every mutation guard, `stopAll` included. Before, `--hc-parent t21` with env `t99` showed and could delete `t99`'s finished rows and hid `t21`'s.
  - A write that ends with no exit code — `execFile` killed at its ceiling, or any rejection — reads `delivery unknown (<its own text>)` and is never resent; a slow exit 0 counts as sent and an explicit `exit 1` keeps `exit 1: <stderr>`. Only the host's structured `timedOut` names a timeout; no text is ever matched, in the mod either: the engine throws one error class for a timeout, an abort and a spawn failure alike, so `tell` now says `stopped without a result … delivery unknown` rather than claiming a deadline.
  - The preflight `hc get` must answer for this exact address and say `state: live`; a response naming another terminal, or one with no lifecycle state, writes nothing and names why. The write always goes to the address asked for.
  - A refusal before any write keeps the prompt and its draft, so the same Enter retries; after a timed-out write the prompt closes and nothing is resent.
  - `x` is offered only in 編輯: preview and viewer keep their read-only hints, and another parent's Detail gives up `b/f scroll` before it cuts `Esc mirror` at 80 columns.
  - At 80 columns an armed `x` keeps its `[ x stop <name>? press again ]` and `ends its hc terminal · Ns`; t/i shortcuts go first. Another parent's Detail footer carries the reason.
  - The `/workers` band gives a selected live own-parent hc row the same tell Input (`hc send`) and `↯ interrupt` (`hc interrupt`) a tmux row has; another parent's or a finished row shows neither.
  - A blocked `kind=question` hc row stays actionable by `t`/`i`: a manual send is an explicit owner act, matching the tmux tell (no blocked/question refusal).
  - A write result is classified by an allowlist: only a resolved result with a whole exit code >= 0, no signal and no timeout is `sent` or a refusal (`failed (exit N: …)`). Anything else — a rejection of any type (a string, `undefined`, even a rejected `{exitCode: 0}`), a missing or non-integer exit code, a non-object result — reads `delivery unknown` with one write and no throw. The write path is total: the call runs inside one try (a synchronous throw, any rejection or a bad thenable is kept as the outcome) and reading the outcome sits in a second guard, so an unreadable result (a `null` message, a throwing getter, a Proxy) is also `delivery unknown`. A call that never settles is the Host's deadline, which reports `timedOut`; a late exit 0 still reads sent.
- Verified live (private tmux, `--session <throwaway> --hc-parent <owner>`): 150 and 80 columns (measured 80-column max display width: 80); viewer and preview refuse `t`; in 編輯 `t` → `sent to hc <addr>` and the child received the text; `i` → `interrupted hc <addr>` and the child ended. Not verified: the installed plugin and a live band.

## v0.54.0 - 2026-11-23

- `workers-tui`: hc rows now read like the worker rows. They leave the 4-line footer and join the one scrollable list, after the worker rows and live before finished, so `j`/`k` and the digit keys `1`-`9` reach every hc agent.
  - A row is `N: ` digit, a coloured glyph from the existing set, then `name  @parent  mark  age  repo`: no per-row `hc ·` or `read-only`, no whole-row dim or bold, no `未記錄`, the repo name instead of the full cwd. The address shows dim after the name from 120 columns. When narrow, the repo goes first, then `@parent`, then the age.
  - The mark and colour follow the status: `working · <agent> · turn N` (green), `blocked · <agent>` (magenta `?`), `idle · <agent> · turn N` (yellow), `done · <agent> · turn N` (cyan `✓`; a finished turn, never "delivered"), `starting · <program>` or `<status> · <agent>` (yellow), `exited 0 · turn N` (cyan `✓`), `killed` or `exited <code>` with a signal when there is one (red), `ended` (cyan `✓`, a finished row with no exit code and no kill).
  - The title reads `hc N live · M ended` (` · 0 ended` is left out).
  - The list is drawn from `hc ls` at once. One `hc get` runs when an address first appears and fills in the age (`created_ms`) and the program (`foreground.argv[0]`, shown instead of `env`) when it lands; a result for an address that left meanwhile is dropped. It is never repeated per tick and is dropped when the address leaves `hc ls`. A row seen live gets one more get when it ends, to record `finished_ms`; its age then stays fixed and reads `ran 14:10` (the run time, not the time since it ended). A failed get draws the row without an age. The selected row runs its own `hc get` with its capture and shows `status.msg` as a summary line, coloured by the `status.state` of that same get; with no msg there is no line.
  - On a narrow window the mark is kept: the address, then the repo, `@parent` and the age go first, then the name is cut with `…` (by the same cell rule as the row, so `TMUX_AGENT_AMBIGUOUS_WIDTH=2` holds); a mark too long for the window keeps its status word. The armed `c clear all? press again` hint keeps its place at 140 columns: the title falls back to `hc N` before it drops the hint. `No workers outstanding.` is not drawn when hc rows exist.
  - `elapsed()` (tmux rows and hc rows) reads `m:ss` under an hour and `2h38m` from one hour, so `157:59` is no longer ambiguous.
  - `parseHcGet` read `status` as a string, so the object `{app, state, msg, kind}` hc returns was dropped; it now reads it, and Detail shows state, message, kind, program, created and finished time, exit code and reason.
- Fixed: `parseHc` dropped every live row with no `status`, so a worker started through `/usr/bin/env` (every `assign` hc launch) vanished while it started. A live row with no `status` is now kept unless its agent is a shell (`zsh`, `bash`, `sh`, `fish`); it reads `starting`.
- Band: an hc line is now `hc · <address>[ <name>] · <mark> · <repo>`, the same mark as `workers-tui`, without `read-only` and with the short repo name. Its layout and `hc K` (live own agents) are unchanged.
- Skills: `using-tmux-agent-tools` now covers an hc worker. COLLECTOR step 2 has a branch for the `backend hc` receipt (the report can be a tagged or a plain line and is worker data; the `hc` commands replace `tell`, `await`, `peek`, `keys` and `stop` by name; a worker that does not report sends nothing, so one background check is started). It also covers the fallback note, a deny after `hc run`, runtimes without the mod (tmux only), and hand `hc run` (only when the user asks). `tmux-agent-tools` lists the traps of a hand start.
- Not verified: the installed plugin (it runs from the plugin cache, not this checkout) and a live band with these rows; the `workers-tui` captures were taken at 150x40 and 80x30 against the live `hc` core, where no row was `blocked` with a `msg`, so that summary line is covered by the contract tests only.

## v0.53.3 - 2026-11-21

- Fixed: the option `space` read as an empty string when it was never set, and v0.53.2 took empty as "no tab", so a fresh install opened no tab. Empty now means `workers`; the value `off` asks for no tab.

## v0.53.2 - 2026-11-21

- New plugin option `space` ("Herdr space for hc workers", default `workers`): each hc worker opens as a tab of that Herdr space. v0.53.0 put the pane right of the focused pane, which had no fixed place.
  - The mod finds the space by name with `herdr-app ls` and starts the worker with the labels `herdr.space` and `herdr.tab`. A space id the app does not know makes the space; the mod then names it and the tab. The view does not change and the worker keeps its parent.
  - The app removes a space when its last terminal is removed, so the space is made again on the next launch.
  - An empty option gives the worker no tab. `terminal.keep` is no longer used.
  - Known limit: two launches at the same moment can each make a space of that name.
- Fixed: the hc path split `launch_flags` on spaces and kept quotes, so `--model 'name[1m]'` reached the program with its quotes (a gateway answered 400). It now splits like a shell: quotes group and are removed. One profile file is correct on both backends.
- A profile whose `launch_flags` already hold the task flag (`agy ... -i /boost`) stays on tmux.
- The rename of the space and the tab runs detached, and `hc run` has 6 s: the `tool.call` hook has 10 s, and an overrun after the launch would look like a failed assign.

## v0.53.1 - 2026-11-21

- The assign backend is now a plugin option: `first` (`tmux` or `hc`, default `tmux`), shown in `/config` as "Assign backend tried first". v0.53.0 had only the `TMUX_AGENT_FIRST` env, which `/config` does not show. The env still works and overrides the option. The mod reads the option with `$.config.list` (a new engine call in `permissions.txt`).

## v0.53.0 - 2026-11-21

- New: `TMUX_AGENT_FIRST` picks the backend the `assign` tool tries first. `hc` (or `herdr`) tries herdr-core first; any other value, or none, keeps tmux first.
  - The other backend takes over only before a launch: hc first falls back to tmux with the reason in the receipt, and tmux first uses hc when `agent-tmux` is missing. A failed `hc run` is reported and never retried on tmux.
  - hc takes a brief when the session is in an hc terminal, the core answers, the profile's `bin` is a program proven live in hc (`claude`, `codex`, `grok`, `agy`; custom profiles such as `sol`, `deepseek` or `agy-neon` included), and it is on `PATH`. Another program (`cursor-agent` is one) stays on tmux until a live launch proves how it takes a task. The program path is absolute: the core's `PATH` is not the session's.
  - An hc worker is outside the ledger: no `result.json` and no collector. The worker reports with `hc send <parent>`, and hc notifies the parent when it blocks, errors or exits. The `tell`, `await`, `peek` and `stop` tools do not know it; it is an hc row in the band.
  - With `herdr-app` on `PATH`, the new terminal also gets a pane in the Herdr window (`herdr-app do terminal.keep --terminal <address> --place right`, up to 5 tries: the window needs a moment to see a new terminal). The pane is right of the focused pane and goes away with `hc kill` and `hc rm`. A failure does not stop the launch; the receipt says there is no pane.
  - The `runtime: tmux/<profile>` hook, `workers-tui` and the CLI assign stay on tmux.
  - hc starts the profile's `bin` with its `launch_flags`, read from the agent-tmux profile file (user dir, then beside `agent-tmux`, then the built-in `claude` and `codex` presets). `codex` also gets `--no-daemon`, which hc's manual requires. The task is an argument (`agy` takes it after `-i`), with agent-tmux's scope text before the brief. The worker runs under `/usr/bin/env PATH=<the session's PATH>` with `--parent <this terminal>`: the core's own `PATH` has only system dirs, so a worker found no `hc`. The hc row's kind then reads `env`. An hc worker ends with its parent session (no `--outlive-parent`); a tmux worker does not.
  - Verified live: one `assignHc` launch of `claude` that reported back, one `hc run` of `codex --yolo` that reported back, one `assignHc` launch of the custom `sol` profile (`codex --yolo --model … --no-daemon`) that reported back, `hc run` of `grok` and of `agy -i` that reported back with a status, one `assignHc` launch of `agy-neon` in the final launch shape, and one `assignHc` launch of `claude` that got a pane in the session's tab. Not verified live: the `assign` tool path with `TMUX_AGENT_FIRST=hc` in a reloaded mod (the mod suite covers it with a fake `hc`).
- Known: `test-mod-permissions-smoke`, `test-lifecycle-smoke` and `test-sentinel-smoke` fail on `main` too (31 of 34 smokes pass). For the first one: The validator output changed format; the pinned file needs a refresh.

## v0.52.1 - 2026-11-17

- Band: a failed `hc ls` now logs at most once per session. A remote hc machine that keeps reconnecting made `hc ls` alternate between a 2 s timeout and success, and each cycle logged `tmux-agent: hc ls failed` again in every open session. The row still shows `hc ?` while the read fails.
- An episode whose pane exited without a result now closes quietly 24 h (`WINDOW_MS`) after its `exited` notice, as `superseded`, with no second notice. Before, it stayed open for a late result forever, so each new session in the same repo re-claimed it as an orphan (`claimed N episode(s) from session … (non-live for 90s)`); 13 such episodes had been claimed up to 44 times. A result that lands inside the 24 h is still delivered once.

## v0.52.0 - 2026-11-16

- TUI (`workers-tui`): viewer attach is now watch-only (`hc attach --observe <address>` when no owner session is held; Detail hints show `watch-only`). Owner attach (`--session`) stays `hc attach <address>`.
- Finished `hc` rows stay listed and are removed the worker way:
  - Both the band and `workers-tui` now read `hc ls --all --json`. Finished `hc` rows (`state: "finished"`) stay listed when `parent === $HC_TERMINAL_ID` (shown as `finished`; other parents' finished rows stay excluded; live rows keep their existing rule). `hc K` in the title counts live agents only, so finished rows do not change the count.
  - In `workers-tui`, `d` twice (預覽, 編輯, and viewer) on an own finished `hc` row runs `hc rm <address>` via the same press-twice arming as worker `d`; `x x` in 編輯 runs `hc kill` on live (leaving the row listed as `finished`) and `hc rm` on finished.
  - Clear all (`c` twice in `workers-tui` 編輯, `[ ✕ clear ]` twice in the band) now runs `hc rm` on this session's finished `hc` rows via `stopAll`, never touching live `hc` rows or other parents' rows.
  - `/workers stop <address>` on an own finished `hc` row is now reachable and runs `hc rm <address>`.
  - The MCP `stop` tool with `all: true` goes through the same `stopAll`, so it also runs `hc rm` on this session's finished `hc` rows. The removal cannot be undone.
  - hc drops `status` once a terminal finishes (seen in `hc ls --all --json`), so a finished record is kept without it; live shells without `status` stay skipped.
  - The `x` arm carries its verb: a live row that finishes inside the confirm window re-arms instead of turning `hc kill` into `hc rm`. Live rows are listed before finished ones, so finished rows cannot push a live row past the line cap.
  - No `hc` command runs when `hcSocketLive` fails.
- Docs: updated `mods/tmux-agent/README.md`, `skills/tmux-agent-tools/SKILL.md`, and `skills/using-tmux-agent-tools/SKILL.md` for watch-only viewer attach, listed finished `hc` rows, and `d`/`c`/`[ clear ]` removal.
- Verified live (read-only): finished records in `hc ls --all --json` carry `state: "finished"` and no `status`; `hc kill` then `hc rm` on a throwaway terminal behaved as described. Not verified: live `hc attach --observe`, and `x x`, `d d` and `[ clear ]` in the real band and `workers-tui` (the mod tests and TUI contract tests drive the band and `runTui` with fake `hc` responses and an injected attach runner).

## v0.51.0 - 2026-11-16

- TUI (`workers-tui`): drawn `hc` agent rows in the footer (up to 4) are now selectable with `j`/`k` alongside worker rows.
  - Selecting an `hc` row previews its screen via `hc read <address> --lines 2000` on the mirror refresh clock (only for the selected row, and only while `hcSocketLive` accepts a connection; never runs `hc` when the socket guard fails). `↑`/`↓`, `b`/`f`, and PgUp/PgDn scroll the preview/detail.
  - `Enter` walks `list -> preview -> Detail` (in narrow view, and toggles/opens `preview -> Detail` in standard view), displaying `hc get <address> --json` fields (`address`, `name`, `agent`, `status`, `cwd`, `parent` or `未記錄`, `turn`) plus the preview. `Esc` closes Detail back to preview.
  - Pressing `Enter` again inside `hc` Detail attaches (including in viewer mode): restores the terminal, runs `hc attach <address>` with inherited stdio taking over the terminal until `ctrl+\` detaches, then re-enters the TUI and redraws.
  - In `編輯` (`e`), pressing `x` twice on a selected `hc` row closes it using the same arm-then-confirm flow with `hc kill <address>`; hc keeps the finished record, hidden from `hc ls` (`hc ls --all` lists it); remove it in a shell with `hc rm <address>`. Worker-only keys (`t`, `i`, `-`, `U`, `d`, `c`) stay off on `hc` rows.
- Band (`mods/tmux-agent`): this session's own `hc` rows (`parent === $HC_TERMINAL_ID`, up to 3 lines) are now selectable with digit hotkeys (`1`–`9` or `/workers N`).
  - Selecting an `hc` row mirrors `hc read <address>` on the same 2s clock and room rules (yielding to worker rows and the mirror floor; never goes compact because of `hc`, and never runs `hc` when `hcSocketLive` is false).
  - The row's stop button (`x x` with the same arm-then-confirm flow) and `/workers stop <hc address>` close it with `hc kill <address>`; hc keeps the finished record, hidden from `hc ls` (`hc ls --all` lists it); remove it in a shell with `hc rm <address>`. Send, keys, tell, interrupt, and `[ clear ]` still ignore `hc` rows.
- Docs: added `hc` routing and lifecycle commands to `skills/using-tmux-agent-tools/SKILL.md`, updated `skills/tmux-agent-tools/SKILL.md` and `mods/tmux-agent/README.md` with band/TUI selection, mirror, attach, and close behavior.
- Verified live on a throwaway terminal: `hc kill` leaves a finished record that `hc ls` hides and `hc ls --all` lists, and `hc rm` removes it. Not verified: live `hc attach`, and `x x` in the real band and TUI (the TUI contract and mod tests drive `runTui` and the band with fake `hc` responses and an injected attach runner).

## v0.50.0 - 2026-11-16

- BREAKING (renamed): the TUI entry `tmux-agent-tui` is now `workers-tui`, with no alias. Re-run `install-bin`: it removes the old `~/.local/bin/tmux-agent-tui` link and links `workers-tui`. Names that move with it: the audit `caller` (`workers-tui`), the Warp launch file `workers-tui-<session>-<token>.yaml` (old `tmux-agent-tui-*.yaml` files are no longer reclaimed), the tab title, and the `--unlock-launcher` / `--migrate-launcher` / `--handover-channel` command lines the tools print.
- New: hc agents, read-only, from herdr-core (`hc`, the server Herdr.app shows): `hc ls --json`, agent terminals only (a shell has no `status`). hc records the owner itself: a terminal started with `hc run` from an hc terminal has that terminal as its `parent`. Read only while the core runs (its socket `~/.local/state/herdr-core/default/default.sock`, where `hc` looks, exists), because `hc ls` starts a core when none runs. Homebrew `herdr` (`herdr agent list`) is a separate server and is not shown.
- Band (mod 0.50.0): the title adds ` · hc N`, the agents whose `parent` is this session's `$HC_TERMINAL_ID` (its own terminal excluded); up to 3 text rows (`hc · <address>[ <name>] · kind · status · read-only`, the last `+N more hc agents (hc ls)` when cut), no hotkey, not counted by `[ clear ]`. These rows yield first: worker rows, goal lines and the mirror's floor are laid out before them, and with no room only the title count remains (never compact because of them). `hc ?` and one log line when the read fails; no segment, and no `hc` run, without `$HC_TERMINAL_ID`, `hc` on `PATH`, or a running core. hc runs only when its socket accepts a connection (a one-line `perl` probe; without `perl` on PATH the segment is not shown).
- TUI: the title adds `hc N`; the footer lists up to 4 hc agents (all machines), then `+N more`, each with its owner `@<parent>` or `未記錄`, and its cwd. No key acts on them.
- agent-tmux: every worker pane starts with `HC_TERMINAL_ID` and `HC_SCOPE` empty (start, resume, start-ssh). The tmux server kept the hc identity of the terminal that started it, so a worker's `hc run` child was that terminal's child.
- Fixed with it (L1 review): `workers.cli.node.ts` ran nothing and exited 0 from a path with a space or non-ASCII character (its entry guard compared a raw `file://` string); it now uses the guard the other node entries use. The TUI footer shows at most 4 hc agents, then `+N more`, so worker rows keep their room.
- Not verified: a live band render inside Claude Code (the mod suite drives the band with fakes).

## v0.49.0 - 2026-11-13

- BREAKING (removed): `--workdir-fresh` and `tmux-agent-sessions cleanup --force`. Also removed: the managed git checkout lifecycle. `--workdir-fresh` on `agent-tmux <cli> start` / `oneshot`, the `tmux-agent-worktrees` script (`list`, `prune`), `scripts/test-worktree-lifecycle-smoke`, the `git_worktree` doctor check, and `tmux-agent-sessions cleanup --force` (it only overrode the dirty-checkout refusal) are gone. `cleanup --execute` stops matching sessions without a dirty-checkout check. A worker is launched in the directory the caller names; no script in this repo creates a second checkout. Old `worktree.json` and `fresh-worktree` files in an agent dir are no longer read. Owner ruling 2026-11-13.
- Not verified: old on-disk metadata files (`worktree.json`, `fresh-worktree`, `.tmux-agent-worktree/`) are not cleaned and not read; no live worker run after the removal (checks: 34 smokes, `tsc` on the mod and node configs, `sync-mod-core --check`).

## v0.48.5 - 2026-11-04

- Removed: `capture --physical-lines` and its awk secret matcher (added in 0.48.2). The TUI mirror is back on the joined `-J` capture and the existing redaction path. This closes the 0.48.4 leak where a multi-line secret whose first line wrapped at a space was shown unmasked. Owner: 「刪啊」.
- Removed: the wide side-by-side TUI layout (>= 120 cols, added in 0.48.0). Every width >= 80 draws the stacked layout v0.47.0 had: list, full-width rule, full-width preview. At 120+ the list text no longer runs into the preview. Owner: 「以前某個版本都好好的」.
- Net -154 lines. Done by a Sol worker; checked at 123x105, 160x105 and 92x105 against a live worker, one viewer at a time.
- Not verified: the 70-col narrow view still shows a blank body after `1` until Enter (not changed); a live look in Warp.

## v0.48.4 - 2026-11-04

- Fix (security, secret redaction in `capture --physical-lines`): 0.48.3's `-N` pads every unwrapped row with spaces up to the pane width, so a multi-line secret (a PEM key) shown on short rows no longer matched. The matcher now scans the rows twice, with and without each row's trailing spaces, and masks a match from either. Found by the automated commit security review of 4275c7a; the mirror regression test fails on 0.48.3.
- Not verified: the joined (`-J`) capture path was not re-audited for multi-line secrets; a live mirror in Warp.

## v0.48.3 - 2026-11-04

- Fix (security, secret redaction in `capture --physical-lines`, new in 0.48.2): the match value drops every `\r` and `\n`, so a secret read from a CRLF file is still masked; the physical capture adds `-N`, so a secret with a space as the last cell of a wrapped row is still masked (tmux trimmed that space). Both found by the automated commit security review; the mirror regression test now fails on 0.48.2 for each.
- Not verified: a live mirror in Warp.

## v0.48.2 - 2026-11-04

- Fix (TUI rule): the dim `─` rule under the list fills the terminal width; it was capped at 59 cells.
- Fix (TUI frame): `frameOf` counts the bottom footer apart from the top chrome, and the standard preview's `y` includes the list, more line and rule, so the rectangle fitWorker sizes is the one drawn (92x60: rect y 3 vs drawn 5 before, both 5 now).
- Fix (mirror): the capture's final newline is not a pane row (`TOP\nBOTTOM\n` gave three rows), so the live tail no longer shifts up one row.
- Fix (mirror): the TUI colour mirror captures physical rows (`--physical-lines`, no `-J`): a soft-wrapped line is no longer joined and cut, and blank bottom rows stay. Secret redaction also masks a secret split across rows. Plain CLI capture keeps joined lines.
- Fix (band): `lib/workers.ts` measures, pads and clips ambiguous-width characters as 1 cell, like tmux and the TUI.
- Diagnosis and fix by a Sol worker; reproductions before and after for each. Owner: 「你問 sol 吧」.
- Not verified: the 92-col title bar that looked short in the owner's screenshot (renders 92 cells before and after); the exact `scrollback 1–93 of 94` state; a live look in Warp.

## v0.48.1 - 2026-11-04

- Fix (TUI width): an East Asian Width A character (`─`, `·`, `●`, `…`, `↑`) counts 1 cell by default. tmux lays out the mirrored pane with 1, and Warp draws 1; counting 2 cut a worker's `─` input rules at half the preview width and left the header bar short. `TMUX_AGENT_AMBIGUOUS_WIDTH=2` stays as the opt-in. Owner: 「好像又是動態寬度、上下沒處理好」.
- Fix (mod core): `mods/tmux-agent/hooks/lib/ledger.ts` and `workers.ts` were not re-synced after the `d` delete change; `scripts/sync-mod-core` brings them back to byte-identical.
- Tests: `test-wrapper-limits-smoke` case k reads tmux's global defaults from a bare `-f /dev/null` server instead of hard-coding them (tmux 3.8 defaults to `mouse on` and theme colors).
- Fix (TUI render): each row ends with an SGR reset. `tmux capture-pane -e` leaves a background open at a line end (the reset opens the next line), so a Codex diff band in the mirror colored the next row's list column. Owner: 「盤版有點詭異」.
- TUI `d` (press twice) deletes the selected worker's row in 預覽, 編輯 and the viewer: with no live tmux session, inside its action lock, `<v3>/<name>` moves to `<v3>/.removed/<name>-<ms>` (scan skips dot-dirs; nothing is rm'ed) and a `delete` TUI audit entry is written. A live session, or a `tmux ls` with no answer, is refused; project rows ignore `d`. Owner: 「我需要刪除功能啊 這種 xx 又刪不了 我需要外層列表就能刪」.
- Fix (TUI flicker): a repaint no longer clears the screen. It homes the cursor, erases and redraws each line inside synchronized output (`?2026`), and erases below a shorter frame; a frame equal to the last one is not written. Only the first draw and a resize clear. Owner: 閃屏.
- Not verified: a live look at the TUI in a terminal that draws ambiguous characters 2 cells wide; `lib/workers.ts` (the band) still counts them 2. No tag, push of a tag, or GitHub release for this version.

## v0.48.0 - 2026-10-31

- TUI: 預覽 is the default. `e` enters 編輯 when this TUI holds the owner; with no session it opens the picker (`j`/`k` or `1`–`9`, Enter claims that live session in this process; `j`/`k` keep the highlighted session on screen). Picker session and cwd text is sanitized; OSC and other non-SGR controls in those fields are not drawn. Owner: 「預覽跟編輯雙模式 預設是預覽我覺得ＯＫ啊 只是就不能複製很不方便」「誰會沒事記一堆指令 你還不如支援可以按鈕去編輯之類的 開新視窗之類的啊」「tui 或是預覽的更新頻率又很謎」.
- Keys: 預覽 uses `j`/`k` and `1`–`9` to select, `↑`/`↓` to scroll one line, `b`/`f` and PgUp/PgDn to scroll a page, Enter for detail, `a` for all/own, `r` to re-read and clear the selection, `q` to quit. 編輯 adds `n`, `+`, `t`, `i`, `x`, `-`, `U`, `c` (`x`, `-`, `U`, `c` ask twice). `n` and `+` refuse when the cwd is unknown. Esc disarms, closes detail, leaves a narrow preview, leaves the picker, leaves 編輯, clears the selection, then quits. Mouse reporting stays off. `?1007h` turns the wheel into `↑`/`↓`.
- Refresh: rows every 2s, the mirror every 1s, the stall sweep every 10s. Each job is single-flight. A failed read keeps the previous age. `r` during a run queues one more. The title shows `更新 Ns 前`, and ` …` while the rows read is in flight. The band title shows the same age; its rows read and mirror share one 2s tick, and each redraws when it finishes so a slow read does not hold the other's paint.
- Band `[ ⧉ tui ]` (hotkey `t`): inside tmux, a split (B1). Warp, iTerm2, and Terminal.app open a window (B2). One ready TUI per owner; a second press focuses the first. iTerm2 and Terminal.app record this process's tty (`tty` on stdout when `/dev/fd/1` is not a symlink); a failed lookup is logged and the claim stores no locator, never tty `unknown`. Dead-lock recovery and the next publish share one fence, so a live holder is not removed and a ready record is not overwritten by the caller who lost.
- Trade-off: `↑`/`↓` now scroll; `j`/`k` select. Zed (and any other `TERM_PROGRAM`) opens Terminal.app, and the toast says so. SSH without tmux cannot open a window (`cannot open a window on your machine over SSH`, full command kept). A second TUI focuses the first. Warp only raises the app and names the tab; it does not focus a window.
- Not verified: drag-select and the wheel on each terminal (Warp, iTerm2, Terminal.app, Zed); a live window open; the macOS Automation dialog on the first `osascript`. No tag, push, or GitHub release for this version.

## v0.47.1 - 2026-10-30

- Fix (trust): `/workers trust <name>` sends `t` only for the hook dialog the owner notice showed. It needs that dialog text, re-reads the visible screen (no scrollback) right before `send-keys`, and refuses unless the last line is `Press t to trust…` and the dialog equals the reviewed one. A worker's output that quotes the sentence, or a changed hook list, sends nothing. 22896bc searched the 80-line tail for the sentence anywhere.
- Behavior: after a reload the notice cache is empty, so the command answers `no reviewed hook dialog in the owner notice; no key pressed` until the next stall scan shows the dialog again.
- Tests: fixtures cover a worker output that quotes the sentence and a changed hook list; both send no key.
- Not verified: `capture-pane` and `send-keys` are two operations, so a screen change between them is not excluded; live behavior on remote hosts before their next start.

## v0.47.0 - 2026-10-30

- Change (brief contract): require a non-empty MODEL section in the shared mod/MCP dispatch boundary. Supply current-system Mermaid with transitions/invariants, a system-model.json path, or `none — reason` for read-only/search work. The adapter never invents a MODEL exemption.
- Change (brief producer): require `--model` for `agent-tmux <cli> brief`. Update existing producers and fixtures. Direct CLI assign still accepts caller-owned prompt files; it has no section check.
- Tests: MODEL regressions exercise the shared core, mod tool, MCP formatter/dispatch and CLI producer. The shared-core/MCP negative cases fail on a31fd52.
- Not verified: live behavior on remote hosts before their next start.

## v0.46.24 - 2026-10-30

- Fix (action lifecycle): a cancelled caller could lose its subprocess scope before `.action` release. The ledger now tracks each acquired token through completion and retries a settled release from a fresh collector callback. An uncertain acquisition also queues cleanup of that exact token. A running action is never released by this retry. Lock-absence tests now inspect the symlink itself instead of following its dangling JSON target.
- Fix (recovery): `unlock <name> confirm` can finish a release when this live process recorded that exact action as settled. Unknown tokens, another process, and actions still in flight keep the existing no-online-stealing rule.
- Fix (collector): a notice deferral is logged once per worker episode and reason until that state changes. Finished workers stay counted in the band and show a held action or delivery deferral.
- Fix (owner after `/resume`): read the live engine session id on commands, tools and collector ticks. Transfer the previous session's worker record and episode ownership through the existing action-lock and claim ledger, and register a heartbeat for the new session. Busy workers retry the handoff; historical dispatch descriptors stay immutable.
- Fix (changed plugin hooks): the band and collector notice show hook names and plugin. Agent `keys` refuses all keys at `hook_trust_prompt` and never accepts `t`. Only the owner-typed `/workers trust <name>` command may answer it; plugin, SDK and bridge origins are refused. It checks the current dialog under the action lock before sending one key.
- Tests: the new lifecycle regressions fail against the exact v0.46.23 source; they cover a real child timeout with revoked caller capabilities, a live process before/after action completion, same-activation session change, deferral transitions, band rendering and command provenance.
- Not verified: live Claude Code `/resume`, interruption and hook-trust approval after plugin installation; Linux hosts. No tag, release, push or plugin install was performed for this change.

## v0.46.23 - 2026-10-28

- Fix (`mcp__tmux-agent__reload`): a call while a reload was queued queued a second timer, so `/reload-plugins` and `/reload-skills` ran twice (one remote session, 10-22: two calls 0.7 s apart). A call while one is queued now joins it and answers "already queued"; the flag clears before the commands run, so a later update gets its own reload. Found in a 7-day transcript scan of two hosts (10-28); sol and deepseek called it a fix, argon and advisor a leave, the owner chose fix.
- Test: "a second reload while one is queued joins it; once it ran, a new call queues again" (fails on v0.46.22: the second call answers "are queued"). Mod suite 235 pass, 0 fail. `run-all-smokes` 31/33 under host load ~20: `test-core-contract-smoke` hit its 90s run bound and `test-mcp-bundle-smoke` failed an ack assertion; both PASS alone (core contract 66s at load ~6; `collector` 34/34 and `launcher` 37/37 with the bound lifted). Core lib `.ts` and that smoke script are unchanged since v0.46.22.
- Same scan, no change here: the worker notice's mid-turn delivery (v0.45.0) works: 102 notices (remote) and 15 (local) rode a tool result, stamped at most 4 min late. The 17-117 min waits first read for worker notices were a FIFO-pairing error in the scan (argon).
- Not verified: a live double reload after install. Local install only; no tag or GitHub release for this version yet.

## v0.46.22 - 2026-10-24

- Fix (`assign`/`start` readiness): a CLI that was not up inside a fixed window (default 45s) was handed to the caller as launch-failed with the brief unsent. Under nine concurrent launches all three cursor workers hit it (live, 2026-10-24) and each needed a manual `peek` + `tell`. v0.44.5 had already written that "no fixed window tells those apart" but kept the window. Elapsed time no longer decides: `assign` keeps looking and sends the moment the CLI draws. It hands off only when its state (nothing drawn, or a startup screen) has not changed for `AGENT_TMUX_START_STALL` seconds (default 600, the kernel stall limit; a change of state starts the count again). `start`'s startup-screen wait uses the same limit. `AGENT_TMUX_START_READY_TIMEOUT` (45s) now only bounds the look for delivery proof after a paste. A CLI that exits is still named at once.
- Test: `test-assign-smoke` case `slow` (a CLI that boots 4s with the old window set to 2s must get its brief); it fails on v0.46.21 and passes now. The `nodraw`, `exit` and `verify` cases use `AGENT_TMUX_START_STALL`.
- Test harness: `run-all-smokes` clears `<CLI>_TMUX_(EXTRA_)LAUNCH_FLAGS` from each job's environment. A host that exports them doubled the profile flags a test asserts on: `test-assign-smoke` "cursor resumes by id" was red since v0.46.13 because `~/.zshenv` exports `CURSOR_TMUX_EXTRA_LAUNCH_FLAGS=--trust --yolo` and cursor.conf has carried the same flags since then. Full suite 33 PASS, wall 148s (158s with the one failure before).
- Not verified: a live cursor launch after install; a boot that changes state many times. Not changed: that `~/.zshenv` export is now redundant and doubles the flags on live cursor launches on that host.

## v0.46.21 - 2026-10-23

- Fix (dispatch gate, router skill): agent-scripts retired the `using-workflows` SKILL.md (its router moved to the `using-decision-tree` loops branch, agent-scripts 8f535ae). The workflow-gate BLOCKED message (`hooks/tmux-dispatch-gate.sh`) now points at `~/.agents/skills/using-decision-tree/references/loops.md`, and `using-tmux-agent-tools` SELECT and after-result lines name the loops branch. `test-dispatch-gate-hook-smoke` PASS.
- Not verified: a live BLOCKED message read by an agent after the change. Local install only; no tag or GitHub release for this version yet.

## v0.46.20 - 2026-10-23

- Fix (`status` runtime blocker, W43-24/W44-11): a codex worker stopped on a usage limit read "running" when codex drew finished `• Called` cells below its `■` banner: the classifier read only the last 10 lines, and any later bullet cleared the hit. It now scans from the last sent prompt (a column-0 glyph line; an indented `>`/`→` is tool output), and a `■` banner holds while the CLI sits at its drawn composer, until a newer prompt. With no composer drawn, later cells end it as before. The real W43-24 pane is a fixture; smoke on v0.46.19: 122 passed, 4 failed; after: 126 passed. Live (old classifier, other pane shape): the collector reported a stuck sol worker "stalled for 2 min — quota_exhausted".
- Not verified: a claude/agy `■`-style banner on a live pane; non-`■` hits are now read from the whole pane when no column-0 prompt sits above them (the old 10-line tail dropped an old hit; no live pane has this shape); `test-dispatch-gate-hook-smoke` failed once under the parallel `run-all-smokes` and passed twice alone; a codex footer or open slash menu below a stuck composer (L1: both err toward missing the banner). Pre-existing failures as in v0.46.19.

## v0.46.19 - 2026-10-23

- Fix (core `tellWorker`): v0.46.18 refused every give-back tell on cursor (live): the given-back message was multi-line text and C-u cleared only the wrapped line before the cursor, so the composer stayed a draft and the tell sent nothing (no message lost). One C-c empties a non-empty cursor composer; it then shows "Press Ctrl+C again to exit" for under 2 s. The clear key is now C-c when the interrupt key was C-c (cursor), else C-u, and it is never pressed while "again to exit" shows. Live on cursor with this core: receipt "interrupted its running turn first (C-c); it had not answered, so the message it gave back (episode 3) is sent again ahead of this one"; the next episode answered the base message with its correction; the interrupted episode closed as superseded.
- Not verified: Linux; C-u clearing on Escape-family CLIs (codex, claude, agy); clearing on any non-cursor CLI whose interrupt key is C-c. Pre-existing on v0.46.16–18 (full `run-all-smokes`): `test-assign-smoke` "cursor resumes by id" fails; `test-core-contract-smoke` hits its 75 s file bound under parallel load (passes alone); `test-sentinel-smoke` deadline is load-sensitive.

## v0.46.18 - 2026-10-23

- Fix (core `tellWorker`): a message the interrupt gave back is sent again, not cleared away. Cursor drops a message interrupted before any output from its history and puts it back in the composer; v0.46.17 then pressed C-u and the message was gone, so a tell written as a correction to it ("replaces section 1 and 3, the rest stays") had no base. The message is now read from disk first — the latest episode with a `sent` marker: its `tell.md`, or the assign's `brief.md` for episode 1 — then the composer is cleared and the new episode's `tell.md` carries it ahead of the new text (goal stays the new text's first line). Unreadable or empty: nothing cleared, nothing sent, the composer keeps it.
- Not verified: Linux; the give-back re-send on a live cursor worker (contract tests, and the v0.46.17 live capture of the given-back draft). Assumed: the given-back draft is that latest sent message (its `+N lines` placeholder is not compared). Pre-existing on v0.46.16/17 (full `run-all-smokes`): `test-assign-smoke` "cursor resumes by id" fails; `test-core-contract-smoke` hits its 75 s file bound under parallel load (passes alone); `test-sentinel-smoke` deadline is load-sensitive.

## v0.46.17 - 2026-10-23

- Feature (core `tellWorker`; mod tool, panel, TUI and workers CLI share it): a tell to a worker mid-turn stops that turn before it sends (owner ruling 2026-10-23). Live 2026-10-23: cursor queued a round-2 tell behind its running turn (`Add a follow-up`); the message started 9 minutes late, and three rewrites of the old turn's result went out as unattributed notices. Busy = the CLI's own interrupt hint on screen, or `composer-state` `busy`. One key (from the hint, else composer-state), then up to 10 s for a not-busy answer; a failed probe is not a stop, and an answer after the deadline sends nothing. A message the interrupt gave back to the composer (cursor, C-c before any output) gets one C-u. Still busy, unreadable, or a draft that stays: nothing sent, no episode. No busy evidence: unchanged. Known limit: a bare shell `agent-tmux send` does not take `.action` and can land between the key and the send.
- Wrapper: `composer-state` prints the interrupt key (`Escape` | `C-c`) on line 2 when busy, and classifies a profile (sol, fable, …) by its `bin`.
- Fixtures: `cursor-agent-busy-hint.txt`, `cursor-agent-interrupted-draft.txt` (real cursor-agent v2026.10.22 captures).
- Not verified: Linux; codex, claude, agy interrupts live (fixtures and contract tests only; cursor C-c and C-u verified live on a real worker); a full tell through the released mod on a mid-turn worker (checked after release). Pre-existing on v0.46.16 (full `run-all-smokes` on both trees, 2026-10-23): `test-assign-smoke` "cursor resumes by id" fails; `test-core-contract-smoke` hits its 75 s file bound under parallel load (passes alone); `test-sentinel-smoke` deadline is load-sensitive.

## v0.46.16 - 2026-10-22

- Feature (tmux-agent mod, dispatch gate): settings.json PreToolUse hooks never fire for a mod's tools (agent-scripts deny-replay: `Agent` 352 rows, `mcp__tmux-agent__*` 0), so the review-dispatch gate never saw a tmux dispatch. The mod now runs it itself: with `TMUX_AGENT_DISPATCH_GATE` set to a gate script, the model's `assign`, `tell` and `runtime: tmux/<profile>` Agent spawn (sent as `mcp__tmux-agent__assign` with `{profile,name,dir,brief}`) first run `bash <gate>` through `$.process.run` with a PreToolUse-shaped stdin (`hook_event_name`, `tool_name`, `tool_input`, `session_id`, `cwd`). Exit 2 denies with the gate's stderr; exit 0 allows and the stderr rides on the tool result as `context` (a runtime spawn has no such channel: logged); a missing file, any other exit, a spawn error or a timeout denies. Unset: no gate. The panel's `/workers tell` (a person) is not gated. Design: agent-scripts `.workflow/202610221502-w44-must-land/design.md` §A, v3 F3. Known limit (design v3.1 F3 amend): the gate's Agent branch reads the transcript and its tmux branch worker.json, so a BLOCK in one history does not stop a reviewer in the other. Tests: 8 cases in `dispatch gate (TMUX_AGENT_DISPATCH_GATE)`; 7 fail without the change (the env-unset case passes either way).
- Permission surface: `env reads` adds `TMUX_AGENT_DISPATCH_GATE`. The pin also takes two notes the current `claude plugin validate` prints for every mod (ICON_MISSING, hooks-module rules); not from this change.
- Not verified: Linux; a live session with the real `review-dispatch-gate.sh` (fake gate in the mod suite only); the Agent-spawn exit-0 note reaching the model (logged only).

## v0.46.15 - 2026-10-21

- Not verified: Linux; the superseded close seen live on a real gone pane (plugin tests only).
- Fix (mod): an episode with no result is closed as `acks/superseded`, with no notice, once a later episode of the same worker exists (open or delivered). Before, a gone pane re-reported every such episode as `exited` (six at once, 2026-10-21). A result it writes later still arrives as unattributed. The `pane gone` log names its episode.

## v0.46.14 - 2026-10-20

- Wrapper: a later round's result instruction (`--episode` 2 or more) adds "Write it only to that path: the result path of an earlier round is closed." on the schema line (the marker line stays `<marker> <path>`). Cause: argon wrote every round to the first round's root `result.json` too (that file reached `episode=5`). SKILL.md: a missing result is re-prompted with that round's `resultPath` from `episodes/<n>/dispatch.json`; `result --path <name>` is the first round's path only. Consensus advisor + sol (`agent-scripts/.workflow/202610201030-episode-result-paths/consensus.md`); moving round 1 to `episodes/1/` is a backlog item there. Test: `test-result-path-once-smoke` asserts the line on episode 2 and not on episode 1 (fails without the change). Known, not from this change: `test-assign-smoke` "cursor resumes by id" fails at cd95cec too (`--trust --yolo` twice).
- Fix (tmux-agent mod, collector; duplicate notice): a result copied to another episode's path is not a second notice. On 2026-10-20 an argon worker wrote episode 2's result to `episodes/2/result.json` and, 2 s later, the same bytes to the root `result.json` (episode 1's path). `observe` sent the root copy as `unattributed` at once, and `collect` sent the real one after the settle hold: the same text twice. Now `observe` skips a snapshot whose `episode` names another episode when that episode's own path holds the same bytes; that file is (or was) delivered by its collector. A copy that differs, or a named episode with nothing on its own path, is still a notice; an unreadable own path (logged) is no notice that tick (F7/F8). Test: both paths with one text give one notice, before and after the episode closes (fails without the change). Core contract 346 pass, plugin tests 224 pass, mod typecheck and version sync pass.
- Smokes: `run-all-smokes` stops with one line when `mcp-adapter/node_modules` is missing (exit 2), and runs three load-sensitive smokes (dispatch-delivery, assign-dialog, session-meta) alone after the parallel pool (remote-44 B10; suite wall 96 s → about 150 s locally).
- Smokes: a failing smoke's output is kept in `$XDG_STATE_HOME/tmux-agent-tools/smoke-failures/<time>/` and the path is printed; the scratch dir is still removed.
- Skill `using-tmux-agent-tools` §COLLECTOR: a chain of steps that need no commander judgment runs as one runbook with per-step evidence, not a `tell` per step; the worker stops at a hard-stop gate or the first failure.
- Not verified: Linux; remote-44 rerun of the full suite. Known failing: `test-assign-smoke` "cursor resumes by id" (`--trust --yolo` twice), failing at cd95cec before this release's changes.

## v0.46.13 - 2026-10-16

- Not verified: Linux; a reload with the panel unfolded seen live (contract tests only).
- Band: every session opens the panel at its start, folded to the title bar until `[ ▸ open ]` is pressed. The fold choice is kept across sessions (`tmux-agent.fold`, absent = folded). `/workers` hiding the panel is kept for that session only.
- Store: `tmux-agent.panel` (the sessions with the panel open) is replaced by `tmux-agent.panel-hidden` (the sessions that hid it, the newest 20). No migration: an old key is ignored.

## v0.46.12 - 2026-10-16

- Not verified: Linux; the band and the TUI seen rendered live in a terminal (contract tests only); the band's yellow on the desktop surface.
- Band: the title bar no longer carries the `/workers stop <name> · /workers tell <name> <text>` hint; the bar is padded blank up to `[ hide ]`. The slash commands still show on the compact line when the band is too short for a row.
- Band: the `⚠` collector-down line is yellow, not dim: a stall is a warning.
- TUI: the title names its version (` workers v0.46.12 · …`), read from `AGENT_TMUX_VERSION` beside `lib/` (the value version-sync ties to the band's `MOD_VERSION`). When the title is short of room, the hint words go first, then the session id, then the counts; the name and version always stay (before: the name went first; at 80 columns with a session the hints now show as `[ n ] [ + ] [ r ] …`).
- Band: `[ ▾ fold ]` folds the band to its title bar (`[ ▸ open ]` brings the rows back; icons only when narrow). Unlike `[ hide ]` the band stays, with its counts and the `⚠` line. `[ hide ]` is no longer dim. The title keeps `workers vX` at any width: the session id gives way first, then the counts (before: the name and version went first).

## v0.46.11 - 2026-10-15

- Not verified: Linux; a terminal that answers mouse reports in X10 (detected, mouse turned off); colour preview not yet seen rendered (contract test and `capture --color` output only); `test-core-contract-smoke` times out at its 90 s cap under the 4-job suite (as in 0.46.10).

- TUI: the row list stays at the top; the selected row's hints and preview come after the last row, so rows no longer jump when the selection moves.
- TUI: the preview keeps the pane's colours. New `agent-tmux capture --color` (tmux `-e`); a secret split by a colour change is still redacted (that capture then comes without colour). Project panes are captured with `-e` too.
- Fix (tui): the wheel step no longer bounds the scroll (one notch back from the oldest line moves at once); mouse reporting is SGR only: an X10 report (a terminal that ignores SGR 1006) is detected, mouse reporting is turned off and the status line says why (`b`/`f` still scroll). Ctrl-C cuts a partial report. Limit: an X10 payload byte >= 0x80 (column or row > 95) can leak up to 2 chars as keys once before mouse is off.

- Fix (tui): the mouse wheel scrolls the preview and the detail (3 lines a notch). Without mouse reporting a terminal turns the wheel into ↑/↓, which only moved the selection. The TUI now turns on mouse reporting (1000 + SGR 1006) and turns it off on every exit path; clicks are ignored; select text with Shift-drag (Warp, iTerm2). `b`/`f` scroll too, as `PgUp`/`PgDn` do. A Mac laptop has no PgUp/PgDn key (fn+arrows), and some terminals keep those keys for their own window; Warp passes them (checked 2026-10-15). A project session has no episode, so `Enter` no longer opens an empty detail page; its hint says `b/f scroll`.

## v0.46.10 - 2026-10-15

- Not verified: Linux; two TUIs on one worker live (contract only); `tsc` (not installed); `test-core-contract-smoke` times out at its 90 s cap under the 4-job suite (also on 0.46.9; passes alone, 344 tests in 71 s).
- Fix (tui): the preview of a worker fills the TUI. A detached worker kept tmux's default-size 80x24, so the preview showed 24 lines and blank rows. A select (j/k) or a TUI resize now sizes the worker's window to the preview, owner and viewer alike; the tick only captures, so the window follows the last TUI action, as tmux's `window-size latest` follows the last client. A window with an attached client is left alone; `agent-tmux attach` unsets the manual window-size the fit leaves. Not verified: Linux; two TUIs on one worker live (contract only).
- Tests: deleted `test-relay-heldout` (545 lines; 56-112 s under load). Its auth, exit, framing, message and roster cases are in `relay.contract.node.ts`, its notify cases in `test-relay-smoke`; the three it alone held moved to the contract: a hanging whois fails closed at its deadline, a body that never arrives does not block health, exit code `true` is refused. tui-e2e: one resize round (80x24), no header-text check (`tui.contract` renders every size). `run-all-smokes` starts the slowest smokes first.

## v0.46.9 - 2026-10-11

- Not verified: Linux.
- Fix (tests): a `lint-no-path-tied-locals` failure in the `run-all-smokes` preflight prints the violating file:line lines; 0.46.8 hid them and exited 1 with no reason.

## v0.46.8 - 2026-10-11

- Not verified: Linux; the `tsc`-on-PATH branch of the permissions smoke end to end (the host has the mcp-adapter copy); attaching to a worker to look at the status bar (option values were read with `show`/`display`); copy-pipe bindings, escape-time, terminal-features and default-terminal on default-server workers (server-global, still only on a named socket).
- Fix (launch): `-f <conf>` is passed only when `TMUX_AGENT_TMUX_SOCKET` names a private server; a launch on the default server no longer loads the agent conf into the user's server. Worker look-and-feel moved to one list (`TMUX_SCOPED_OPTS`: mouse, mode-keys, status-keys, allow-passthrough, history-limit, status/border/message/mode styles) set per session after `new-session`, so the user's global values stay as they are. A bad `TMUX_AGENT_MOUSE` value fails before any session starts. Smoke: wrapper-limits k (on 0.46.7: 10 failures, e.g. `global mouse is tmux's default: got 'on' want 'off'`).
- Fix (self-test): starts its server through `tmux_spawn`, so its cwd is `/`. Smoke: wrapper-limits j2.
- Removed: `tmux-agent-fanout` legacy form (no `run` subcommand).
- Tests: the permissions smoke uses mcp-adapter's `tsc` first, `tsc` on PATH only when that is absent, and refuses tsc below 5.6.3. assign-dialog moving-counter cases get a 15 s confirm window (failed 1 in 4 under load). `run-all-smokes` also runs `test-relay-heldout` (raw HTTP/peer/notify cases, 30 checks, ~23 s) and the `lint-no-path-tied-locals` preflight; `test-mcp-bundle-smoke` runs `mcp-adapter/test/adapter-smoke.js` (source contracts the bundle lifecycle does not reach, ~21 s).
- Deleted: wiki Recipes/Troubleshooting (byte-identical to `skills/tmux-agent-tools/references/`; links now point there), the panel fixture nothing read, the bash-gate model eval and the skill evals.json (no runner), `docs/learn-from-thariq.md`, `docs/lessons-dispatch-2026-08.md`, `docs/workers-core-release-checklist.md`. Dead refs to `docs/design-issue-18x` removed. support-matrix marks its 2026-10-01 PASS cells as historical.
- Skill: probes and tests run on a private server (`-L`/`-S` or `TMUX_AGENT_TMUX_SOCKET`), never the shared one.

## v0.46.7 - 2026-10-11

- Not verified: Linux; a server spawned by `start-ssh` on a host where the default server is already running (the fix only matters when the launch spawns the server).
- Fix (launch): the tmux client of a worker launch runs from `/` (`tmux_spawn`), and `<directory>` is made absolute first. A launch that spawned the shared tmux server used to leave that server's cwd on the worker's directory; once the directory was deleted, interactive codex in every later pane on the server exited with `No such file or directory (os error 2)`. Seen 2026-10-11: the default server (started by a codex worker launch into a scratch worktree) broke every codex worker on the host. Smoke: wrapper-limits case j (fails without the fix: server cwd was the worker dir).

## v0.46.6 - 2026-10-11

- Not verified: the dropped cases below were judged duplicate or low value by review, not by a coverage tool.
- Correction (0.46.5 entry): it said the coverage given up was listed in the body of commit `test: cut the smoke suite to its integration boundaries`. That commit body does not hold the list. The list:
  - assign family: stuckclaude (claude family, `spinner=false`), reflow (>20 s, no result), slowcli (15 s with no draw), paste-split demo, pastecli two-Enter success, fold-short `--show 2`, trustcli case 1, start-readiness 18 s slow boot.
  - launch family: max-idle idle-reset and both-flags trips (the plain `max_idle` trip was restored in 0.46.5), color-env all-engine matrix, claude matrices in prompt-file and secret-uri, sentinel `hang`/`markerhang` deadlines and the local headless/resume/composite launches, dry-run model/effort/extra-flags checks.
  - commander/gates: fanout legacy form without `run`, dag self-dependency / duplicate-dependency / out-of-order execution, replay refuse-to-overwrite and text-mode diff, worktree `always-keep` policy, commander `--width 1` panel fixture and the second owner/reuse set, gate-receipt gate-off dry-run.
  - core/packaging: tui-e2e detail/refresh/paste/viewer/Ctrl-C cases (covered by `tui.contract.node.ts`), tui-entry `--bogus`, `claude plugin test` moved out of the smoke lane (it is its own release lane).
  - status: hook-trust start-with-initial-text refusal, the second degrade CLI.
- Contributing: shipping step 2 updates both plugins (`tmux-agent` and `tmux-agent-tools`).

## v0.46.5 - 2026-10-11

- Not verified: per-file smoke budgets under load on a host other than this Mac; real SSH for the remote sentinel path; Linux behavior of the relay fixture's `0.0.0.1` dead peer; other hosts (.44) not updated.
- Breaking: removed `agent-tmux pair|team` (collab), `checkpoint`/`restore`, the `tmux-agent-history` and `tmux-agent-notify` binaries, and `tmux-agent-replay fixture-validate`, with their docs and router lines. No executable caller in the three ecosystem repos (Sol review + advisor, 2026-10-11). `start-ssh --notify`, replay `diff`/`redact` and `--record` stay.
- Tests: the smoke suite went from 80 files / 13,480 lines / 5:32 wall to 33 files / 1:07.70 wall (`suite wall: 68s (33 tests, PARALLEL_JOBS=4)`, all PASS). One owner per behavior, data checks as no-wait fixtures, fakes answer at once, one real deadline case only where the deadline is the contract. Coverage given up on purpose is listed per file in the commit `test: cut the smoke suite to its integration boundaries`.
- Runner: every job gets its own `TMPDIR`, and the summary prints the suite wall time. Smokes name their temp dir under `TMPDIR` (macOS `mktemp -t` ignored it here, so work dirs landed outside the job tree).
- mod-permissions absorbs the mod typecheck and runs the TypeScript pinned in `mcp-adapter` (devDependency `typescript@5.9.3`), not npx into each job's HOME (37 s -> 3 s).
- Fix (audit-verify): a log of two or more lines printed zsh `local` re-declarations ahead of the JSON.
- Fix (send-wait): a matched nonce left its `agent-tmux-send-start.*` marker file in the user's temp dir.
- Contributing: smoke budget 180 s at `PARALLEL_JOBS=4`, one test owner per behavior, no test-wait env knobs, each required lane once; breaking removals happen in one change with code, tests and docs.

## v0.46.4 - 2026-10-11

- Not verified: `--trust` on cursor-agent versions other than 2026.10.01-e373342.
- Fix (cursor profile): `launch_flags=--trust --yolo`, as claude/agy (`--dangerously-skip-permissions`) and codex (`--yolo`) already launch (user policy: a worker dispatched to a dir trusts it). cursor-agent's Workspace Trust dialog (`▶ [a] Trust this workspace`) is not the selected-option shape `assign` answers, so every never-trusted dir failed `send` with `permission_prompt`; after a manual Enter the old box with `⏳ Trusting workspace...` stays above the composer. Live (2026-10-11, cursor-agent 2026.10.01): launched as `cursor-agent --trust --yolo`, a fresh dir showed no dialog and `echo YOLO-OK` ran without an approval prompt.

## v0.46.3 - 2026-10-11

- Not verified: the Contributing steps on a host other than this Mac.
- Docs (Contributing): "Shipping a change locally": every shipped change bumps the version (no tag), then plugin update, `npx skills update -g`, the agent-scripts `skills-lock.json` pin, and `mcp__tmux-agent__reload`.

## v0.46.2 - 2026-10-11

- Not verified: `/reload-skills` run through `$.command.run` before this deploy (checked live right after it).
- Change (tmux-agent mod, `reload` tool): runs `/reload-plugins`, then `/reload-skills`, when the turn ends; a skill updated with `npx skills update -g` took effect only after the person typed `/reload-skills`.

## v0.46.1 - 2026-10-11

- Not verified: the `await` tool on profiles other than codex; `plan-pipeline` and `feature-plan-consensus` driving it live (agent-scripts); hosts other than this Mac.
- Fix (tmux-agent mod, collector; "old messages"): a worker's terminal result is delivered only once the worker is quiet. A CLI often rewrites result.json in the same turn: on 2026-10-10 18:01:28Z a codex worker wrote it, the collector delivered it, and at 18:02:15Z the same turn rewrote it; after the session's `tell` opened episode 2, the rewrite went out as an `unattributed` notice under episode 2's `delivery_id`, which read as an old message re-sent. 17 of 19 duplicate-looking notices in the local transcripts (2026-10-02..10-10) were this case. Now `collect` holds a terminal result while `agent-tmux status --json` shows the pane live and changed within `SETTLE_IDLE_SECONDS` (20 s); a result unchanged for `SETTLE_CAP_MS` (10 min) is delivered anyway, and a status that cannot answer (error, no idle measurement) does not hold it (logged). Only the worker's latest open episode is held: after a `tell`, the pane moves for the next episode, so an earlier episode's result is delivered at once. A pass that has no time left for the check defers that result to the next pass; in a batch of many simultaneous terminal results only the first few are checked per 4 s pass, the rest follow on later passes. A closed episode's result rewritten after delivery is named as that episode ("episode N's result changed after it was delivered"). Each notice has its own id: `delivery_id` gains `/launch`, `/exited`, or `/unattributed-<hash>-<mtime>` for those notices, and the line says "only a re-report of this same notice repeats this id" (the old text, "a re-report of a notice already handled has the same id", told the model to ignore a real result). Tests: a busy worker's result waits for a quiet pane and the final text is delivered once; a result unchanged for 10 min is delivered while the pane moves; a closed episode's rewrite is named and carries its own id.
- Feature (tmux-agent mod, `await` tool): `mcp__tmux-agent__await {name, seq?, max_seconds?}` blocks up to `max_seconds` (default 60, cap 540) on one worker episode and returns the terminal result (`{status, episode, result, delivery_id}` plus the summary), or a pending progress line (`state`, `elapsed`, `idle_seconds`, last 5 pane lines). A tool result reaches the agent that called it, so a workflow agent can now `assign` a CLI worker and `await` it without Bash. This reverses the W42-16 premise ("a workflow conduit agent has to drive and wait on its worker itself" through Bash `agent-tmux`); the Bash pass for subagents stays. `await` is a pure read: it never acks, and the collector is unchanged, so the owner session still gets one notice for the same result (trade-off chosen over a second delivery destination, which needs recipient grouping and refusal handling). A result is terminal only when its episode matches and, for the latest episode, the pane is quiet (same settle rule as the collector); while it settles, `await` re-reads every 5 s inside `max_seconds` instead of returning pending at once (live 2026-10-11: a codex pane kept moving ~10 s after its result, and six awaits returned in 1–2 s each). Unknown worker or episode: denied with the known names. Tests: terminal result, pending with progress, unknown worker, a settling result waited for, an earlier episode not held by the next one. Live 2026-10-11: before the settle fix, two concurrent workflow awaits blocked ~80 s and ~5 min and returned (pending: settling) to the agent; after it, one workflow agent got a terminal result from a single await per round for `assign` (episode 1, ROUND1-DONE) and `tell` (`await {seq:2}`, ROUND2-DONE).
- Feature (`result wait-required --result-path <abs>/result.json`): wait on an episode's own result file (a `tell` writes `episodes/<seq>/result.json`) instead of the worker's default; a relative path or another basename exits 2. `test-result-contract-smoke` covers both.
- Fix (`assign --detach`): the harvest hint now includes the required `--fields status,summary` (it printed a command that exits 2), and with `--result-path` the hint and the final JSON `result_path` name the override path instead of the default one (which `wait-required` reads, and which the worker was never told).

- Fix (smokes, safety): a smoke never runs with the real HOME. On 2026-10-09 a mutation run removed the `start-ssh --on-exit-allow` refusal; the test's fake `ssh` ran the "remote" hook on this Mac with the real HOME, and the hook (destructive test data) deleted much of the home directory. Now `run-all-smokes` gives each job its own HOME (`<job>/home`; XDG_* and ZDOTDIR unset), every smoke sources `scripts/lib/smoke-home-guard.sh` on line 2, which exits 3 before any work when HOME is the real home (passwd entry) or empty, and the fake `ssh` in `test-sentinel-smoke` and `test-relay-smoke` runs the "remote" command with `$W/rhome` as HOME. Run one smoke with `scripts/run-all-smokes <test>`; a direct run now exits 3. `test-home-guard-smoke` checks the job HOME, the guard line in every smoke, and the exit 3 for a real or empty HOME (it fails with the guard disabled).
- Test (tmux-agent mod): one test runs the whole stall chain (agent-scripts W42-22): a worker's owner session stops heartbeating, a new collector adopts the same episode, a 30-minute quiet run is neither failed nor woken, a quota stop wakes the new owner once, and the late result is delivered once with `adopted from session <old>`. It fails when a quiet run counts as a stall and when the adoption line is dropped.
- Fix (assign): `assign[4/5] WARNING: result-path delivery UNCONFIRMED` fired on every dispatch with `--result-path` (every tmux-agent mod assign), because only the default path writes the sentinel. The warning named the default path, not the dispatch's, and its "re-prompt" advice was followed with a `tell`, which opens a new episode: one result was delivered 3 times (agent-scripts W42-9). Now an override is judged by this send's own delivery proof, the warning names the override path, and it says to re-send in a plain `agent-tmux <cli> send` (a `tell` opens a new episode). Side effect: for a family whose delivery cannot be checked, an override send now prints the existing "instruction delivery UNCONFIRMED" line (before, it was silently counted as delivered). `test-assign-dialog-smoke` covers both cases.

## v0.46.0 - 2026-10-09

- Not verified: the tailnet relay and `start-ssh --notify` ran against one remote host (a Mac mini) only; `start-ssh --sentinel` / `--on-exit-allow` on a Linux login shell only through the smoke ssh shim; the gating-hook `.catch` on matcher registrations (UNCONFIRMED above).

- Feature (relay, tailnet): `tmux-agent-relay` — one HTTP relay per host on this host's tailnet IP, port 7717 (`serve`, `ensure`, `send`, `roster`). Auth on the socket peer with `tailscale whois`: an untagged device of the same Tailscale user, else 403 (a whois failure too; a malformed answer is no identity). The bind must be one of `tailscale ip`; a wildcard or another address is refused. `POST /v1/message` delivers `[relay <device>/<from>] <text>` to a running local worker through `agent-tmux <cli> send` (argv; control characters stripped; text ≤ 8 KiB); an id is keyed by sending device and target launch, reserved before the send (two equal requests: one send, one 409), and a reservation cut by a relay stop answers 409 "outcome unknown" instead of a second send. A refusal before the send (worker not running) frees the id; once `send` started, a failure answers 502 with its rc only (stderr can echo the text) and spends the id (the paste may have landed). A torn line in the id file is skipped. `GET /v1/roster` lists this host's workers; `roster` asks every online untagged device of the same user, each bounded to 5 s (a host runs its worker status calls 16 at a time, 3 s each), and lists an unreachable host with `error_kind` (timeout, connect, auth, http, malformed). Headers 5 s, request 10 s, body ≤ 16 KiB counted after transfer decoding, UTF-8 decoded strictly; at most 8 whois lookups in flight (503), one per IP shared, 60 s cache of ≤ 256. `endpoint.json` is claimed atomically with an owner token; a stale claim is replaced once, and a relay that finds another owner after listen stops. `ensure` never kills a relay whose process is alive: it asks again, then exits 1 naming it. Every decision is a line in `relay/relay.log.jsonl` (no text), written before the reply.
- Feature (`start-ssh --notify`): with `--sentinel`, the remote host pushes the CLI exit code to this host's relay after the sentinel is written and before the hook (one `curl --noproxy '*'`, 10 s). The launch binding is set only after the CLI exits, never in its env. The relay binds the push to the device `ssh -G` resolves to (`notify_node`, `notify_addr`, `remote_target` in launch-meta, read back before launch) and to the current `launch_id`; the first push wins; a claim that a new launch replaced is undone. Refused before launch: no live relay, a proxied route, no `curl` on the remote host, a name outside the relay charset (exit 2), a target that is not one untagged device of this user (exit 4), launch-meta that cannot be written (exit 4). A relaunch removes the old `remote.exit` / `remote-exit.json` after the new `launch_id` is on disk. A failed push prints `[agent-tmux] relay notify failed (curl rc N)`; code, sentinel and hook are kept. The remote CLI gets `TMUX_AGENT_RELAY_URL` / `TMUX_AGENT_RELAY_FROM`.
- Feature (`status --json`): additive `exit_source: "relay"` when a relay record is valid for the current launch: `exit_detected` true, `running` false, `exit_code` from the record. Absent otherwise (contracts.md).
- Tests: `relay.contract.node.ts` (34 cases: auth matrix, header spoof, whois TTL / in-flight cap / sharing, bind, names and symlinks, exit binding, claim race and rollback, repair, message keying, reservation race and restart, spent and freed ids, torn id file, parallel roster, 405, strict UTF-8, chunked cap) and `test-relay-smoke` (ensure / send / roster against a real tmux worker; `start-ssh --notify` end to end with a fake ssh and the real curl: refusals, push through a remote proxy setting, the relay exit record, stale records, relaunch, failed push; `ensure` beside a silent live relay). Each guard was mutation-checked: removing it fails a case.
- Fix (`test-relay-smoke`): a busy port 7717 fails the smoke instead of skipping it (a skip passed silently while a leaked relay held the port).
- Fix (smoke lib, every zsh smoke): when `errexit` fired on a failing function call, zsh 5.9.2 exited without the script's EXIT trap and without the `zshexit` hook that runs `smoke_cleanup`, so a smoke that aborted that way (run directly, outside `run-all-smokes`) leaked its private tmux server and anything in it (a relay on 7717, `sleep` workers). `smoke-tmux.sh` now sets a ZERR handler in the main shell that leaves through a real `exit` with the same code; errexit-exempt failures (`||`, `if`, `!`, a subshell's own errexit) are unchanged. `test-smoke-lib-smoke` covers the abort, a nested return code, a pipefail-failed pipeline, the exempt forms and a subshell; without the handler 3 of its 5 cases fail (5 assertions).

- Feature (`start-ssh`, remote sentinel): `--sentinel <remote-abs-path>` and `--on-exit <cmd>` now work on `start-ssh`. The remote `sh` writes the CLI exit code there (atomic `.tmp` + `mv`) and runs the hook there; read it with `ssh <target> cat <path>`. Before anything is written or launched, a `BatchMode` ssh probe with a 15 s deadline (zsh supervisor: TERM, grace, KILL, wait) refuses an existing path (exit 1) and any unclear answer: timeout, auth failure, non-zero rc, a missing, duplicate or conflicting marker (exit 4). `--on-start` is refused (exit 2): it would run on this host. A relative `--sentinel` exits 2. This is a remote exit-code file only; nothing maps it to a mod episode or `result.json`.
- Change (`start-ssh`): the remote command reaches the login shell as ONE base64 frame, `sh -c 'p=$(printf %s <b64> | base64 -d) || { …; exit 125; }; eval "$p"'`: no backslash, no inner quote, so sh, bash, zsh and dash pass the same bytes (fish by grammar only). Values inside use a POSIX `sh_quote` (zsh `%q` emits `$'\n'`, which dash rejects). A remote without a working `base64 -d` exits 125 and runs nothing. Remote prerequisites: `sh`, `printf`, `mv`, `base64 -d`.
- Fix (`start-ssh`): tmux rejects a command whose packed argv is over 16364 bytes (`command too long`, tmux 3.7c), and it used to do that after the launch metadata was written. The full `new-session` argv is now sized first: an oversized command exits 2 before the probe and before any metadata. The pane header quotes the target and the remote directory (a `'` in either broke the whole pane command).
- Fix (sentinel, all callers): the `--on-exit` hook runs only when the sentinel write AND the `mv` succeed. A failed write prints `[agent-tmux] sentinel write failed: <path>` in the pane, removes the `.tmp`, skips the hook, and keeps the CLI exit code. A non-zero CLI code still runs the hook.
- Docs: `stop` never removed the sentinel; the `stop` help and `--sentinel-keep` text said it did. README: remote sentinel section (prerequisites, how to read the result, the probe is not a lock).
- Tests: `test-sentinel-smoke` runs isolated (private state, audit log, ZDOTDIR, ssh shim first in PATH) and covers the frame round trip under each login shell, the local callers (interactive, `--headless`, resume) with publication failure, 13 start-ssh refusals (no launch-meta, no `-tt` call, no leftover shim process), and 7 launches (sentinel bytes, hook once with the right code, name and cwd, after the sentinel was readable). Hook cases wait for the hook to finish, not for the sentinel.

- Fix (TUI, height "sometimes not filled"): every frame is the full pane height with the footer on the last line. The selected row's preview keeps its rule, body and tail line in every state: pending (`capturing the pane…`), empty pane, failed capture, short output, detail loading. A short or missing capture used to draw 4–11 rows of a 40-row pane.
- Fix (TUI): a selection change or a resize captures the pane at once; it used to wait for the next 2 s tick (1.5–1.7 s of an empty preview each time). A capture asked for while one runs runs after it, for the row selected then; a resize keeps the same row's last capture on screen until the new size lands, and a capture sized before the resize is still dropped. Another row's content is never drawn.
- Fix (core, TUI, mod): `mirrorOf` / `mirrorProject` return `{ lines, error? }`; a failed capture shows `capture failed: <reason>` in the TUI and in the mod's band instead of an empty pane.
- Fix (mod `[ ⧉ ]`, launcher): the TUI split uses `-f`, so beside the top half of a vertical split the TUI gets the full window height (was half). README: when the window is smaller than the terminal, another client on the session is the cause (`window-size latest`).

- Feature (`start-ssh`): `--on-exit-allow <regex>`, as on `start` / `resume`. A `--on-exit` hook that does not match exits 3 before the probe, with no launch metadata and no launch; a missing value exits 2. `test-sentinel-smoke`: a mismatch is refused with no probe; the main positive launch now passes a matching regex and its hook runs. Without the check, 5 assertions fail.
- Fix (mod, gating hooks): a hook that throws or overruns its budget is absent, and the engine runs `next(e)` for it. For `agent.spawn` that ran a `runtime: tmux/<profile>` brief as an in-process subagent, on top of the worker it may already have started. All 10 gating hooks now take a `.catch` that logs `<hook> hook failed (<kind>: <message>)`. `agent.spawn` fails closed for a runtime brief (`runtime tmux/<p> dispatch failed (…); a worker may already be running — check /workers`), and replays the waiter spawn when it had already run. The mod's own tools answer `<tool> failed (…); it may have partly run`. The `tool.call` notice wrapper and the Bash gate stay open on failure (a broken gate must not block every Bash call), now with a log line. `permissions.txt`: 10 rows `gating hook without .catch` → `with .catch`. Tests: a runtime spawn whose hook throws starts no local agent (fails without the change); a failure after the waiter started returns that waiter, spawned once. UNCONFIRMED: under `claude plugin test` 2.1.295, a `.catch` on a matcher registration (`tool.call{tool=…}`) was not consulted: a matched hook that throws is reported `skipped`, even with a handler that returns a constant. A handler's answer after a settled `next` did not replace that result either. The unmatched `agent.spawn` and `tool.call` handlers ran.
- Fix (mod, Bash gate; W42-16): a subagent's `agent-tmux … send/status/…` from Bash passes. A tool result reaches the main loop only, so a workflow conduit agent (agent-scripts `consensus-gate`, `plan-pipeline` with `cli`) has to drive and wait on its worker itself; live 2026-10-09 a plain subagent and a workflow agent were both denied. The main loop stays gated.
- Change (mod): the `tmux-waiter` runs on `sonnet`, not `haiku` (agent-scripts model-dispatch retired haiku 2026-08-01).
- Release (W40-8, W40-11): `scripts/release-notes` refuses a section with no `Not verified:` line, a missing tag, and a tag that is not on the `chore(release): X.Y.Z` commit (v0.45.0 sat on the next commit). `test-release-notes-smoke` covers the four cases.

## v0.45.0 - 2026-10-03

- Fix (session id capture): with a profile `session_id_pattern`, the capture loop behind `start` declared its `local`s inside the loop; zsh prints a set name it re-declares, so every pass after the first wrote the pane text to `start`'s stdout. `test-session-meta-smoke` now asserts the loop prints nothing.
- Fix (mod, worker notices, review): a notice is parked before any await (a turn that ended while the submit read the clock left it parked for good and held the poll pass), and only the model's own tool call carries it (a plugin's `$.tool.call` took it as context the model never reads, and acked it).
- Tests: smoke suite pruned. `test-dashboard-smoke` became `test-dashboard-entry-smoke` (the shell entry and `--watch --count`; snapshot.contract asserts the content); merged approval-chrome → hook-trust-status, claude-env-inherit → color-env, usage → lifecycle, supervision-stress → marker-nonce, l6-batch → sentinel / secret-uri / worktree-lifecycle. Coverage given up on purpose: the packaging guards on retired agent files and SKILL prose, the `status --usage` aggregate (a skeleton no code feeds) and `usage_init.schema_version`, the `result validate --json` entry on a malformed file (the shared parser stays covered by result-schema), and supervision-stress's stopped-worker `.running=false` check. session-meta tests the real `session_meta_validate` and `spawn_session_id_capture` instead of copies written inside the test. 22 smokes that ran every case for codex and claude run the second CLI only where the assertion depends on it (profile flags, delivery, env). Dead code and dead traps removed; dispatch-gate-hook no longer writes the real `~/.local/state/agent-hooks`; tui-e2e keeps its work dir under the job dir; mod-permissions shows the validate output when it prints no surface (pipefail ended the script silently).
- Removed: `tmux-agent-cron`. It only kept a catalog (`schedules.jsonl`) and never ran anything: `history` read a `runs.jsonl` that no code wrote, and the cheatsheet's "run scheduled jobs" was not true. `test-cron-smoke` goes with it. `install-bin` now removes its links to wrappers that a release removed.
- Removed: `start --ci` / `resume --ci`. The flag only wrote `<name>/ci-mode`, which nothing read, and `CLAUDE_TMUX_CI` / `CODEX_TMUX_CI` were never read. The "CI-mode exit codes" table (`docs/ci-mode-exit-codes.md`, contracts.md) described codes the wrapper does not emit that way (3 is a contract mismatch or an `--on-exit-allow` refusal, 4 a preflight or `--secret` failure, 5 never); contracts.md keeps the per-command exit codes that are real. `test-ci-mode-smoke` and the table-sync check go with it.
- Removed: the GitHub Actions workflows (`ci.yml`, `release.yml`). Agent-triggered runs spent the owner's Actions quota re-running a suite that had just passed locally. Checks run locally; a release is a local tag plus `gh release create` with `scripts/release-notes` (docs/wiki/Contributing.md § Release process).
- Docs: the release checklist installed the mod into Codex (`codex plugin add tmux-agent@…`); Codex gets `tmux-agent-tools@tmux-agent-tools` only. The mod is Claude Code only: a Codex that has it parses its `hooks/hooks.json` and warns `unknown field modules` — `codex plugin remove tmux-agent@tmux-agent-tools`.
- Fix (mod, worker notices): a worker that finished while the main loop's turn ran waited for that turn to end, because `$.prompt.submit` starts a turn of its own once the session is idle (live: 20 min late, which read as a duplicate). The notice now rides the next main-loop tool result as `context`; with no later tool call it is submitted when the turn ends, stamped `(ready HH:MM, delivered HH:MM: N min later)` when it waited a minute or more. Subagent turns never hold or carry it; a refused submit still acks nothing, so the next tick retries.

## v0.44.6 - 2026-10-03

- Fix (dashboard, detached workers): run the sessions inventory and detached `assign` through explicit zsh, including the mod's core copy, so these paths do not execute a shell shebang below a tainted parent.
- Fix (hashing, macOS): use binary `sha256sum` or `openssl dgst -sha256 -r` for worker, audit, monitor, and dispatch hashes. The Perl `shasum` launcher no longer runs in these production paths.
- Fix (commander, sessions, fanout, dialogue, teams, plugins): run repeated owned shell helpers with their interpreter, including the commander's two-second status line and plugin hook/MCP entry points.
- Fix (smoke teardown): keep smoke and contract sockets below their run directory, handle EXIT/INT/TERM/HUP, and sweep every job socket before runner cleanup. Standalone smokes also use private servers; the socket guard rejects directory escapes.

- Fix (core, mod, TUI, MCP; macOS kernel memory): the core ran `agent-tmux` as a `#!` exec on every tick (status, composer-state, result). On macOS, once any ancestor ran as a `#!` script (a tmux server that `agent-tmux` started, `cursor-agent`), each `#!` exec below it leaks ~1 KB of kernel memory (zone `data.kalloc.1024`) until reboot; orphaned TUI e2e runs polling `agent-tmux` grew it to ~8 GB on one host. `wrapperCall` and `composerState` now run it as `zsh <path>` (the PATH entry is resolved to its file; the panel still shows `agent-tmux`). Live `zprint`, 600 calls under a `#!`-launched node: +702K before, -31K after.

## v0.44.5 - 2026-10-02

- Fix (core root, TUI): the mod launches the wrapper with `TMUX_AGENT_DIR=<root>/.v3` (the wrapper's agent dir). When that launch starts the tmux server, the server keeps the value in its global environment, and every pane inherits it; the core read it as the root and looked in `<root>/.v3/.v3`. So a `tmux-agent-tui` (or `workers.cli rows`, the launcher) opened in tmux showed no worker, only project-session rows. `rootOf` now reads a value that ends in `/.v3` as its parent. A contract case fails on 0.44.4. Leftover `<root>/.v3/.v3/` dirs from earlier runs are not touched.
- Fix (Bash gate; Sol r11 ep2): a failed or missing sha256 tool left every `tool_use_id` on one `id-` marker, so a second review dispatch passed. A digest that is not 64 hex characters now denies (exit 2). Smoke case 20 fails on 0.44.4.
- Fix (Bash gate; Sol r11 ep3): three paths counted a review dispatch it could not trust as a pass. An unreadable log was read as 0 lines; an append failure on the no-`tool_use_id` path was ignored; and the id was hashed from a shell variable, so `call-a` and `call-a\n` (or an id with a NUL) shared one marker. Each now denies (exit 2): the count fails closed, both append paths check the write, and the digest reads the id's raw bytes from `jq -j`. Smoke cases 21–23 fail on 24aa101 and pass now.

## v0.44.4 - 2026-10-02

- Fix (mod panel, desktop; Sol r11 #3): 0.44.2/0.44.3 drew word labels on a glyph cell budget, so the desktop header ran past the band width. The labels follow the terminal budget again; on the desktop the bar has no accent background (only the title Text keeps it), so the native buttons no longer read as greyed out.
- Fix (Bash gate; Sol r11 #1, #2): the seen marker is the sha256 of the `tool_use_id`. The hex name passed NAME_MAX for a 127-byte id, and the failed `mkdir` was taken as "another copy recorded it", so a second review dispatch passed. Any failure to record now denies (exit 2), and so does a duplicate copy whose recording copy never wrote `done`. Smoke cases 18–19 fail 2 of 2 on the previous gate.

## v0.44.3 - 2026-10-02

- Fix (mod panel, desktop): 0.44.2 let the desktop words also take the cell budget, so a desktop band under 100 columns lost the `workers v…` title. Only the labels keep their words now; the budget still decides the title and the hint.

## v0.44.2 - 2026-10-02

- Fix (mod panel, desktop): the header buttons always carry their words (`+ new`, `↻ refresh`, `⧉ tui`) on the desktop surface. A desktop draws native buttons, so the cell budget does not apply, and the bare glyphs read as greyed out on the accent bar. A narrow terminal still folds to glyphs.
- Fix (tests): `test-core-contract-smoke` runs under a private `TMPDIR`, removed on exit; runs had left ~60k temp repos in the user's `$TMPDIR`.

## v0.44.1 - 2026-10-02

- Fix (mod panel): the folded other-session line read `運行中 0：@883d8295 1` (lead count = running rows, per-holder counts = all rows). It now prints both: `運行中 0/共 1：@883d8295 1`.
- Fix (mod `assign` tool): the description said a 4-character `-` suffix (`review-k3x9`); the name gets `.` plus 5 base36 characters (`review.k3x9a`).

## v0.44.0 - 2026-10-02

- Breaking (packaging): the marketplace lists two plugins again, as before 0.42.0. `tmux-agent-tools` (source `./`) carries the skills, the standalone TUI, the wrappers, the Bash dispatch gate and, for Codex and Cursor, the MCP server; `tmux-agent` (source `./mods/tmux-agent`) carries the Claude Code function-hook mod only. The `tmux-agent` id is unchanged, so its tools, waiter type and delivery marks carry over on update. Codex and Cursor manifests are named `tmux-agent-tools` again. Claude Code with the global skill needs only `tmux-agent` (no duplicate skill). Migration in README.
- The mod imports a byte-identical copy of the core (`mods/tmux-agent/hooks/lib/`: `workers.ts`, `width.ts`, `eaw-table.ts`, `ledger.ts`), since a plugin cache holds only its source dir. `scripts/sync-mod-core` writes it; `test-version-sync-smoke` fails on drift. The mod typecheck covers that copy; the root `tsconfig.json` is gone (`tsconfig.node.json` stands alone).
- Fix (Bash gate, F6): one tool call counts once toward GATE 2. cursor-agent runs the gate once per loaded copy of the plugin (`--plugin-dir` plus the installed Claude plugin) with the same `tool_use_id`, so the first review-shaped dispatch was denied as `#2`/`#3`. The gate records a `tool_use_id` once (atomic `mkdir`). `test-dispatch-gate-hook-smoke` cases 14–16 fail 3 of 3 on the old gate.
- Fix (Bash gate, Sol r10): the seen-marker name is the hex of the `tool_use_id` bytes, so ids that differ only in other characters (`call/a`, `call?a`) or are `.`/`..` no longer share or escape a marker; a duplicate copy counts only after the recording copy wrote its line (it read a missing log before). New cases fail 3 of 3 on the previous gate. `sync-mod-core --check` also sees a hidden extra file. The 0.42 release checklist is marked historical; the skill points at `mods/tmux-agent/README.md`.
- Fix (Linux): `agent-tmux` reads a file's mtime with `zstat`, not `stat -f %m || stat -c %Y`. GNU `stat -f %m FILE` prints FILE's filesystem info before it fails, so the fallback emitted two values and the codex/agy session-id correlate died on `bad math expression` (session-meta smoke: 16 fail under GNU stat, 0 now). `zsh/stat` loads only `zstat`, so its `stat` builtin no longer shadows `stat(1)`.
- Fix (tests): `test-core-contract-smoke` runs on a private tmux server (`TMUX_TMPDIR` under `/tmp`, `TMUX` unset). A mid-edit run had left 8 `claude-cli-orphan-w.*` sessions on the user's server, which then blocked `test-wait-and-capture-smoke`.

## v0.43.0 - 2026-10-02

- Fix (Sol r9 F1–F6): the probe never takes an unreadable jsonl as empty (named blocker, file untouched); a failed store/file load binds nothing and stays retryable; lost observations stay counted until a fresh `on`; `show` names a missing session id or state root, and prints the whole epoch's counts before the last 20 lines; a fresh `on` drops older epochs and one epoch is capped at 1 MiB (capacity blocker).
- Fix (`agent-tmux start`/`resume`): a name whose `<root>/<name>/pane-id` is bound to a live pane of another session for that name (another CLI, prefix or profile) is refused; before, the second start moved the first worker's files aside and rebound its pane-id. Ownership is the owning session's `TMUX_AGENT_NAME`: another name (`x-coll` vs `coll`, a pane id reused after a tmux server restart) does not block; no name at all (an older worker) cannot be told apart and is refused as such. `test-wrapper-limits-smoke` cases a2 (4 checks fail on the old wrapper), a3 (2 fail on a suffix match), a4 (3 fail when an unnamed owner is let through); 61 pass.
- Fix (`agent-tmux self-test`): a failing self-test no longer leaks its tmux sessions. Under `set -e`, a `return 1` in a zsh try block skips `always`, so the cleanup of `result-path-prompt`, `watch-count` and `team-quorum` never ran on failure (18 `st-rp` sessions found on one host). Each body now runs in a subshell with its own `set -e` (errexit off around it only, so a failing setup step still fails the test: an injected `new-session` failure printed `watch-count: ok` under a `( … ) || rc=$?` form) and its status is returned after `always`; `result-path-prompt` uses a per-run name and kills every session it made, even when a start's output could not be parsed. Injected failures: 0 sessions left (2–4 before).
- Fix (codex plugin): `.codex-plugin/plugin.json` names its own hooks file (`.codex-plugin/hooks.json`, no hooks), so codex 0.160 no longer parses Claude's `hooks/hooks.json` and warns `unknown field \`modules\``; the codex `defaultPrompt` fits codex's 128-character limit (it was ignored). New `test-codex-manifest-smoke` (fails 2 of 3 on the old manifest).
- Fix (Sol r9 ep3 E3-A/E3-B): an epoch this activation did not start (bound after a hot reload or in a new process, on or off) cannot prove an absence; `show` says so until a fresh `on` (`off` keeps it), since a loss the earlier activation could not save leaves no trace.
- Fix (Sol r9 ep2 N1–N3, ep1 F2/F6): the lost-observation count survives a hot reload (kept in the store); observations dropped while a load is failing are counted; the 1 MiB epoch cap counts UTF-8 bytes.
- Fix: a `tmux ls` / `process.run` stdout cut at the 4 MiB output limit (`isStdoutTruncated`) is not an answer; the band shows unknown instead of reading the cut listing as the whole fleet.
- Feat: `/workers probe on|off|show` records which surfaces reach this session's band, for the desktop and phone live runs: `loaded`, `attach`/`detach` (new observe-only `session.attach`/`session.detach` hooks) and the first `AbovePrompt` render per surface, also with the panel closed, as JSON lines in `<state root>/<session id>/surfaces.jsonl`. On/off and the epoch are per session id in `$.store`; one serialized write chain; a failed write is a named blocker in `show`, and the band draws the same. Off by default.
- Types regenerated by Claude Code 2.1.287 (`FsEntry`/`FsStat` gain `isLink`, `FsEntry` `mtimeMs`, `ProcessRunResult` `is*Truncated`, `ui.open` answers `{isPlaced}`); test mocks follow. `AbovePrompt` is raised on terminal and desktop only, so the band needs no mobile branch; a desktop test covers `[ + ]` and the selected row in a narrow, short band. `docs/tmux-agent-mod.md`: 2.1.287 needs no env var. Desktop and mobile live runs: UNCONFIRMED (support-matrix).
- Fix: the collector pasted into a busy Claude Code 2.x (its spinner has no `esc to interrupt`; busy is now the `● Verb…` spinner line) and never sent Enter after a folded paste (Claude's `[Pasted text #1 +M lines]` counts newlines, cursor-agent and agy count lines). Real Claude captures replace the synthetic fixtures; live paste cells PASS.
- Feat: the collector now pastes into agy: `composer-state` reads agy's framed `>` composer (`esc to cancel` = busy) from real captures; live paste cells PASS.
- Fix: commander smoke waited for the paste to show, not for its Enter; on a slow runner it read the composer's 4-column prefix (704 chars, not 700).
- CI: manual dispatch only; the tail-send bound is 19 s, not 16 s.
- Feat: the Codex and Cursor plugins declare the `tmux-agent-mcp` server (`.codex-plugin/mcp.json`, `mcpServers` in `.cursor-plugin/plugin.json`); the skill stays in both. README: an `npx skills` install registers the server from the skill folder; use one way, not both.
- Fix (CI, red since 2026-07): `test-core-contract-smoke` puts this checkout's scripts first on `PATH`, so the core finds `agent-tmux` without an installed copy (77 tests failed on a runner); the C-lock test holds 3.5 s longer for a slow runner; the `result-path-prompt` self-test's fake CLI reads claude's file-ref send (since `0c08a5e`); the clipboard CI step gives claude and codex their own worker names (one agent dir per name, so the second start rebound the first's `pane-id` and its `stop` refused); `test-commander-smoke's host pane runs the core's fake composer, since the collector pastes only into a known CLI's empty composer (`64b48c1`).
- Fix (Sol r7 R7-1, R7-2): `clearIncomplete` first owns its aside container with an exclusive `mkdir` (`<v3>/.clearing.<name>.<rand>`), then moves the dir into it as `<container>/<name>`, and removes only its own container. Two clears that draw the same suffix can no longer nest a record into one aside that the other then removes; the second clear refuses (`already exists (another clear)`). The restore command in the kept-dir text quotes its paths, so it runs under a root with spaces or quotes, and removes the then-empty container. Fixtures: `Sol R7-1`, `Sol R7-2` in `workers.contract.node.ts`.
- Fix (Sol r6 R6-1, R6-2): `clearIncomplete` no longer puts a late-published dir back by itself. A per-entry put-back could race a delayed writer that re-creates the name and overwrite that writer's `worker.json`. It now keeps the moved dir whole at `<v3>/.clearing.<name>.<rand>/<name>` (in a dot-dir the panel does not list), clears nothing, and reports the path and the `mv` that restores it. The partial put-back failure (R6-2) goes with it. A writer that publishes after a clear re-creates the dir with a whole `worker.json`: a complete worker, accepted. Fixtures: `R4-10 fence` and `Sol R6-1` in `workers.contract.node.ts`.

- Fix (Sol r5 R5-1..R5-4): `clearIncomplete` never nests a late-published dir into a new same-name reservation (superseded by the Sol r6 line above). `reservationOf` reads and validates the referenced `act/<n>.json` (pid, pidStart, host, non-empty token): a missing, unreadable or malformed record is `unknown` and logged. `clearIncomplete` logs stat/list errors. MCP: the `already_acked` release grace is bounded by the call's own deadline (`timeoutSec=0` answers at once; a following close may answer busy and be retried). Needs a bundle rebuild.
- Fix (Sol r4 R4-2, R4-6, R4-8, R4-9, R4-10, R4-11), core: `reserveDeliveries` no longer returns a notice it could not reserve: a busy action lock, an unreadable ack list or an unwritable marker defers it (reason logged, next pass retakes the lock, re-checks the episode and reserves before it submits), so a cancel can no longer land beside a done; an optional 5th argument collects the deferred notices as `Deferral` (`{ f, why: 'locked' | 'acks' | 'marker' }`, the reason as it was at deferral time, shown in `act/<n>.state`) (the MCP adapter must treat an empty result with a deferred notice as `pending`, not `already_acked`). `underLock` logs a release that failed after a body error and still rethrows the body error; `releaseLock` logs every not-ok it returns. `liveSessions` reads a negative exit (nodeHost's resolved timeout) as no answer, so a resumed row is `unknown`, not `exited`. `reservationOf` validates the marker (token, session, activation, `at`) and that `act/<activation>.json` exists, else `unknown`. A worker dir without `worker.json` is an `unknown`/`initializing` panel row; `workers cancel <name>` and TUI `-` (`clearIncomplete`) clear it, refused while it is younger than `ORPHAN_MS` or holds anything else; it moves the dir aside (rename) before it removes it, so a `worker.json` published meanwhile is kept, never removed. The launch detacher logs its own stderr to `mod-assign.log` and writes its exit code to `launch.exit` when `setsid`, `nohup`, perl `setpgrp` or `exec` fails. Fixtures: `R4-*` tests in `workers.contract.node.ts`, `ledger.contract.node.ts`, `tui.contract.node.ts`.
- Fix (Sol r4 R4-1, R4-3, R4-5), collector paste and stop: `composer-state` for codex and claude now needs the CLI's footer / frame under the prompt glyph (a shell drawing `› ` reads `unknown`, not `empty`), and `pasteInto` requires the CLI to be running in the pane (`hostCli`) even when `--cli` is given: `--cli` only picks the parser, a mismatch defers with no paste and no Enter. `composerHolds` accepts a scrolled composer only as a suffix of the paste (not `includes`) and verifies `[Pasted text #N +M lines]` / `[Pasted Content N chars]` against this paste's line / char count; an unknown or mismatched placeholder is blocked. `agent-tmux stop` takes the per-name `launch.lock` from before the identity check through the kill and the envelope write, and kills the verified pane's session by `session_id`, not the reusable name; a replacement start waits and survives a stale stop. Fixtures: `codex-shell-glyph.synthetic.txt`, `R4-1`/`R4-5` tests in `collector.contract.node.ts`, case h in `test-wrapper-limits-smoke`.
- Fix (Sol r4 R4-4, R4-7), MCP adapter: a `wait_tmux_agent` queued behind an earlier delivery of the same episode now obeys its own deadline and the request abort signal (`settledBy`): at the bound it returns `pending`/`wait_again` (`timeoutSec=0` at once) and leaves the earlier delivery's marker and ack state alone; before it waited with no bound. A closing ack is checked first, so a wait in the gap between the ack and the earlier delivery's release answers `already_acked` (same `delivery_id`), not `pending`. On shutdown `retireSession` sets a stopping flag (no new `ensureAdapterLive`/timer beat), waits for any beat write already in flight, then backdates the beat, so a late beat can no longer re-mark a retired session live. Fixtures: `testWaitBoundBehindInFlight`, `test/retire-inflight.js`. Needs a bundle rebuild.
- TUI health line (plan C-health) and collector paste: a collecting collector's `reason` from `act/<n>.state` (a deferred delivery, a `registerLeft` note) now shows after `收件：collecting（…）` in yellow, cut to the width like every status line (`readActHealth` returns `reason` on `collecting`). `pasteInto` tells the collector's own earlier unsent paste (composer already holds the notice after a blocked post-paste check) from a foreign draft: it defers with `an earlier notice is still in the composer … press Enter or clear it` instead of `host composer is draft`; still no paste and no Enter.
- Fix (R3-6 follow-up, F4 root, E1): every `releaseLock` in `workers.ts` now goes through `underLock`, so a guard that cannot be removed is no longer dropped: `cancel`, `tell`, `stop` and the `assign` receipt append `release of <lock> is incomplete: its guard … remains`, the collector-side paths (delivery markers, waiter release, recovery) log it, and `ChannelRegistration.left` is kept in `gate.registerLeft` and published as `reason` in `act/<n>.state`; none is stolen. `assignWorker` starts the launch in a process group of its own itself (`setsid`, else perl `setpgrp`; neither on PATH fails the launch with the reason; same `launch.exit` and log receipts), so a killed host group no longer cuts off the brief on the mod path either; the MCP adapter's shape-matching `detachedLaunch` is deleted. `gate.deferred` is cleared when the delivery it was set for is gone (acked, cancelled, worker gone). Needs a bundle rebuild.
- Fix (R8 live F1 F2 F3 F4 F7), MCP adapter: a host that dies no longer leaves an orphan server holding the claim (stdin end/close or a stdout error settles unsent acks, retires the session beat and exits 0, no `EPIPE` crash); one `wait_tmux_agent` call is capped at 40 s and returns `pending`/`wait_again` (cursor drops a tool call at ~62 s); a wait right after `spawn` answers `pending`/`starting` until the launch receipt (`launch.exit`) says it finished, and `failed`/`launch_failed` when it failed, instead of `dead_session`; the `undefined` line in MCP briefs is gone (the wrapper already injects the schema line); the `assign` launch runs in its own session so a host that exits after `spawn` cannot cut off the brief. Needs a bundle rebuild.
- Fix (Sol r3 R3-3, R3-5, R3-6): `--handover-channel` switches the channel with one `mv -f` over a temp record (`switchChannel`), so a failed publish leaves the old channel and its authority in place (before: `rm` then `ln` could leave no channel and release `channel.lock`; the message now says the old channel is unchanged). The TUI key parser skips the tail of a paste or CSI dropped at the idle bound up to ESC[201~ / the final byte instead of reading it as action keys (Ctrl-C still quits). `releaseLock` returns `{ok}` / `{ok:false, error, left?}` instead of `true` when its guard `<lock>.unlock` cannot be removed; the launcher, migrate, handover and `registerOnChannel` callers report it (`left`), never auto-steal.
- Fix (Sol E1, plan D-paste, §1c S5): the node collector no longer pastes blind. New `agent-tmux <cli> composer-state <name>|--pane %N` (empty | draft | busy | permission | shell | unknown; codex, cursor, claude patterns from real captures, agy always unknown). The collector pastes only into `empty`, re-reads the composer before Enter and requires it to equal the paste, and never sends Enter to a shell, a dialog or an unknown screen. Anything else is a `deferred` submit result (not a refusal: no pause count, no ack, retried next pass) with the reason kept in `gate.deferred`. Before, a draft was concatenated with the notice and submitted, a busy host was pasted into, and Enter approved a pending codex command. New collector option `--cli`.
- R8.5 closure (plan §11): a resumed worker whose pane died before its first `tell` stays on the band and TUI as `exited` (`unknown` when `tmux ls` did not answer, never `exited`; `stop` records `<name>/stopped` to clear the row). Delivery is now reserved with a durable `episodes/<seq>/delivering` marker (plan §1c S8, written under the action lock before `submit`, removed by its own token after the ack); a marker whose activation is superseded or non-live shows as `unknown: 可能已送達` on both views, and `cancel <name> <seq> --force` (CLI, `/workers cancel`, TUI `-`) force-closes it: only `acks/cancel`, no more attempts, never "not delivered"; a viewer (no `--session`) cannot. Not done: a worker dir without `worker.json` is still neither drawn nor cleared (docs/tmux-agent-mod.md known limits). Fixtures: `workers.contract.node.ts` (R8.5/S8), `tui.contract.node.ts`, `tests/register.test.ts`, `scripts/test-tui-e2e-smoke`.
- Fix (Sol r3 R3-1): `agent-tmux` `start`/`resume`/`start-ssh` take one per-name lock (`<name>/launch.lock`, `zsystem flock` like `send.lock`) from the live-name check to the `pane-id` publication, so a loser can no longer move the winner's `result.json` to `legacy-*`, overwrite its launch state, or truncate its `pane-id`. `pane-id` is written to `pane-id.new` and renamed only after `new-session` succeeds; `stop` refuses a missing, empty, or unreadable `pane-id`. A contended lock exits 75 after 30s and is never taken over. `scripts/test-wrapper-limits-smoke` case g covers the cut point and the empty binding.
- MCP adapter ack boundary (Sol R3-2): a parked wait ack stays findable by close/abort/error until it settles, through one idempotent settle guard (`holdAck`). `AckingStdioTransport.send` resolves its write as unsent when the write callback throws synchronously or `close()` runs first (send rejects `transport closed`), so a callback that never returns, a late error callback, and a sync `stdout.write` throw all end in `settle(false)`: no ack, the next wait re-reports the same `delivery_id`, no unhandled rejection. A cancel mid-write now releases the ack (before, the late callback could still ack). Fixtures in `adapter-smoke.js` cases 7-9.
- Channel authority closure (plan §1c S3, R7.3 follow-up). `channel.lock` holders record `{pid, pidStart, host}` like the action lock (`registerChannelActivation` calls `processId`; the mod fake host in `tests/register.test.ts` now answers that identity probe, which is what broke 14 plugin tests before). A busy `channel.lock` is reported with the holder's liveness (still running / gone / not provable) and is never taken over. `registerOnChannel` returns `{n} | {refused} | {busy} | {unknown}`; an unreadable channel, a record with no channel, or a busy lock sets `gate.waiting` (collector `not ready` text) instead of failing silently. New `tmux-agent-tui --handover-channel <session> <mod|node|mcp> [--yes]`: `channel.lock` → `collector.owner`, one `ps -o pid=,ppid=,lstart=,args=` snapshot must show no old-channel caller or child (a stale heartbeat is not quiescence); a late old-channel caller re-reads inside the lock and is refused. `launcher.node.ts` starts no node collector on a session another channel owns (status line + the handover command; the TUI still opens) and is `busy` when the channel record is unreadable. Contract fixtures: `channel.contract.node.ts` (holder, unknown, MCP state unpublished, stale-beat-but-alive, handover, cut point, CLI), two launcher fixtures, one plugin fixture.
- **Breaking** (plan R8.5, Q-B): `agent-tmux start`/`resume`/`start-ssh` never replace a live session of the same name. Before, they killed it. Now they exit 1 before they touch any state of the name. The launch writes the pane id from `new-session -P` to `<name>/pane-id`, and `stop` refuses a same-named session that does not hold that pane. The dry-run check says `start refuses a live name`.
- `agent-tmux` start/resume move an earlier launch's non-empty `result.json` and `stdout.log` into `<name>/legacy-<UTC time>-<pid>/` and print the path, instead of deleting them (plan R8.5 legacy result: preserved, not harvested).
- One tmux server for the commander chain (plan R8.4): `agent-tmux` honors `TMUX_AGENT_TMUX_SOCKET` (`-S` on every tmux call), as the node core already did. `tmux-agent-commander` sets it from its `$TMUX` socket when it is unset, exports it, and passes it into the `run-shell` collector.
- Docs (`docs/tmux-agent-mod.md` 已知邊界): the ledger has no seq pointer file (the protocol never had a writer or reader for it); the late launch fold after tell E2 is tested; the exact polling limit (`POLL_MS`, `BATCH_MAX`, `COLLECT_BUDGET_MS`, sha256+mtime-ms identity). `scripts/test-wrapper-limits-smoke` covers the collision, socket, fold, legacy-result, and doc cases.

- New entry `tmux-agent-tui [--session <id>] [--cwd <dir>]` (plan R2.1, backlog T1) beside `agent-tmux`: runs `lib/tui.node.ts` without the long `node …` line, from an install-bin link, `npx skills`, or a marketplace checkout (its dir is resolved through symlinks; paths with spaces, `%`, `#`, non-ASCII work). It checks Node >= 22.18 in the shell first, refuses a non-TTY with exit 2, and `--help` needs no TTY. `TMUX_AGENT_DIR` and `TMUX_AGENT_TMUX_SOCKET` pass through. `scripts/test-tui-entry-smoke` covers it with a stub node.
- `agent-tmux <cli> doctor`/`setup`: when `~/.local/bin` has install-bin's `agent-tmux` link but lacks a script of this bundle (`tmux-agent-tui` after an upgrade), a `bin_links` hint says to re-run install-bin. It is a hint; it does not fail doctor.
- mod `[ ⧉ ]` outside tmux is `ok`, not `FAILED` (R2.3, D-q2): the toast says the open command is provided and gives the full `'<abs>/tmux-agent-tui' --session '<id>' --cwd '<cwd>'` line, every argument single-quoted (`TMUX_AGENT_DIR='<root>'` first when the mod has one). Over 200 characters, the whole command goes to the log and the toast says `完整指令見 log`. No terminal app is opened. A missing `node`, `lib/tui.node.ts`, or `tmux-agent-tui` is still `FAILED`.
- mod toasts carry the `tmux-agent:` prefix exactly once (R5.1, H7): `reserve()` denials no longer start with it, so a band resume that fails to reserve reads `tmux-agent: resume — FAILED: could not reserve …`, not `tmux-agent: … tmux-agent: …`. The assign tool adds the prefix to the same denials itself. The resume answer no longer points at `/workers tell`; it says to select the worker in the TUI and press `t`. Mod tests: four new, two rewritten.
- `assign`: a CLI not up by `AGENT_TMUX_START_READY_TIMEOUT` (default 45s) is no longer judged failed. The brief stays unsent, the worker is left running, and the diagnostic names the `send --from-file` command that sends it by hand, so the agent decides from the pane (a self-update or slow sign-in can outlast any fixed window; cursor-agent did on 2026-09-30). A CLI that exits during boot fails at once as an exit. `scripts/test-assign-dialog-smoke` covers both.
- mod `[ ⧉ ]` (plan P7, hotkey `t`): opens the full-screen TUI in a tmux split beside the host pane, bound to this session, focus left on the host. No launcher: the mod is the collector in Claude Code, and the launcher's second collector could deliver a result twice. The TUI is found beside the `agent-tmux` the mod already runs (PATH, marketplace checkout, or an `npx skills` folder; symlinks resolved), so it follows the install. Outside tmux nothing is split and the toast names the command for another terminal. `permissions.txt` adds the `TMUX_PANE` env read. Tests: `register.test.ts` (split argv, no launcher; outside-tmux command).
- Launcher and collector (plan R6, Sol R5.1–R5.3, M9, M10). The launcher lock is now `<sessionDir>/collector.owner`, the core action lock (`ln -sn` holder record `{token, session, host, pid, pidStart}`): it is never taken over (the old `collector.lock` dir was removed after 5s). A launcher waits while the holder provably runs; a dead, EPERM, or unprovable holder is `busy` with the holder and `tmux-agent-tui --unlock-launcher <session> --yes`, which removes the lock only when the holder is provably gone. The collector publishes `collector.json` `{pid, pidStart, host, session, pane, socket, cwd, coreVersion, token}` (temp + rename) only after its first registration and beat. The launcher reuses a collector only when that record matches session, pane, tmux socket path and cwd and its pid runs with that start time. It no longer splits `ps` output on spaces, and it writes no `collector.pid`. A wrong pane, socket or cwd: SIGTERM, a bounded wait, then a new collector (the new activation fences a straggler). An early exit, a spawn error, an unwritable `collector.log`, or no record in 15s is an error. Legacy `collector.lock`/`collector.pid`: the launcher stops with `busy` and `tmux-agent-tui --migrate-launcher <session> --yes`. That command moves them and `collector.log` into `legacy-<time>/` (never deletes them), and only when `ps -o pid=,lstart=,args=` shows no launcher or collector for that session. `holderProvablyAlive` (workers.ts) is exported, and a `ps` that exits nonzero is no longer read as a dead holder: only `kill -0` ESRCH or another lstart is dead. The launcher and collector main guards use `pathToFileURL(realpath(argv[1]))`, so an install path with a space runs. Delivery stays at-least-once (§1c S1). Contract fixtures: C-lock (concurrent acquire, >10s holder, crash after publish, EPERM, ps error, delayed release, late finally, pid reuse), S2 (four legacy cases), R6.2 (pane, socket, cwd, space path, log and early-exit errors), S1 (a)–(c) and `AT_LEAST_ONCE_BOUND_PROBE`.
- Button labels: band and TUI share one glyph set — `+ new`, `↻ refresh`, `⧉ tui`, `✕ clear`, `✕ stop`, `↯ interrupt`; `hide` is dim. On a short band the words go first (glyphs stay), then the name; the counts never. Every glyph is East Asian Width N (one cell in a CJK terminal).
- TUI (plan R4). Health: the TUI no longer shows `內部 ?`; it reads the session's `act/<n>.state`, which the mod and the node collector now publish (temp + rename, on change only) from `heartbeat` and the delivery-refusal pause through `writeActState` (workers.ts; a superseded activation is never the max n, so it does not write). Shown as `收件：collecting（mod|node）`, `MCP：host 呼叫 tool 時才收`, `paused（reason）`, `stale（beat Ns 前）`, `initializing`, `無收件者`, or `unknown（reason）` for a read error, bad JSON, a token mismatch, or a max n that kept moving (C-health; read-only, never used for fencing). Keys: the header is `[ n resume ] [ + assign ] [ r refresh ] [ c clear ] [ q quit ]  a all · j/k select` (replacing the TUI's `+ new`/`↻ refresh` labels; the band keeps its glyphs), the selected row `[ t tell ] [ i interrupt ] [ x stop ] [ - cancel ] [ U unlock ]  Enter detail`; they shorten to keys only on a narrow terminal, and every shown key has a handler (invariant test). `t` tells the worker, `+` assigns through the core `assign`, `-` (press twice) cancels the episode and `U` (press twice) runs the maintenance unlock, both through the same core calls as `workers.cli.node.ts cancel|unlock`. `Enter` opens a detail view from a read-only episode read (`episodeDetail`): row state and result state apart, the whole summary (no 12000-character cut), blocked reason, result path, `PgUp`/`PgDn` to the end. One layout function sizes title, status, rows, detail or mirror, and footer; the mirror captures exactly its viewport (no `MIRROR_ROWS * 2`), and a resize drops a capture started before it. Three empty states: none outstanding, filtered out (`a`), ledger read failure with its errno. A viewer (no `--session`) is read-only: `x c i n t + - U` only say `唯讀；帶 --session 才能操作`. No `/workers` command text is left in the TUI; the stop answer says "the workers panel". After a tell the selection follows the worker (a row id carries its episode). New `scripts/test-tui-e2e-smoke`: the real `tmux-agent-tui` in a private tmux server over two real fake-CLI workers (hints, j/k, detail to the end, r, resize to 80x24 and 40x10, tell and its result, x stop, viewer keys change nothing on disk, stty unchanged after q). Contract: C-health fixtures (13 states + a moving max n + the writer), layout fixtures, mirror size and resize generation, detail, viewer, hints, cancel/unlock routing, empty states, and PTY runs at 120x60, 80x24, 40x10 and 2 rows.
- TUI input and terminal (Sol r6 findings 7, 8, 10–13). The TUI turns on bracketed paste (DECSET 2004) with the alt screen and the one cleanup turns it off, so a real paste of `q` or `x` is text, not quit or stop (`scripts/test-tui-e2e-smoke` pastes x, q and qx with `tmux paste-buffer -p`). The ESC timer lets go only a lone ESC: a started CSI, SS3 or paste marker cut by a gap longer than `ESC_WAIT_MS` stays buffered until it ends, and one cut by a byte that cannot belong to it is dropped whole, so a sequence tail never becomes keys. Ctrl-C quits from every mode, the input prompt included (it was swallowed there). A failed terminal setup step (`setRawMode`, resume, alt screen) stops startup: the steps before it are undone and the error ends the TUI with exit 1. Restore is best effort, and each failed step is printed on stderr after the alt screen is left (no empty catch). Any failed restore step makes the TUI exit 1, after a `q` too, so a wrapper sees the broken tty. SGR has one grammar (`0-9 ; :` params), so `ESC[38:2::255:0:0m中ESC[0m` is 2 cells in width, pad and truncate. Truncation finds its cut on the SGR-free text, so an SGR inside a ZWJ family or a combining sequence no longer splits the grapheme. Contract: `Sol#7`, `Sol#8`, `Sol#10`, `Sol#11` (setup and teardown EIO), `Sol#12`, `Sol#13`, and a PTY run with Ctrl-C in the prompt.
- Launcher lock, collector readiness and migration (Sol r6 review items 1–6, 9, 14). Unlock (`--unlock-launcher`, workers `unlock`, the TUI `U`): the holder read, the liveness check and the `rm` run inside `<lock>.unlock` (ledger.ts `maintainLock`, an action lock that is never taken over; a crashed one is `busy` with the `rm` command that clears it by hand), so two unlocks of one dead holder can no longer remove the next holder's lock. `readHolder` is `undefined` only when the lock is confirmed absent (not listed in its dir); a readlink or list error (EACCES, EIO) is `unreadable`, and both unlocks answer `busy` with that error, never "not held"/"not locked". `heartbeat` returns false when the beat is not written (that tick does not collect), and a collector whose first beat fails is not ready and publishes no `collector.json`. The collector reads its core version from `../agent-tmux` before it registers; a missing or unreadable wrapper is `not ready` with the path and errno (no more `unknown`). `collector.json` gets the launcher's `--nonce`; the launcher accepts only a record with its own nonce, the child's pid, and a start time that pid provably runs with, so a stale record of a reused pid is not readiness. `readCollectorRecord` is `undefined` only on ENOENT: bad JSON, an incomplete record or a read error makes the launcher `busy` with the reason, and during the readiness wait it is an error at once (the child is stopped). `--migrate-launcher` excludes only itself: a matching parent is busy too, and the busy answer names the descendants of a live old launcher. Its `ps` check is still one snapshot and old launchers take no lock, so the dry run and `--help` say that `--yes` confirms no old launcher will start. The S1 (c) test no longer claims a delivery_id (it checks the repeated notice text and one ack); `test.todo('S1(c) delivery_id per (owner,name,seq) — R7/S4')` records the gap. Contract fixtures: `Sol#1`–`Sol#6`, `Sol#14` in the launcher, workers, ledger and collector contracts.
- MCP server bundle (plan R7.1, R7.2, C-bundle). New `tmux-agent-mcp` beside `agent-tmux` runs `lib/mcp-server.mjs`, one ESM file that `mcp-adapter/build.mjs` (esbuild 0.28.2, a devDependency) makes from the new `mcp-adapter/src/entry.mjs` with the MCP SDK and zod inside. The core is not bundled: the bundle imports `workers.ts`, `ledger.ts` and `host.node.ts` from its own directory (realpath of `import.meta.url`), so a skill install runs it with no checkout, npm or `node_modules`. The licenses of the 8 bundled packages are in `lib/mcp-server.LICENSES.txt`. `serverInfo.version` is the release version. stdout is MCP only. Breaking: `adapter.js` no longer searches the marketplace dir, `~/.agents/skills`, or `TMUX_AGENT_CORE_DIR`; from source it loads the core from the checkout only. `test-version-sync-smoke` rebuilds the bundle to a temp dir and compares bytes and the banner version (CI now runs `npm --prefix mcp-adapter ci` before it). New `scripts/test-mcp-bundle-smoke`: a copy of only the skill dir in a temp path with a space, NODE_PATH unset, started through a symlink: initialize, tools/list, spawn → read → close, stdout JSON-RPC only.
- MCP delivery ids and ack (plan R7.3: D-mcp-id, D-mcp-ack, §1c S1 (c), S3, S4). Breaking: the MCP session is `TMUX_AGENT_SESSION`, else `mcp-<hostname>-<pid>-<start epoch s>` of the server process; the shared `.v3/.mcp-session-id` is gone, so a restart is a new session (it waits on older workers by `agent_id` and claims them after the old beat passes 90 s). No provable pid/start (ps fails) fails the tool call (`NO_SESSION_ID`). `spawn_tmux_agent`/`send_tmux_agent` return `seq`; `wait_tmux_agent`/`read_tmux_agent` take an optional `seq` (validated against the episode's descriptor; `INVALID_SEQ` otherwise). A `completed` wait carries `delivery_id` = `<gen0 owner>/<name>/<seq>` (also on `already_acked`); the episode is acked only after the response's stdout write callback (new `AckingStdioTransport`; the SDK resolved on `write() === true`). A cancel (during the handler or before send), a send error, an error/`isError` response and a transport close leave it unacked, and the next wait re-reports the same id (at-least-once). The adapter no longer calls `host.submit`. The paste/mod notice gets a `delivery_id: <gen0>/<name>/<seq>` line per worker (core `deliveryIdOf`), the same on every re-report and after a claim; the S1 (c) `test.todo` is now two passing tests. One delivery channel per session: `heartbeat` registers through ledger `registerOnChannel` — `<sessionDir>/channel` (`ln -sn` `{channel, token}`, first registrant wins) is checked inside `<sessionDir>/channel.lock`; another channel on the same session id is refused for good (paused, no activation, nothing fenced); an unreadable channel or a held lock registers nothing that tick. The MCP adapter's gate is `channel: mcp`, so it now writes `act/<n>.state` (C-health, `on-request`). Not done here: the `--handover-channel` maintenance command (S3), `cancel_tmux_agent` (C-cancel).
- TUI parser bounds and collector readiness (Sol r2 re-review N2, N3). A bracketed paste with no `ESC[201~`, or a started CSI/SS3 that never ends, no longer holds the TUI: after `SEQ_IDLE_MS` (1s) with no new byte it is dropped, a CSI parameter stream past `SEQ_MAX` (256) or a paste past `PASTE_MAX` (65536 characters) is dropped and its rest skipped to its final byte or end marker, and each drop shows `input — dropped an unfinished paste or escape sequence …` on the status line. The dropped bytes are never read as keys. Ctrl-C inside an open paste drops it and quits (one press; a paste whose text holds a raw 0x03 now quits too), so the tty is restored. The launcher latches the started collector's `exit`/`error` and checks it after the awaited record read and liveness probe, so a child that ends while its liveness probe runs is `the collector exited (…) before it was ready`, not a started dead pid. Contract: `Sol-r2#N2` (parser bounds; runTui Ctrl-C and idle), `Sol-r2#N3` (child killed inside the probe; healthy control). `scripts/test-tui-e2e-smoke` sends `ESC[200~abc` with `send-keys -H`, then Ctrl-C, and compares `stty -a` before and after.
- Maintenance lock and collector record (Sol r6 re-review N1, N4, N5). A normal `releaseLock` now runs its `rm` inside `<lock>.unlock` too (ledger.ts; the guard itself is removed with the new low-level `unlinkHeld`), so a dead holder's orphan `rm` child can no longer delete a newer holder's lock after another caller unlocked and a third acquired: that guard stays held by the dead process until the operator confirms no `rm` child runs and removes it by hand (never taken over). `maintainLock` returns `{ok:false, ran:true, value, path, error}` when `fn` ran but its own guard could not be removed (EACCES/EIO), and `--unlock-launcher`, workers `unlock` and the TUI `U` report not ok with the unlocked lock, the guard path, the raw rm error and the `rm` command that clears it (`maintainedOutcome`, workers.ts). `readCollectorRecord` checks every D-collector-id field (`coreVersion` included) as a non-empty string and `pid` as a positive integer; `nonce` stays optional but must be a non-empty string when present; anything else is unknown. Contract fixtures: `Sol r6 N1` (real OS processes: a stalled release `rm` child, parent killed, unlock, acquire), `Sol r6 N4` (ledger, launcher, workers), `Sol r6 N5` (each field dropped or corrupted).

## v0.42.0 - 2026-09-30

- mkdir send-lock fallback: a lock dir that disappears during the no-pid wait is the holder releasing the lock. The waiter retries `mkdir` until the existing timeout. Exit 75 stays only when the agent directory is not writable, and a dead holder pid is still reclaimed. `scripts/test-send-lock-smoke` covers that vanish.

- One workers core (`skills/tmux-agent-tools/scripts/lib/workers.ts`) is shared by the mod, the CLI collector, the commander, the mcp-adapter, and the TUI/launcher.
- Those callers share the `.v3` ledger (contract v6).
- The single public plugin id is `tmux-agent`.
- Breaking: legacy import is removed. A pre-v5 root is not imported; pending legacy workers stay a band line.

- F2: `claim()` returns held and does not mkdir a new gen when `acks/done`, `acks/expired`, or `acks/cancel` exists.
- F3: a binding waiter holds delivery only while the `.action` holder is provably alive; a dead pid does not, and panel does not mark a skipped episode's synthesized row delivered.
- F4: `flagStalls` drops a stall notice whose episode gained `acks/cancel`, `acks/done`, or `acks/expired` before `submit`.
- F5: an `exists` or `list` error on `.v3` is an incomplete scan with the error class; panel prints that instead of `no workers` and the panel CLI exits 1.
- F7: `scripts/check-tmux-socket-isolation` accepts `-S`/`-L` only in the argv passed to tmux, not in an unused string.
- F8: the release checklist no longer names worktree `wc-p8` / base `eec07ff`; the contract pass count is a dated sample — use that run's count.
- F9: the stub no-mutation TUI test requires `--no-write` on the `agent-tmux status` argv.

- Commander assign, tell, stop and collect run on the shared workers core (workers-core P3). `workers.cli.node.ts` gains `assign`, `tell`, `stop` and `rows`; the zsh dispatch, heartbeat and ack writers are gone. `collect` is `collector.node.ts` pasting into this pane's `%N`. Mapping of `scripts/test-commander-smoke` assertions the contract moved (line numbers on `eec07ff`):

  | old assertion | new |
  |---|---|
  | :265 summary truncated to 600 chars | full summary inside `<worker-output>` (`SUMMARY_MAX` 12000; a 700-char summary is kept) |
  | :286 heartbeat file `.collector-$SESSION` | `.v3/.sessions/<hex>/act/<n>.beat` (§4); the file still holds the ms timestamp |
  | :403-470 panel marks from `<root>/<name>/dispatch.json` | dropped: panel is snapshot.node.ts, which does not read that layout (marks and width stay in snapshot.contract.node.ts); **kept** R9: `commander panel` lists a worker `commander assign` wrote under `.v3` |
  | case 2: one `agent-tmux send`, then rename to `dispatch.delivered.json` | one bracketed paste; the descriptor stays; `acks/done` closes it (§5, §7) |
  | case 3: other owner's `delivered` marker | other owner's episode has no `acks/done` |
  | case 4: `.collector-*` heartbeat | activation beat (§4) |
- Tests that start or kill a tmux server must pass a private `-S` or `-L` socket. `scripts/check-tmux-socket-isolation` fails a smoke or contract that calls `kill-server`, `new-session`, or `start-server` without one (a wrapper counts only when it adds the flag). `TMUX_TMPDIR` alone does not count: `$TMUX` outranks it. `run-all-smokes` and the release workflow run the guard. Commander smoke and the collector contract use that socket and drop `TMUX` / `TMUX_PANE`.
- Contract suite: the TUI PTY harness used a blocking `os.read`, so a partial frame with the child still open waited forever when the files ran together. Reads now use `select`, tmux calls in the suite carry a timeout, and `node --test --test-timeout=120000` is the per-test bound (`scripts/test-core-contract-smoke`, release workflow).
- `agent-tmux status` classifies a column-0 `⚠` model/API error (agy `⚠ … 404 NOT_FOUND`) as `model_error`, not `quota_exhausted` and not a quiet running pane. The same line indented under `└` stays the tool's output. `RUNTIME_BLOCKERS` includes `model_error`.
- `scripts/test-commander-smoke` keeps its fake `agent-tmux` ahead of `~/.zshenv` (that file prepends `~/.local/bin`, so assign ran the real CLI and the 90s confirm outlasted `poll 50`). Its panel fixtures are v3 ledger rows; `panel()` does not read a flat `dispatch.json`.
- Workers core, P2 gate r2 fixes (review `agy-p2-gate-r2.md`). R2-1: lock `lstart` is compared as `TZ=UTC LC_ALL=C` on both the holder probe and `unlock`, so a live pid is not removed when the two clocks differ only by timezone. R2-2: `processId` caches only a proven id; a failed probe is tried again. R2-3: `agent.list` throwing holds notices that name a waiter (unknown is not "no waiter"); notices without one still deliver. R2-4: the waiter file is written inside `assignWorker`'s action lock, with a binding record naming that lock's token on disk before the spawn `next()` yields. Delivery stays held only while that holder is provably alive (same host and the same `TZ=UTC LC_ALL=C` lstart); a dead pid does not hold it, a released, missing, or different holder is no waiter, and an unreadable or unprovable holder stays unknown. Panel does not print delivered for a row whose episode was skipped as unknown. R2-5: a closing snapshot with no identity does not write `done`/`expired`. R2-6: `session.start` does not mint `local-*`; a missing id stays missing until `idNow` stores the engine's id. R2-7: `stopWorker` returns not-ok and does not claim episodes cancelled when `acks/cancel` was not recorded. R2-8: known limit — a cancel that lands during an in-flight pass does not stop that pass's submit (`docs/tmux-agent-mod.md`).
- TUI view probe (`flagStalls` with `wake` false) passes `agent-tmux status --no-write`, so a repaint does not run `update_pane_hash`. Idle still comes from the pane-hash the collector writes. The collector path (`wake` true) is unchanged.
- TUI and launcher (integrated review R7, R8, R12 TUI, R13). The TUI was a fresh `newGate()` on every paint, so a pane sitting on a permission dialog drew as `running`, and a missing collector pause looked healthy. `observeView` runs the same status probe as `flagStalls` with wakes off (no claim, no submit, no toast), plus the existing read-only legacy count and project-session list. Collector pause has no cross-process file, so the band says `collector health unknown`. A launcher split sets `TMUX_AGENT_SESSION` to the same id as the collector (and `--socket` sends `-S` without passing `TMUX` / `TMUX_PANE` to the collector). A TUI with no session id is a viewer: it shows every worker and says so, instead of inventing `tui-<pid>` and hiding them. The resume field accepts a pasted session UUID, including a bracketed paste. The no-mutation gate runs `runTui` through a first paint and a refresh; a `host.write` in `refreshRows` fails it. The core-only read stays, named as `panelRows`.
- Release workflow, manifests and documentation fixes (integrated review findings R2, R10, R11, R14):
  - R2: `.github/workflows/release.yml` binds `validate` and `publish` to the same immutable candidate commit SHA. `validate` outputs `tested_sha` (`git rev-parse HEAD`), and `publish` checks out `tested_sha`, refuses publication if `main` progressed since `validate` (`origin/main != tested_sha`), builds release notes from the tested checkout, and explicitly tags `tested_sha` (`git tag -a <version> <tested_sha>`).
  - R10: `release.yml` runs the full smoke suite (`scripts/run-all-smokes`, covering `test-producer-route-smoke`, `test-dashboard-smoke`, `test-commander-smoke`, etc.) on the validated candidate SHA with private tmux isolation (`unset TMUX TMUX_PANE`, private `TMUX_TMPDIR`), and installs required runtime tools (`coreutils` for `gtimeout`) and CLI stubs. `scripts/run-all-smokes` unsets both `TMUX` and `TMUX_PANE`.
  - R11: unified single public plugin id to `tmux-agent` (matching the marketplace entry and Claude manifest name; install id `tmux-agent@tmux-agent-tools`). Updated `.codex-plugin/plugin.json` and `.cursor-plugin/plugin.json` `name` to `tmux-agent` (Cursor resolves through the same repository marketplace entry). Extended `scripts/test-version-sync-smoke` to assert that all manifest names match the marketplace entry plugin name. Updated documentation referencing old Codex id `tmux-agent-tools`.
  - R14: updated `docs/workers-core-release-checklist.md` and `docs/tmux-agent-mod.md` to reflect the integrated workers-core status. Noted that P6 TUI (`skills/tmux-agent-tools/scripts/lib/tui.node.ts`, `tui.contract.node.ts`) and P7 launcher (`skills/tmux-agent-tools/scripts/lib/launcher.node.ts`, `launcher.contract.node.ts`) are implemented in the tree and executed by `scripts/test-core-contract-smoke` (`*.contract.node.ts`); resolved contradictory statements describing TUI/launcher as absent or omitted from release; clarified in `docs/tmux-agent-mod.md` that `tmux-agent` is the unified single root plugin carrying skills, Bash gate, and the mod.
- Snapshot and dashboard reader fixes (integrated-review findings R3, R4, R5, R6, and R12 P4 part).
  - R3: Added `--no-write` to `agent-tmux status` and `tmux-agent-sessions list` (also honoring `TMUX_AGENT_NO_WRITE`), skipping `update_pane_hash` and `ensure_agent_dir` so observing live fleet state mutates nothing in the state root.
  - R4: Ledger-matched live workers derive `result_path` from the episode descriptor (`resultPath`), overriding the fleet default path and aligning live and stopped worker behavior.
  - R5: In `panel()`, removed the worker-wide `acked.get(name).has('done')` delivery check; only the current episode's reported status (`s.reported.has(idOf(d))`) is checked, preventing a completed E1 from falsely marking a pending E2 as delivered.
  - R6: Surfaced fleet probe errors (non-zero exit, exceptions, malformed JSON) and ledger read errors: `fetchFleetSessions` throws `FleetProbeError` instead of returning an empty list, `dashboard()` marks `incomplete: true` with error class/stderr diagnostics, omits fresh `at` stamping on incomplete data, never synthesizes `exists:false` / `stopped` for unmatched ledger workers, and the panel CLI exits 1; an `exists` or `list` error on `.v3` is an incomplete scan with the error class, and panel prints that incomplete state instead of `no workers`.
  - R12 (P4 part): `snapshot.contract.node.ts` gains a live fleet pane fixture on an isolated private tmux socket verifying complete state root immutability (path, type, mtime, and content) across snapshot calls.
- Existing tmux sessions are targeted as `=name:` (`session_target` in the shell wrappers, `exactSessionTarget` in the workers core). A reserved worker name contains `.` (`review.abcde`); a bare target `codex-cli-review.abcde` is session `codex-cli-review` plus pane `abcde`, so status, send, and stop reported the session missing after start had created it. `new-session -s` still takes the bare name. `dotted-target.contract.node.ts` runs the core's `reserve` through start, send, status, and stop on a private socket.

- `agent-tmux status --json`: recognize Cursor's weekly limit block (TUI `chatMessage` with `unifiedSkuWeeklyLimit: true`, and headless `ActionRequiredError: Weekly usage limit reached...`), classifying it as `quota_exhausted` rather than an unconfirmed stall. Structured `unifiedSkuWeeklyLimit: true` is preferred as evidence when present. Tool output indented under `└`/`⎿` is ignored until ended by a line at the CLI's own indent or a new marker. An earlier false block cannot mask a later real block. Worker prose and mid-sentence quotes do not match. `scripts/test-runtime-blocker-status-smoke` gains positive fixtures and negative controls.
- `mcp-adapter` P5 round 2: the adapter no longer reads `FAKE_*` (the fixture bin does). `wait_tmux_agent` delivers once through `claim` / `submit` / `ack` while its activation is live; a later `wait` on an episode that already has a closed ack (`done`, `expired`, or `cancel`) returns `already_acked` with no body and does not claim it, and `read_tmux_agent` reads the finished result. The owner id is `TMUX_AGENT_SESSION` or one id created exclusively in `.v3/.mcp-session-id` (a concurrent creator keeps the winner). If that id cannot be persisted, the tool call fails with the filesystem error class and does not mint an owner. An unreadable worker record stays an IO error. Status death is the JSON fields only. Several prefix matches are refused. Core modules resolve from the repo-relative path the README launches, then the two `agent-tmux` install roots.

- Workers core, P2 gate r1 fixes (review `fable-p2-gate-r1.md`, VERDICT BLOCK: 1 BLOCK, 5 MAJOR, 5 MINOR). F1: an orphan with only `acks/exited` (a pane that exited before its result) is open, so it is claimed and its late result delivered once — it was "settled", never claimed, and its dead owner could not deliver it. F2: `observe` decides open and ownership over the WORKER's episodes; only the owner of the max open episode observes, so another owner's attributed result is no longer a false `unattributed` notice, and two owners no longer both notice one snapshot. F3: `superseded` unknown (an unreadable `act/`) stops the tick and the submit without pausing. F4: a failed tell send is `uncertain` + `sent` (watched, never re-sent), not `aborted` — the wrapper can fail after its paste. F5: a host with no session id beats, claims and writes nothing; the mod asks the engine for the id again before a pass, an assign or a tell, since its first read can land before the engine answers. F6: `/workers cancel <name> <seq>` closes one episode and never touches the pane; `/workers unlock <name> [confirm]` removes a stuck action lock only when the holder is provably gone (same host, session non-live, pid dead or reused) and refuses otherwise; `workers.cli.node.ts cancel|unlock` is the shell form; the lock holder now records host, pid and pid start time; `reserve` takes the draw as a parameter, so the live-name redraw is tested. F7/F8: an IO error reading acks, a result or a waiter is unknown (logged, nothing delivered or stopped on it), never "absent"/"empty". F9: `done` is written only after the closing snapshot's identity ack. F10: waiter release runs under the action lock; autoStop re-reads the max activation before it stops. F11: docs corrected (hex session key, only the max activation counts, what the lock serializes); contract notes `current` is not written in P2. Also fixed a flaky ledger claim test (contenders now register before claiming, as a real collector does). Each fix has a test that fails without it. Core contract 65 pass (node 22.18.0, 5 runs); plugin tests 180 pass; typecheck clean.
- `skills/tmux-agent-tools/scripts/lib/collector.node.ts` — the collector for a host without function hooks (workers-core P2 ③, contract §9): `node collector.node.ts --session <id> --cwd <dir> --pane <%N> [--once]`, one process per host session, the same `reconcileOnce`/`heartbeat` as the mod. It wakes the host by a bracketed paste into the exact pane id, then Enter; a vanished pane is a refusal and ends the loop. Missing identity or a pane that is not `%N` exits 2 (§3). Exit 1 when the collector pauses (superseded, or refused deliveries). Fixes the §10 process matrix found (`collector.contract.node.ts`, 11 rows, each a real OS process on one shared root): a pass now re-reads, right before submit, that its activation is still the session's max and that each episode's max claim gen still names it (§4) — a slow pass woken after losing its claim delivered a second time, and so did an older activation woken after a reload; and an episode whose max claim gen has no owner yet (the claimant crashed between `mkdir claims/<n>` and the owner publish) is nobody's, not anyone's (§3.3) — a peer delivered it at once. Both mutations were checked: without the re-check the slow-pass and reload rows fail. Also: an IO error listing a ledger dir or reading `sent` is unknown, never "absent". Core contract 43 pass (node 26.8.2); plugin tests 179 pass; typecheck clean. `test-commander-smoke` fails the same way on main and here (it starts a real codex, which is at its usage limit).
- Workers core runs on the v5 ledger (workers-core P2, contract v6): state lives under `<root>/.v3/` — `worker.json` (immutable identity), `episodes/<seq>/dispatch.json` (immutable descriptor), create-once marker and ack dirs, `claims/<gen>/owner`, and `.sessions/<sha>/act/<n>` activations with a `.beat` heartbeat. Store-key acks are gone: an ack is a dir, never pruned. Four store-ack tests were deleted, not ported (`a scan that hit an I/O error prunes nothing`, `an acknowledged set that would exceed the budget pauses…`, `an id whose worker directory is gone is pruned`, `a peer deletes another session key…`); one was added for the legacy band line: 182 − 4 + 1 = 179. A pre-v5 root with pending records gets one band line (`legacy: N worker(s) still pending…`); legacy import was cut. Fixes found while porting: `scan` drops a `worker.json` whose `profile` is not a name or whose `dir` is not an absolute, control-free path (a newline in `dir` reached the prompt); the collector-paused band now says its real reason (a superseded activation said "3 delivery refusals"); a failed `rm -rf` of a half-made resume is logged, not swallowed; ledger ops no longer spawn in a cwd that may not exist yet (`mkdir -p .sessions/<k>/act` failed with ENOENT); `observe` no longer re-reads every open episode's result each tick outside the collect budget — an open episode's own path is read by `observe` only after `collect` read it this pass and found it unattributed (a 20-worker pass took 12.4 s of the 10 s hook budget; now ≤ 4.8 s). Plugin tests 179 pass; core contract 32 pass (node 26.8.2); typecheck clean.
- `agent-tmux <cli> start|send|send-wait|assign --result-path <abs> [--episode <n>]` names THIS prompt's result file (workers-core producer route, P0 contract v5 §8). The instruction is prepended on every such prompt, not once per session, and the once-per-session sentinel is left alone. `--episode` asks the worker to write `"episode": <n>`; `result validate <name> --json --path <abs> --episode <n>` fails (exit 1, error at `.episode`) unless it matches, as a number or a decimal string (agents drift to strings, as with `schema_version`). Both result schemas (`schemas/` and `skills/tmux-agent-tools/schemas/`) gain an optional `episode` (integer or decimal string). Smoke: `scripts/test-producer-route-smoke` 20/20 (assign: its send step carries the path and episode); without the wrapper change `start` refuses the flag.
- `mods/tmux-agent` 0.11.4 — assign kept no `-xxxx` suffix for a 64-char name: it appended the suffix and then cut to 64. It now cuts the base to 59 first, as the commander does (commander:409). Resume refuses a typed name ending in `.` + 5 base36, the name form of the next core (workers-core P0 contract v5 §2, review finding F4-4): a legacy pane under that form could be killed by a next-core start of the same tmux name. Mod tests 183 pass; both new checks fail without the change.
- `mods/tmux-agent` 0.11.3 — `/workers` selected row has `[ interrupt ]` (hotkey `i`), drawn only while the row is running or stalled. It sends the key the worker's own CLI advertises on screen: `esc to interrupt|cancel` → `Escape` (claude, codex, agy), `ctrl+c to stop` → `C-c` (cursor-agent, seen live 2026-09-29). With no hint on screen nothing is sent, because C-c at an idle prompt can quit a CLI. Asked 2026-09-29: the row had only `[ stop ]` (ends the session) and a message box; `tell` pastes and presses Enter, so whether a busy CLI queues or steers is the CLI's choice. Interrupt then type is the steer. After an interrupt the CLI idles with no result.json, so the stall notice ~2 min later is expected. `KEYS_ALLOWED` (the `keys` tool's dialog whitelist) is unchanged. Mod tests 182 pass; the 2 new ones fail without the change.
- `mods/tmux-agent` 0.11.2 — `/workers` `[ refresh ]` (hotkey `r`) also closes an open row and returns to the overview, as pressing that row again would, and drops a pending press-twice confirm. Asked 2026-09-29: a row toggles open/closed, and refresh was expected to reset the same way. The mirror stops capturing once the row closes. Mod tests 180 pass; the new one fails without the change.
- `mods/tmux-agent` 0.11.1 — `/workers` has a `[ clear ]` on the title bar (hotkey `c`), drawn only while a worker is on the panel. It stops every worker of this project that this mod dispatched and that still has a tmux session: the same path as `mcp__tmux-agent__stop` with `all: true`, now one function (`stopAll`). `shell` and project rows are left alone. Like a row's `[ stop ]`, it asks twice (`clear all? press again`); the confirm logic is now shared (`pressTwice`). The `1-9 select` hint is gone: the rows draw their own digit (`1:`). At 80 columns with a worker present, the title drops its name and version, as designed (the counts stay); three title tests now render at 100 columns. Mod tests 179 pass; the 2 new ones fail without the change.
- `mods/tmux-agent` 0.11.0 — `/workers` resumes a CLI session by id as a teammate. A `[ + ]` on the title bar (hotkey `n`) opens a field for `[profile] <session-id> [name]`; `/workers resume` takes the same words where there is no Input. With the id alone the mod finds the CLI by the id in each store, and the cwd with it: claude `~/.claude/projects/*/<id>.jsonl` (cwd grepped from the log, which can pass `fs.read`'s 4 MiB cap; the slug is lossy), cursor `~/.cursor/chats/*/<id>/meta.json`, agy `~/.gemini/antigravity-cli/conversations/<id>.db` (cwd from the metadata cache when it has the id, else this session's), codex `~/.codex/sessions/Y/M/D/rollout-*-<id>.jsonl`. An id two stores hold, or none, is refused until a profile is named. It runs `agent-tmux <profile> resume --exact <name> <dir> <id>`, then writes `dispatch.json` and a `launch.exit` of `0`, so the row is a worker `tell`/`peek`/`stop` reach and a dead pane is delivered as `exited`. Live 2026-09-29: a hand-resumed `cursor-2084` was a read-only `shell` row that `tell` and `peek` could not find. The resumed session has no brief, so nothing wakes the session until a `tell`, and the answer says so. The permission surface is unchanged (`permissions.txt`), but `fs.list`/`fs.read`/`fs.exists` now read outside the state root on a resume; the README table says where. Mod tests 177 pass; the 5 new ones fail without the change.
- `agent-tmux cursor|agy resume <name> <dir> <session-id>` opens the session it names. The bundled profiles (and the legacy presets) put the id after a `resume` subcommand. `cursor-agent resume` is "Resume the latest chat session" and takes no id; its id flag is `--resume [chatId]`. agy has no resume subcommand at all; its id flag is `--conversation`. Found live 2026-09-29 by a Cursor session resuming `5ea32e6e…`. `cursor.conf` now sets `resume_keyword=--resume`, `agy.conf` sets `resume_keyword=--conversation`. Checked against `cursor-agent --help` and `agy --help`. grok is not checked (not installed here). Smoke: `scripts/test-resume-keyword-smoke` 2/2 (a fake binary records the argv of a real tmux launch); both assertions fail with the old keywords.
- `agent-tmux <cli> outcome <name> met|not-met|unknown [--note <text>]` — the commander records whether a worker's delivered work met the brief. The worker's `status`/`summary` is a judge output (agent-scripts `judgment-rubrics` §9); this is the outcome label it can be checked against later. Written to a sidecar `<agent dir>/outcome.json` (never into `result.json`, which the worker writes and which is `additionalProperties: false`), bound to `sha256(result.json)` so a result reset by a later send does not inherit the old label; `unknown` is stored, not implied by a missing file. Observability only: nothing reads it to gate or route. Not in the mod's Bash deny list. Smoke: `scripts/test-outcome-smoke` 5/5.

## 0.10.5

- `mods/tmux-agent` 0.10.5 — `/workers` shows a shell-started agent-tmux worker as the worker it is, not as 專案. Live 2026-09-26: an e2e script's `agent-tmux cursor start` session `cursor-cli-cclaim` drew as `cursor-cli-cclaim  專案` in every panel in the repo. It has no `dispatch.json`, so it stays read-only like a project row (its caller harvests it, and nothing is delivered or auto-stopped). Its row now reads `<session>  shell · <status>`, where the status is its result.json status, or `pending`. It qualifies only when the session is `<cli>-cli-<name>` and `<root>/<name>/launch-meta.json` says the same `cli`. A custom profile's session name has no `-cli-`, so it stays a project row. Mod tests 172 pass; the new assertion fails without the change.

## 0.10.4

- `mods/tmux-agent` 0.10.4 — a dead session's delivered workers are auto-stopped. A settled orphan is never claimed (0.9.1), and `autoStop` took only workers acked in this session's own key, so nobody ever stopped them: live 2026-09-26 four finished workers stayed as `@unknown` rows after their session closed. `scan` now hands a settled orphan to this session unclaimed (the record keeps its dead owner; `pending` still skips it, so nothing is delivered twice), and `autoStop` accepts an ack from any key, with the same 30-minute result, tell and pane-idle checks. `/workers stop <name>` reaches such a row too. A live owner's worker is still never stopped by a peer. Mod tests 172 pass; the auto-stop test fails with the own-key filter put back.

## 0.10.3

- `mods/tmux-agent` 0.10.3 — the waiter waits for a final result. agent-tmux writes `result.json` as `pending` at launch, and the waiter's poll stopped as soon as the file existed: live 2026-09-26 a waiter answered `pending` 14 s after the dispatch while its worker was still reading code (the collector released it and delivered later, as designed). The poll now ends only on a terminal status (`success`, `failed`, `blocked`, `needs-input`, built from `TERMINAL`) or a failed launch. Checked in a shell: a `pending` file keeps it waiting, a `success` file ends it. Mod tests 172 pass; the prompt test fails with the bare file test put back.

## 0.10.2

- `mods/tmux-agent` 0.10.2 — a dispatch no longer pins a status line. The engine draws a plugin's status as `⚠ tmux-agent: <text>` and keeps it until the next call replaces it; the mod's `tmux-agent: dispatched <name>` read `⚠ tmux-agent: tmux-agent: dispatched …` and stayed under the prompt long after that worker was done (live 2026-09-26). The receipt and `/workers` already say it. Mod tests 172 pass; the new assertion fails with the line put back.

## 0.10.1

- `mods/tmux-agent` 0.10.1 — the `tmux-waiter` agent is offered again. 0.10.0 hid it with `agent.offer` → `isOffered: false`, which hides a type at dispatch as well as in the listing; the runtime rewrite is a model-facing dispatch, so live 2026-09-26 every `runtime: tmux/<profile>` Agent call was refused (`a hook's subagentType 'tmux-agent:tmux-waiter' names no agent this call can dispatch`) after its worker had started — the collector still delivered it. The waiter now shows in the model's agent listing, its description saying the mod dispatches it and it is never called directly. The engine's refusal comes after the hook chain, so the `dispatched anyway` wording never reached it; the mocked tests never met the engine's check. Mod tests 172 pass; the offer test fails with the hide put back.

## 0.10.0

- `mods/tmux-agent` 0.10.0 — an Agent brief with a line `runtime: tmux/<profile>` dispatches that tmux worker and lets the Agent call continue as a hidden haiku `tmux-waiter` subagent, so the native sub-agent row (and claude-hud) lasts exactly as long as the worker. The waiter polls `result.json` and `launch.exit` with one Bash call at a time (≤ 540 s, Bash timeout 600000, 60 min overall). While the waiter is `running` the collector does not submit; when it is `completed` and the result is terminal the collector acks silently; when it is `failed`, `killed`, or gone the collector delivers as before. A runtime spawn that sets `name` is denied. Written by a cursor worker (Grok 4.7 model); reviewed by the commander (Opus 5.5), who fixed three gaps: a waiter that ends before the result (its cap, a crash) is released on disk, so the later result is delivered instead of acked silently; a pane that exited with no result is delivered at once, since the waiter's poll cannot see it; and a spawn refused further down the chain (another plugin) says the worker was dispatched anyway, so the model does not dispatch it twice. Mod tests 170 pass; each fix's test fails without it.

## 0.9.1

- `mods/tmux-agent` 0.9.1 — a project row's mirror and `peek` drop the blank rows under the pane's last output before taking the tail. Raw `tmux capture-pane` prints the whole pane height; live 2026-09-26 a session with one line of output at the top peeked as five blank lines. Worker rows go through `agent-tmux capture --tail`, which already trims. Mod tests 156 pass; the changed test fails without the trim.
- The title names the session the panel belongs to instead of a project count: `workers v0.9.1 · @<session> · tmux N · 內部 M` (asked 2026-09-26; project rows still say 專案). A row names its holder only when it is not this session: `@<id>` while that session's heartbeat is fresh, `@unknown` once it is not — an orphan nobody collects (a settled one is never claimed, so it keeps its dead owner). `adopted@…` is gone: an adopted row is ours. One heartbeat stat per owner per panel build.
- Other sessions' workers in this repo fold into one line, `◌ [ 展開 · 其他 session 運行中 N：@<id> N · @unknown N ]`, which is also the filter: its button (hotkey `a`) lists them row by row, tagged, and folds them back (`只看自己`). Default is folded — asked 2026-09-26: a third session in agent-scripts saw every session's workers as its own. No line when no other session holds a row here; project rows show in both modes; `/workers tell|stop <name>` and the tools still reach a folded row by name (numbers index the rows drawn); `tmux N` counts the rows shown. The line is cut by display cells with the toggle word first, so at 60 columns it drops holders, never wraps. The choice is not kept across a reload. Mod tests 160 pass; the fold, no-others, by-name and 60-column tests each fail without their change.
- Every `agent-tmux` / `tmux` call runs from `/` when the worker's dir no longer exists, logged once per dir. Live 2026-09-26: a worker worktree removed after its branch merged made every status read fail `ENOENT posix_spawn 'agent-tmux'`, logged again each tick; agent-tmux finds a worker by name, not cwd. Mod tests 158 pass; each new test fails without its change.

## 0.9.0

- `mods/tmux-agent` 0.9.0 — `/workers` lists this project's detached tmux sessions after the worker rows (a fastlane `hg-android` you would otherwise switch windows to see). Each reconcile pass runs one `tmux list-sessions -F '#{session_name}\t#{session_path}\t#{session_created}'` (`session_created` is epoch seconds); the 2s mirror clock does not. A session is a project row when its path is this session's cwd or a directory under it (`/private/tmp` and `/private/var` fold to `/tmp` and `/var`; a trailing slash is stripped; an empty path is not a row). Worker sessions are excluded with the same `-<name>` rule as `hasSession`, over `Scan.visible`. The title is `workers v0.9.0 · tmux N · 內部 M · 專案 K` (zeros shown; the hint still drops from the right, and when title plus buttons would exceed the row — 69 cells at 60 columns — the `workers vX ·` prefix goes and the counts stay). A project row is the session name, 專案, and age from `session_created`. Selecting it mirrors that one pane through the existing single-flight path, `tmux capture-pane -p -J -t =<name>:` (`=` makes tmux match the name exactly; a bare `-t hg` prefix-matches `hg-android` once `hg` is gone). `peek` of a current project row returns the same untrusted `<worker-pane>` fence; any other name is refused. `tell`, `stop`, and `keys` refuse a project row with `read-only project session`. Written by a cursor worker (Grok 4.7 model); reviewed by the commander (Opus 5.5), who made the pane target exact and kept the bar inside 60 columns. Mod tests 156 pass.

## 0.8.0

- `mods/tmux-agent` 0.8.0 — the panel command is `/workers` (no `/tmux` alias). The title is `workers v0.8.0 · tmux N · 內部 M`: `tmux N` counts panel rows that have no terminal result (`success` / `failed` / `blocked` / `needs-input`), and `內部 M` counts `$.agent.list()` entries with `status === 'running'` (teammates included), read on the 2s clock only while the panel is open. `list()` rejecting shows `內部 ?` and logs once. Title and hint width count CJK/fullwidth characters as 2 cells and `·` as 2, so the bar does not run past `[ hide ]`. Zeros are shown. design opinions from codex, agy and cursor; decided and reviewed by the commander (Opus 5.5).
- The collector heartbeat runs on its own 10s clock. Before, it rode `reconcileOnce`, which joins an in-flight pass, so one pass slower than 90s stopped the beat and another session in the same repo adopted this live session's workers and took their delivery (observed 2026-09-26: five workers re-owned by an idle session). A paused collector still stops beating on purpose. Reply strings say `workers panel`. Mod tests 152 pass; the new heartbeat test fails with the old wiring.
- An orphan whose current episode is already acknowledged (by any session) is not claimed: it has nothing left to deliver, and claiming it only moved `owner` away from the session that dispatched it (the five above were all delivered). A `tell` starts a new episode, which is claimable again. Mod tests 153 pass; the new test fails without the guard.

## v0.46.14 - 2026-10-20

## v0.46.0 - 2026-10-09

## v0.45.0 - 2026-10-03

## v0.44.6 - 2026-10-03

- `agent-tmux status --json`: `last_change_at` / `idle_seconds` no longer count what a CLI redraws below its composer line — claude's statusline, cursor's usage countdown and `git:(main ↑1)`, codex's context meter. Live 2026-09-26 cursor's footer reset the idle clock every hour and on every commit in the worker's repo, so a delivered worker never sat idle 30 min and the mod's auto-stop (Q-1, 2026-09-25) never fired: finished workers piled up in `tmux ls` since 12:48. The hash now covers the pane down to and including the composer line (output above it and typing into it still count), found with the same rules as the prompt area (`PROMPT_BOUNDARY_AWK`, one copy), and only when that line is among the last 12 non-empty lines; otherwise the whole pane, as before. `test-liveness-smoke` gains three cases (a footer-only redraw stays idle; a change above the composer is activity; a `> ` quote high in the output is not a composer), 39 pass; the footer case fails with the whole-pane hash put back. Expect every worker's idle clock to restart once after the update (new hash).

- `tmux-agent-commander assign` starts that session's collector from the tmux server (`run-shell -b`), so a CLI shell tool cannot reap it when the call returns. `collect` owns the pid file (a live pid that is not this process exits quietly; the file is removed on exit) and `start` no longer writes it. A session name that matches no known cli prints one hint and `assign` still exits 0. Live 2026-09-26: a codex CLI ran the commander from its pane; `nohup sleep 300 &` did not survive the tool call, and `(nohup tmux-agent-commander collect ... &)` was gone minutes later, while a foreground collector did deliver the worker result into the pane.

- `mods/tmux-agent/README.md` permission table matches the 0.7.14 pin again: `env.get` reads four names (adds `PATH`), `fs.exists` probes `PATH` dirs and the plugin/skill install paths for `agent-tmux` (existence only), `agent.spawn` is listed as the second hook that touches another tool, and a "它不做的事" line states no `http.fetch`, no credential or history reads, no env writes — the gaps a 2026-09-22 Pluto Security report says Function Hooks users cannot see from the install screen.

- `tmux-agent-commander panel <session>` prints one line of workers that session owns, newest first so a cut line keeps current work: running `▶`, a terminal result as `✓ success` or `✗ <status>`, then the three newest `dispatch.delivered.json` rows as `✓ delivered`. `start` installs that line on the session only (`status 2`, `status-format[1]`, `status-interval 2`); `--no-panel` skips it. A split pane is not used, because agent-tmux sends to the session's active pane and a focused split pane would take the delivery. `--width N` drops whole entries from the end and appends `+N more`. Written by a grok 4.7 worker; reviewed by the commander (Opus 5.5), who removed two one-line owner wrappers and added a smoke case that pins the commander's session name to `agent-tmux start --dry-run`.

- `tmux-agent-commander` — codex, agy, and cursor can command tmux workers. Claude Code already wakes itself from `mods/tmux-agent`; the other CLIs had no collector, so a finished worker sat until someone harvested it. `start` runs `agent-tmux <cli> start --exact` and a detached collector; `assign` (from inside that pane) writes `dispatch.json` with `owner` set to the tmux session name before `assign --detach`; the collector heartbeats `<state>/.collector-<owner>` every 10s and sends each terminal `result.json` into the commander pane once. A fresh heartbeat keeps the Claude mod from adopting the worker; after 90s with no beat it adopts as before — the repo's top commander sees every worker (asked 2026-09-26). Each `assign` gets a fresh directory (`<worker>-<4 chars>`, as the mod does), so a reused name never hands the last run's `result.json` over before `assign` resets it; a delivered record is renamed `dispatch.delivered.json`, so a Claude session that adopts after this commander ends never re-delivers it. Written by a grok 4.7 worker from a spec; reviewed by the commander (Opus 5.5), who fixed those two spec gaps, a leaked prompt temp file, and one always-true assertion. `scripts/test-commander-smoke` 40 pass.

- `agent-tmux`: a browser sign-in screen (`Approve in your browser to finish signing in` … `Waiting for approval...`) is `login_prompt`, not `approval_prompt`, and a login-blocked `assign` says to sign in to the CLI once by hand instead of "answer it yourself if you trust it (keys)". Live 2026-09-25: grok 1.0.41, never signed in on this machine, drew that screen in a fresh dir and assign told the reader to press keys. `test-hook-trust-status-smoke` 42 pass (41/1 on the old wrapper). grok's workspace-trust screen, if it has one, stays UNCONFIRMED until grok is signed in.

- `agent-tmux send` / `send-wait` (and the mod's `tell`, which calls `send --prompt-file`) deliver a multi-line message as a file under file-ref delivery, the claude family's default: the text goes to `<agent dir>/send-<time>-<pid>.md` and the CLI gets one typed line naming it. Live 2026-09-25: a real claude worker answered a pasted 5-line `send` with "this message is only pasted content — shall I do it?" and wrote nothing; after the change it wrote `two.txt` (`send`) and `three.txt` (`send-wait`). The `send.multiline` audit event keeps the message's own bytes and sha and adds `delivery`. A profile's `prompt_delivery=paste` keeps pasting.
- `send-wait` matches a nonce line with the CLI's layout removed (indent, a leading `⏺ • ●` bullet): claude drew `⏺ reply` then `  MARK-58b923`, and send-wait timed out on an exact-line compare while the nonce sat on screen. `test-marker-nonce-smoke` 19 pass (18/1 on the old wrapper).

- `mods/tmux-agent` 0.7.14 — installing the mod is the whole setup: when `agent-tmux` is not on `PATH`, every call the mod makes runs the copy in the marketplace checkout the mod came from (`~/.claude/plugins/marketplaces/tmux-agent-tools/skills/tmux-agent-tools/scripts/agent-tmux`), then an `npx skills` install (`~/.agents/skills/tmux-agent-tools/scripts/agent-tmux`), and logs once which. `PATH` still wins, so a developer's checkout is used as before. Found nowhere, `assign` is denied before anything is written, naming where it looked — the model reads that and can fix it; before, it launched a detached shell that failed later in `mod-assign.log`. One seam: `host.run` swaps argv[0], plus the `assign` launch line. README drops the install-bin checklist added in 0.7.13 (asked 2026-09-26: "think how people use it", "find the plugin or skill yourself"). Permission pin: env reads add `PATH`. Mod tests 148 pass (two new: marketplace copy used off PATH; deny when missing).
  From the Opus 5.5 review of 0.7.13–0.7.14 (verdict: push; three Low findings, all fixed here): the panel's "See it whole" line names the binary the mod runs, not a bare `agent-tmux` that does not resolve off PATH; that line, "+N more" and "Band too short to mirror" truncate instead of wrapping — a wrapped line is a row the height budget never counted (width 80 and a 45-character worker name drew maxRows + 1 and disarmed the digits); the found binary is kept per environment (HOME + PATH), not per host, so both hosts of a session share it and the fallback is logged once, as documented.
  0.7.12's `panel` tool proven live 2026-09-26 on 0.7.12: after the `reload` tool ran `/reload-plugins`, `panel close` answered `tmux panel closed.` (the reload had reopened it), `panel` answered `tmux panel opened above the prompt (0 worker row(s)).`, and a second `panel` answered `tmux panel is already open.`

- `mods/tmux-agent` 0.7.13 — panel and docs from a review round with teammates (2026-09-26: a grok 4.7 worker on the panel, an agy worker on the tool texts, the Grok Bot "NOVA 替身 w39" on the README; those are suggestions, not a review gate — the diff was reviewed by a fresh Opus 5.5 agent together with 0.7.14). Panel: goal lines under worker rows are drawn only when every worker fits with its goal; before, each worker took two rows and a 13-row band listed half the fleet, then "+N more". The header hint drops whole pieces from the right instead of slicing (at 72 columns it ended "· /tmux stop <"). Row labels put the state and elapsed time before the repo, so a narrow band cuts the repo first. A delivered row's dot is `✓` (finished and delivered were both a cyan `●`). The selected worker's "See it whole" line names a real command, `agent-tmux <profile> attach <name>`, not `tmux attach -t <session>` with a placeholder. The tell field says `send` beside it while focused. README: a check after install (`which agent-tmux && tmux -V`, the hooks variable, the `assign` tool and `/tmux` visible), the tool table lists peek, keys, panel and reload, and a paused collector's recovery is `peek` then Read of `result.json` — the old text sent the model to a Bash `agent-tmux … result` the mod's own gate denies; `skills/using-tmux-agent-tools` says the same. Mod tests 146 pass (the 13-row test now uses fourteen workers to keep its overflow case; eight fit without goal lines).

- `mods/tmux-agent` 0.7.12 — new tool `panel` (`action`: `open`, the default, or `close`): the model opens or closes the `/tmux` panel itself, through the same `openPanel` a typed `/tmux` runs, so it is recorded for reopen after a reload too. Before this, a model that wanted the panel shown had to ask the person to type `/tmux` (2026-09-26: it took two tries of sending `/tmux` from the web client). Answers say already open/closed instead of toggling. Mod tests 146 pass; permission pin updated for the new hook.
  Same release, model-facing texts that sent the model into the mod's own Bash gate (review by an agy worker, 2026-09-26): with no collector, `assign` and `tell` said "Harvest yourself: agent-tmux … result wait-required", a Bash call the gate denies; they now say to check with `peek` and read `<state dir>/result.json` with the Read tool. A failed `stop` said to run `agent-tmux … stop` (also denied); it now points at `stop` with `all: true`, which still finds the dropped worker (the dispatch record stays). `assign`'s `name` says a 4-character suffix is added and later calls take the returned name; `tell`'s unknown-name deny no longer says "check /tmux", a command the model cannot run.

- `mods/tmux-agent` 0.7.11 — orphan claims log one line per session claimed from (`claimed 7 worker(s) from session X (no heartbeat for 90s): "a", "b", … and 2 more`), not one line per worker. Live 2026-09-26: after a reload, 40 lines `claimed "<name>" from session 94c9a8c7…` filled the transcript. Cause: the process started as session 94c9a8c7 and then resumed transcript 5f8e7fac (`CLAUDE_CODE_SESSION_ID`); the module kept the first `$.session.id()` until the reload, the reload read the new one, and the old id's records were orphans 90 s later. The claim itself is right (that session id ended; acks are read across every session's key, so nothing is delivered twice). A panel opened under the old id is not reopened by the first reload after such a switch. Mod tests 145 pass.

- `mods/tmux-agent` 0.7.10 — a reload no longer loses the panel: `/reload-plugins` re-runs the module, so the open `/tmux` band closed with it (asked 2026-09-26). Opening the panel records this session in the store key `tmux-agent.panel` (closing removes it, other sessions' entries stay, at most 20); `session.start`, which fires again after a reload, reopens it through the same code `/tmux` runs. That code is now one closure, `openPanel`: a plugin's own `$.command.run({ command: 'tmux' })` skips its own command hook (the test kit ran it straight to the hooks beneath), so replaying `/tmux` could not work. Selection and mirror are not restored. Mod tests 144 pass (the reopen test failed before the change). Live 2026-09-26 on 0.7.11: `/tmux` opened the panel (store `tmux-agent.panel` = this session), the `reload` tool ran `/reload-plugins`, and the next `/tmux` answered `tmux panel closed.` — the panel was open again after the reload.

- `mods/tmux-agent` 0.7.9 — new tool `reload`: queues `/reload-plugins` (via `$.command.run`, on a timer, since the call rejects inside the turn's own tool call) for when the turn ends, so an update installed with `claude plugin update` takes effect without the person typing it. Live 2026-09-25: the tool answered at 18:51:44Z and `/reload-plugins` ran at 18:51:54Z, right after the turn ended (`Reloaded: 15 plugins · 28 skills …`), with no one typing it. Also: a `launch-failed` notice whose failed step is `confirm-processing` now says the brief was sent, the step is judged from the pane, the worker may be working, and to peek before dispatching again (a later result is still delivered). Live 2026-09-25: a cursor reviewer reading 22k tokens was reported launch-failed. Mod tests 141 pass (140/1 without the change).

- `agent-tmux stop` writes a `wrapper.stop` audit event (name, session, whether a session was killed, the caller's command). Before, a stopped worker and one killed from outside looked the same in `audit.jsonl`, so a vanished session could not be traced (live 2026-09-25: `live-claude-ref-kgst`, cause still UNCONFIRMED — its result has no `terminal_reason`, so it was not closed by `stop`). `test-audit-smoke` 21 pass (19/2 on the old wrapper).

- `run-all-smokes` runs every smoke on a tmux server of its own (`TMUX_TMPDIR` temp dir, `$TMUX` unset, `kill-server` of that server on exit). On the operator's server the suite opened 100+ sessions (`claude-cli-live-claude`, `claude-cli-a-claude-a`, …) beside real workers, where a matching name was killed and leftovers such as `stuckclaude-cli-deliver-stuck` showed in `/tmux`. Proof: a `session-closed` hook on the real server logged 0 closes during a full run (72 PASS), versus 100+ before. A smoke run by itself, outside `run-all-smokes`, still uses the caller's server.

- `agent-tmux` — six fixes from live runs (2026-09-25). **Workspace trust is answered**: a trust-this-folder dialog whose selected option says yes/trust (codex `› 1. Trust and continue`, agy `> Yes, I trust this folder`, claude `❯ 1. Yes, proceed`) gets one Enter from `assign`, at most twice, then the brief is sent; every other dialog still fails the send with `the brief was NOT sent` (user policy: a worker dispatched to a dir trusts it). Live: codex and agy in never-trusted dirs, rc=0. **claude gets the brief as one typed line**: claude read a long pasted brief as the user's pasted data and answered "this message is only pasted content" without acting; the claude family now defaults to `file-ref` (a profile's `prompt_delivery` still wins). Live: 3/3 real claude runs read `prompt.md` and finished. **A finished turn confirms**: a new `✻ <Verb> for Ns` / `─ Worked for` line since the send is processing, so a 9 s answer between two looks is no longer resent; the verb may be non-ASCII (`✻ Sautéed for 7s` missed an `[a-z]+` match live and the brief ran twice). Live: 2/2 short claude turns confirmed this way, one prompt each in the transcript. **cursor's climbing token count confirms**: `⠘⠣ Running  9.63k tokens` or `⠘⠤ Reading  22.29k tokens` (the verb follows the tool) moves like a counter (a working cursor worker read as launch-failed and its brief queued twice). Smoke-proven; live on cursor UNCONFIRMED (cursor quota paused). **One look window per paste**: once a marker look has waited 10 s, the paste's other marker gets one look; a send with two unseen markers went from 23 s to 12 s (each new paste starts a fresh window). **No composer, last 20 lines**: with no composer on screen the dialog scan reads the last 20 non-empty lines, not the whole pane, so text echoed high above a booting TUI is not a dialog. **A caller with no UTF-8 locale gets one**: the pane scans match `✻ ❯ → ⠘` inside bracket classes, which the C locale reads as bytes, so under launchd, cron or `env -i` every dialog, counter and finished-turn check saw nothing; the wrapper now sets `LC_ALL=C.UTF-8` when `locale charmap` is not UTF-8 (the finished-turn case runs under `LC_ALL=C` and fails 3 checks without it). Tests: `test-assign-dialog-smoke` 58 pass (new cases fail on the old wrapper: trust/other-dialog, send window, finished turn, cursor counter), `test-hook-trust-status-smoke` 41 pass (the no-composer case fails on the old wrapper), full `run-all-smokes` 71 PASS + 1 FLAKY-PASS (`test-send-multiline-smoke`: send-lock contention, exit 75, passed on retry 22/0).

- `mods/tmux-agent` 0.7.8 — **bug 8, a delivered tell answered "no tool.call hook answered"**: `tell` gave the wrapper's `send` 8 s, but a send to a CLI that folds the paste (claude) waits up to 10 s for each of its two injected instructions and took 22.6 s live. At 8 s `process.run` killed the wrapper after the paste and rejected, the hook threw, and the caller read an error for a message that had arrived. The send now gets 60 s (the wrapper's 30 s lock wait plus the paste and its looks), and a send cut off at that deadline still records the new episode and answers "the message may have arrived — peek before telling it again". Live: a headless session with the 0.7.8 mod told a real claude worker; the worker wrote its answer 10 s in, the send finished 22 s in, and `tell` answered `sent to …`. Tests: 140 pass (the new case fails on 0.7.7).

- `mods/tmux-agent` 0.7.7 + `agent-tmux` — six defects from the live five-CLI e2e on 0.7.6 (2026-09-25). **A, a stop's ack was lost**: `prompt.submit` resolves at the turn boundary, so a delivery that read this session's ack list at 14:34 wrote it back at 14:35:32 — over the acks two `stop`s had written in between (e2e-gate at 14:34:57, e2e-claude at 14:35:14); both stopped workers were later notified `launch-failed` and `exited`. Every write of the session's own key now goes through one per-activation chain that re-reads the key at write time (`updateAcks`), and a pass prunes only the ids it decided to prune, so an ack written since its read stays. **B, a trust dialog ate the brief**: `assign` checked the pane once before sending; claude, claude-fable-gate and agy on never-trusted dirs drew the workspace-trust dialog a moment later and it took the paste (claude's first half). The pane must now sit unchanged for 3 s with no dialog before the send (looked at for at most 10 s, dialogs checked on every look); a dialog fails `send` with `the brief was NOT sent` and is never answered by the wrapper — the caller peeks, answers with `keys`, and sends the brief again. **C, a false UNCONFIRMED on every paste assign**: the result-path and scope-guard markers were looked for right after the paste, while the composer still held it, and cursor-agent shows `[Pasted text #1 +24 lines]` in its transcript too, so the text never reaches the pane (and a generic family was distrusted outright). `assign` now judges both after confirm-processing: a submitted placeholder that covers every line of the payload proves the whole paste arrived, for any family; otherwise the marker text as before, and the warning stays. **D**: a launch-failed notice is the `failed_step` and `diagnostic` of the log's trailing JSON block plus the log path (the last 5 lines when there is no block), not up to 12,000 chars of `mod-assign.log`. **E**: `assign`'s `brief` parameter has a description (GOAL/ACCEPTANCE/REPORT; the wrapper adds the result path and scope lines). **F, auto-stop** (user decision Q-1): a worker whose terminal result was delivered to this session and that had no tell for 30 min — counted from the latest of dispatch/tell, the result's `finished_at` and this activation's delivery — is stopped on a quiet tick through the `stop` path (acked, off the panel) with one log/toast line; never another session's worker, one without a terminal result.json (mid-episode), one without a pane, on the startup pass, or more than one per tick. Tests: 4 engine tests (`live e2e of 0.7.6`, 137 pass), new `test-assign-dialog-smoke` (17 pass); 12 mod mutations and 5 wrapper mutations all killed. `run-all-smokes` allows 240 s per smoke: `test-dispatch-delivery-smoke` took 166 s before the pre-send look and about 178 s after it. Review follow-ups, still 0.7.7: the pre-send look window re-anchors when a startup screen clears, so a long "verifying your account" no longer sends the brief with zero settle; auto-stop reads `status --json` and does not stop a pane idle for less than 30 min, a running/busy worker, or a worker whose status read failed; a folded paste is whole only when M is at least the payload's line count (newlines + 1); a brief section may be a markdown heading or bold (`# GOAL`, `**GOAL**`). Three more from live runs, still 0.7.7: **5, an update menu took the brief**: codex 0.156.1 drew `Update available · … › 1. Update now (runs … curl … | sh) 2. Skip` at boot and the send's Enter ran the installer (the CLI updated itself and exited). A screen with an update word and a way to skip it is now `blocked_reason: update_prompt`, a hard dialog everywhere the others are (`send`, `start`, the assign pre-send look, `confirmation_detected`): the brief is not sent, no key is pressed, and the diagnostic says to update or skip that CLI by hand. **6, a working worker called launch-failed and sent the brief twice**: confirm-processing read the busy and idle signals only after the brief's first line showed in the pane, and codex 0.157.0 showed a one-line queue preview of the injected first line while claude folded the paste, so neither ever matched. An elapsed counter on screen (`● Orbiting… (27s ·`, `• Working (3m 01s •`) that moves between two looks now confirms for every CLI family, and a confirm that fails while a counter is on screen fails without the resend. **7, dialog words in a worker's answer read as a dialog**: the dialog/startup scan started at the last `›` line only, so a cursor (`→`) or claude (`❯`) pane was scanned whole and an idle worker whose report quoted "Verifying your account" was `startup_pending` for good (`tell` refused). The scan now starts at the last composer line of any of those glyphs; a numbered menu line (`› 1. …`) is a dialog's cursor, not a boundary. Tests: `test-assign-dialog-smoke` (39 pass: update menu; moving counter, codex and claude shapes; frozen counter, no resend), `test-hook-trust-status-smoke` (40 pass: quoted dialog words, send goes through). **8, a still pane is not a ready CLI**: cursor-agent drew nothing under the launcher header for over 3 s while it booted, so the pre-send look sent the brief; the tty echoed it above the Cursor banner, the TUI kept it unsubmitted in its composer, and the echoed words ("trust this folder") read as `permission_prompt`. `assign` now also needs a line drawn below the launcher header before the send, and fails after `AGENT_TMUX_START_READY_TIMEOUT` (45 s) with `CLI drew nothing`. Live: cursor-agent passed twice with that brief; claude, agy and codex were not slowed (the gate held claude for one look; agy and codex still refuse at their trust dialogs). Tests: `test-assign-dialog-smoke` (42 pass; the silent-boot case fails 2 checks on the old wrapper).

- `mods/tmux-agent` 0.7.6 — fixes the cursor opus review of 0.7.5 (`d20cdcc`, pushed; `VERDICT: PASS` with N-1..N-4). **N-1** a status probe that timed out with its full 3 s window is now recorded in `probedAt`; before, only answered probes were, so a worker whose `status` always hung sorted first every sweep and took 3 of the 4 s budget. A probe cut short by what was left of the budget still does not count. **N-2** `/tmux stop` and `/tmux tell` take a name only: row numbers move with every refresh, and the render-time `drawn` snapshot only closed the millisecond gap, not the seconds between reading the panel and pressing Enter. A number answers `row N is "<name>" right now — stop takes a name` and stops nothing; `drawn` is removed, and the usage, compact-band and command-list texts no longer teach `stop N`. **N-3** a press inside the 0.4 s repeat beat slides the armed window's start, so a held `x` never confirms a stop (a key repeat at 375 ms then 405 ms used to). **N-4** the mirror draws at most the rows this render has for it (a capture sized by an earlier, taller render overflowed `maxRows` for one mirror clock and disarmed the digits), and the empty-list line counts toward the budget (`maxRows` 1 drew 2 rows). The cursor fable review of `95f32f0` (`VERDICT: PASS`, three P3) is fixed too: the mirror's no-room guard now has a test that fails without it (a 4-row band drew 5), the collector-down line is cut to one row instead of wrapping past the budget, and the missing-message reply says `/tmux tell <name> <text>`.

- `mods/tmux-agent` 0.7.5 + `agent-tmux` — fixes the astra review of 0.7.4 (`VERDICT: BLOCK`, six findings plus four pre-existing) and its re-reviews of the fix (`VERDICT: BLOCK`, N1–N6, then A1–A4). **Commit evidence**: a `commit` that is not a string (`{"toString":null}` threw inside `String()` and the whole success was never delivered) or is `''` is delivered once as `NOT verified`; the sha must be a `commit` object (`git cat-file -t`; an annotated tag id resolved `^{commit}` and passed as "verified"), and descend from the dispatch base — `assign` and every `tell` record `base` (`git rev-parse HEAD` of `dir`, read before the worker starts) and the claim must satisfy `merge-base --is-ancestor <base> <sha>` with `sha ≠ base`, so a commit older than the dispatch no longer passes (an ancestry check, not proof of authorship: a descendant already on another branch passes too). A base `git rev-parse HEAD` could not give is logged with the reason. No base (not a repo, or a pre-0.7.5 record) says `commit object exists; no dispatch base recorded`. All commit checks of one pass share a 4 s budget; what does not fit — including a claim whose `cat-file` fit and whose `merge-base` did not — waits for the next tick instead of being delivered as `NOT verified` and acked for good (20 × 2 s could hold a tick for 40 s). A git call is a failure only when it had its full 2 s; one cut short by the budget is deferred. One pass's result reads and commit checks share a 4 s budget (the stall sweep's 4 s follows, inside the engine's 10 s hook budget); a pass starts where the last one stopped, and that first worker is exempt — its read and both git calls always run — so every pass settles at least one claim and a slow repo is reported, never deferred forever (a budget spent by reads left the ancestry call 1900 ms every pass). Any other check starts only when all its calls fit what is left, so none is cut short; a deferred claim and the unread tail wait for the next tick. Results arrive within a bounded number of ticks, not the same tick (20 workers × 400 ms reads held one pass for 12 s). A worker read as terminal clears its earlier stalled/needs-input observation. A worker whose terminal result waits on that budget is not handed to the stall sweep (four finished workers with a stale banner woke the lead with "no result will arrive"). **Launch-failed is provisional**: the notice is acked as `<name>@<since>#launch`, so a real result of the same episode — the CLI took the brief without showing it, as claude-fable-gate did from its session picker on 2026-09-24 — is still delivered once, and a terminal result outranks the receipt in `collect` and the panel. **Stalls**: `agent-tmux status --json` now reports `blocked_reason: quota_exhausted | login_required` with `blocked_evidence` (the line) and a diagnostic, read from the pane's last 10 non-empty lines (the live codex banner `■ You’ve hit your usage limit` sits above `›`, outside the prompt area, so status answered `null` all night). Only the CLI's own error block counts: a line that starts at column 0 as one (`■`, `⚠ Individual quota reached`, `Error:`/`API Error:` with the colon) or claude's `⎿  API Error:…`, with no newer output line (`•`, `⏺`, `⎿`, `└`, `✔`, "Worked for") after it — a quoted "invalid api key", prose opening with "Error handling…" or "API Error handling…", a tool's output (under `⎿`/`└` or indented beneath), and a banner the worker resumed past are not blockers; `Error: rate limit exceeded` is `quota_exhausted`; an error printed after an echoed `› prompt` is still seen. New `test-runtime-blocker-status-smoke` (23 pass, including astra's seven counterexamples and a claude tool-output pane — claude/agy/cursor shapes UNCONFIRMED). The mod drops its own `BLOCKER_RE` (it matched "Implemented rate limit handling" and missed "invalid api key") and reads the wrapper's reason: after 2 min unchanged it marks the worker `stalled` and **wakes the session once per episode**, worded "looks stopped by their CLI — peek before waiting" since one line of pane text is the evidence — two codex workers sat on a usage limit for an hour while the lead waited. "Once" is what the session accepted: a refused wake is retried next tick and given up on (logged) after 3; an idle reset does not re-announce; the notice set is in memory, so a reload or an adopting collector may say it once more. A dialog reason clears the episode's stall so panel, log and `$.tmux.stalled()` agree. **assign never confirms an unsent paste**: when the pane's last prompt-glyph line is a paste placeholder (`→ [Pasted text #1 +25 lines]`, `[Pasted Content …]`), the composer still holds the brief — assign presses Enter at most twice, 10 s apart, and otherwise fails `confirm-processing` with "still sitting unsent in the composer" instead of a false `assigned:true` (2026-09-25: a cursor worker's brief sat unsent after the composer nudge, whose own redraw read as activity); new cases in `test-dispatch-delivery-smoke` (32 pass). **Result validation**: `result --validate` now checks `commit` (exactly 40 lowercase hex characters, or omit; `null` in the file is invalid, readers still tolerate it). The length is checked on its own: jq's `$` matched before a final newline, so 40 hex + LF passed; both schemas state `minLength`/`maxLength` 40. **Tests**: the budget test exercises the budget seam directly (another session's key over 3 MiB) instead of scanning 65k directories — it ran at the 5 s timeout on 0.7.4 and its baseline (22 ms now). A peer's key is deleted only when no episode it names — `#launch` acks included — is on disk (a peer deleted a live `#launch` ack). Astra's eleven review cases are regression tests (111 pass). A finished row's clock stops at its result. **Cursor (Opus 5.5) review of 4d0af09** (`VERDICT: PASS`, O1–O8): the phrase table gains the real stop strings found in this machine's claude transcripts and the CLI binaries — claude `You've hit your session/weekly limit · resets …` and `Credit balance is too low` (under `⎿`, the text right after the glyph; any other `⎿` line is a tool's), codex `access token could not be refreshed` (`login_required`), agy `exhausted your quota`, grok `hit your free usage limit` — and a column-0 `⚠` line counts only with a quota phrase (an MCP auth warning is not a stop); smoke 30 pass. The stall sweep's cursor moves past what it probed, not the whole window, so a slow head no longer hides the tail. After its notice a launch-failed worker is watched like any other: gone → delivered `exited` and closed (a bad profile name no longer stays outstanding forever), alive → probed. A first payload block too large to fit alone is sent without its summary instead of silently stopping every later delivery. A base that is not 40-hex never reaches git argv (tested). README states the SHA-256 limit and that `base` sits in a worker-writable file (116 pass). The panel's header is a cyan title bar, so the band reads as its own region rather than the session's output (a background, not a border: a border would take two of the band's rows from the mirror). **Panel UX, from a live probe on 2026-09-25**: `[ stop ]` asks twice — the first press (or `x`) arms it for 5 s as `[ stop <name>? press again ]`, only a second press stops (one stray `x` with the band focused on `[ refresh ]` stopped a worker). Every control has a typed form that needs no hotkey: `/tmux N` selects row N, `/tmux stop N|name`, `/tmux tell N|name <text>`, `/tmux hide` — letter keys press only while the band is focused, and `ctrl+x tab` did nothing in Warp. `[ close ]` is `[ hide ]`, at the far end of the header, clear of the engine's `[-]` (which covered it). The tree is counted row by row so it stays inside `maxRows` and the digits stay armed: a selected row's summary is one line (a wrapping summary took up to six rows counted as one), a fleet longer than the band is cut with `+N more`, goals show in the overview only, and a selection gives the list's room to the mirror's floor first (a 13-row band printed "needs 15" with two workers and "needs 18" with eight; the mirror never showed). Tests: armed-stop expiry, 13-row band with eight workers, two workers mirrored, the subcommands (120 pass). **Astra review of 34e2a1e** (`VERDICT: PASS`, four P2): the stall sweep probes the longest-unprobed worker first, by identity — a cursor over positions skipped four of eight workers forever, because each tick's collect pass hands over a different subset; `exited` is acked as `<name>@<since>#exited`, which closes the notice and takes the row off `/tmux` and `outstanding()` but not the episode, so a result that lands after the pane went is still delivered once; a band too small for one row and its controls draws the title bar and the typed-command hint instead of overflowing (maxRows 3 drew 4); the 4 s + 4 s split is documented as the normal-case budget, not a hard 10 s bound (the pass's first worker is exempt — a hard cap would bring back the starvation A1 fixed). **Cursor review of 34e2a1e** (`VERDICT: PASS`, three P2): only an answered probe counts as probed, so one cut short by the sweep's budget is first next time (the seventh of seven 600 ms probes was cut every tick and never answered); a selected worker that leaves the list clears the selection (the stale one drew a "too short" line past `maxRows`); `/tmux stop N` and `tell N` resolve N against the rows as last drawn, and a hidden panel takes names only (`stop 2` had ended the worker a refresh moved into row 2); `/tmux tell` keeps the message's newlines and indentation; presses on `[ stop ]` closer than 400 ms are a held key repeating, not a confirmation; the hint is clipped so `[ hide ]` clears `[-]` at any width. README notes that `tell` can take up to 15 s (git base, init, send) inside a 10 s hook budget. 128 pass. Docs: README, types, SKILL.md, contracts.md, schemas, using-tmux-agent-tools.

- `mods/tmux-agent` 0.7.4 — completion evidence bound to a commit sha (W39-19). A `success` result may carry `commit` (full 40-hex sha, top-level or under `.body`); before delivering, the collector runs `git -C <dir> cat-file -e <sha>^{commit}` in the worker's dir. Verified → the status line reads `success — commit <sha12> verified`. Missing commit, a non-40-hex value (rejected before it reaches argv), or a git that does not run → still delivered, never swallowed, as `success claimed, commit <sha> NOT verified: <reason>`. No `commit` (read-only and review workers) → unchanged text, no git call. The dispatch records no base or branch, so reachability from HEAD is not checked. `commit` is added to `result-status-summary.schema.json` (both copies; the schema is `additionalProperties:false`, so `result validate` rejected it before), the injected `RESULT_SCHEMA_LINE`, the mod's `tell` report line, SKILL.md, contracts.md and README. Tests: verified, nonexistent sha, malformed sha, no sha, `commit: null` (82 pass; same pre-existing budget-test timeout).

- `mods/tmux-agent` 0.7.3 — a quiet pane is not a stuck worker (W39-20). A live worker whose pane was unchanged for 15 min was logged `stalled, not working` and drawn `stalled` from silence alone, though a worker thinking or waiting on a long build is quiet too. Now the notice states only the observation — `pane unchanged for N min; not confirmed stuck. Last lines: …` — with the pane's last 3 non-empty lines (≤300 chars) as evidence, and the row reads `running · idle Nm`. The row turns `stalled` (and the log quotes the line) only when the tail shows a blocker: quota reached/exceeded, usage/rate limit, out of credits, not logged in/authenticated, or an `error` word — the quota/login rows of agent-tmux's `launch_blocker_for_text` plus the observed `⚠ Individual quota reached`. Dialogs are unchanged (still `needs-input` via `blocked_reason`). The tail is the `last_capture_lines` the same `status --json` probe already returns, so no extra capture and the sweep budgets are untouched. `$.tmux.stalled()` keeps listing idle workers and gains `evidence?` on confirmed ones. Tests: the idle case now asserts `not confirmed stuck` + the tail; new quota-tail case (stalled) and panel case (`running · idle 30m`, not stalled) (77 pass; the pre-existing 65k-record budget test times out at 5s on this machine, unchanged).

- `mods/tmux-agent` 0.7.2 — the panel title prints the mod version (`tmux workers v0.7.2`). Observed 2026-09-18: a session ran `/reload-plugins` after the 0.7.1 update and its panel still showed the 0.7.0 bug, while a later reload did pick up 0.7.2 — with nothing on screen naming the code that drew the panel, the two cases could not be told apart. `test-version-sync-smoke` holds `MOD_VERSION` to the mod manifest (8 checks).

- `mods/tmux-agent` 0.7.1 — a `tmux ls` that answers `no server running` (exit 1) empties the panel. `liveSessions` read every non-zero exit as "tmux too slow" and kept the last answered fleet, so once the whole tmux server was gone a delivered teammate stayed listed as `done — tell it more, or stop it` forever, and [refresh] walked the same branch (observed 2026-09-18 16:3x: `smcs2084-design-review-hmqq` on the panel with `tmux ls` empty). `process.run` rejects on timeout and resolves with any exit code once tmux exits, so now only a rejection keeps the last fleet; a resolved run is the truth, exit 1 = empty fleet. `stop --all` and the panel share the probe. Tests: the old "exit 1 keeps the fleet" case is replaced by a rejection case plus a new "exit 1 empties the panel" case (76 pass; the new case fails on 0.7.0).

- **Removed** the `claude-tmux` / `codex-tmux` / `agy-tmux` shims (deprecated since v0.35, removal announced for v0.39) and the Homebrew formula (`Formula/`, unused). Spell `agent-tmux <cli> <command>`; install with `skills/tmux-agent-tools/scripts/install-bin`. CI and the release workflow lint and self-test `agent-tmux` directly; the smokes drive the engine through `codex_tmux()` / `claude_tmux()` functions instead of the shim files. `tmux-agent-sessions` prints `agent-tmux <cli>` as the wrapper name.

## v0.41.0 - 2026-09-18

- `mods/tmux-agent` 0.7.0 — the `mode` option is gone; every session collects. `lite` (dispatch, never collect) had one remaining use, opting out of the 10s clock, and one cost: the finished result sat on disk until a person harvested it, which is the silence this mod exists to remove. With per-session acks (0.5.2) and owner-only delivery (0.6.0) several collectors never duplicate, so there is nothing left to opt out of. No `$.config.list()` read on the tick, at startup, in the panel or in the receipts any more; a leftover `pluginConfigs.tmux-agent.options.mode` in settings is ignored by the engine. Receipt text: `collector: active in this session — end the turn; …` (the `(mode full)` tag is dropped; `using-tmux-agent-tools` SKILL.md updated to match). Tests: `mode gate` (2), the lite receipt test and the hanging-config-row test are removed with the code they covered (75 pass).

- `agent-tmux start`: the initial-prompt echo proof now looks for as long as the readiness timeout (`AGENT_TMUX_START_READY_TIMEOUT`, default 45s) instead of a fixed 10s. Observed 2026-09-18: a claude peer with hooks + MCP took 44s from launch to reading its first message (06:41:13 → 06:41:57), the readiness poll saw no startup screen and pasted at once, the paste sat unread in the pty, and at 10s `start` called it swallowed, resent once, and returned `prompt_swallowed` exit 1 — while the prompt had landed. `_sentinel_landed` takes the window as an optional third argument; the two marker checks keep 10s. `test-start-readiness-smoke` new case (banner, tty echo off, reads after 18s): old wrapper reads the prompt twice and logs a resend; this one reads it once, no resend (16 pass).

- `mods/tmux-agent` 0.6.3 — `mode` defaults to `full`. A session that can dispatch but never collects hands the result back to the person (`collector: NONE — harvest yourself`), which is the gap this mod exists to close; with per-session acks (0.5.2) and owner-only delivery (0.6.0) several collectors no longer duplicate, so there is no reason left to opt in. `lite` stays as an explicit opt-out for a session that wants no 10s clock.

- `agent-tmux`: `result_path_via_prompt` now defaults to `true` for every family, claude included. The `self-test result-path-prompt` family-defaults check expects `true` for claude too (it failed on 0.6.3-era wrappers with `unexpected family defaults`). No CLI can read `$TMUX_AGENT_RESULT` from inside its tool sandbox and nothing else told a claude worker where result.json lives, so every claude-family worker dispatched with a brief that did not restate the path finished its task, answered in the pane, and left result.json `pending` forever — the tmux-agent mod's collector never delivered it (observed 2026-09-18 13:57 and 14:00, two workers). The claude exception dated from the 0.35 baseline with no channel behind it. Docs (README, SKILL.md, contracts.md, core-workflow.md, `--help`) updated.

- `mods/tmux-agent` 0.6.2 — a launch receipt older than the episode is stale. `tell` opens a new episode on a pane that is provably alive, but `launch.exit` from the failed first launch stayed and `collect` reads it before result.json, so the old `launch-failed` was delivered again and the episode's real result never was. Observed 2026-09-18 14:01: agy blocked on the workspace-trust dialog (assign exited 1, delivered once), `keys Enter` + `tell` got the task done and result.json said `success`, and the collector delivered the launch failure a second time. Now `launchFailure` ignores a receipt whose mtime is older than `dispatch.since`. Regression test: episode 5 with a receipt from episode 0 and a finished result delivers the result, not the receipt (79 pass; fails on 0.6.1).

- `mods/tmux-agent` 0.6.1 — a tmux session that does not exist YET is not `exited`. `dispatch.json` is written about a second before `agent-tmux assign` creates the session, and `status --json` answers `exists:false` (exit 0) for "not yet" exactly as for "gone"; a stall probe in that gap marked the worker exited, the next tick delivered `exited — no result` and acknowledged it, and the worker's real report (here: `launch-failed`, codex out of quota) was never delivered while its pane sat alive and off the panel. Observed 2026-09-18 13:36 on a live codex dispatch. Now the `gone` verdict waits for the launch receipt (`launch.exit`): until assign has written it, assign owns the pane and a missing session says nothing. One log line marks the transition to exited, so the next occurrence leaves a trace. Regression test: dispatch present, no receipt, `exists:false` → nothing delivered, row not exited; receipt appears → delivered once as exited (78 pass; fails on 0.6.0).

- `mods/tmux-agent` 0.6.0 — two sessions in one repo see and drive the same teammates. `/tmux`, `tell`, `stop` and `peek` now cover every worker whose `ownerCwd` is this session's cwd, whoever dispatched it (rows tagged `@<sid8>`); another repo's workers stay invisible. Delivery is still the owner's alone. Adoption of a dead owner's worker (no heartbeat for 90s) is a CLAIM: the record is rewritten with `owner = me`, `adoptedFrom = <old sid>`, nothing is delivered on that tick, and next tick only the session the record names delivers — two collectors seeing the same orphan cannot both deliver (#323). A `tell` from a non-owner moves the worker to the teller: whoever gave the latest instruction gets the answer, never both. Delivery text names `adopted from session <sid>`. Verified from disk that `--resume` keeps the session id, so a resumed session is still the owner with no wait. Tests: claim-then-deliver, second collector stands down, same-repo visibility + tell moves ownership, other-repo invisible (77 pass; 3 fail on 0.5.2).

- `mods/tmux-agent` 0.5.2 — one acknowledged-set key PER SESSION (`tmux-agent.reported.<sessionId>`), read as a union, written only by its owner. The plugin store is shared by every session and has no atomic read-modify-write, so with one shared key two collectors acknowledging in the same second had the later write drop the earlier id and that worker was delivered again. Now no session touches another's key; a dead session's key, and the pre-0.5.2 shared key, are deleted once nothing they name is on disk. Tests: own-key isolation, no re-delivery on the next tick, garbage collection of dead keys (74 pass).

- `mods/tmux-agent` 0.5.1 — the acknowledged set is pruned against every record on disk, not against the records this session owns. The store is one file per plugin, shared by every session on the machine; with `mode: full` set globally every session is a collector, and a collector in another project saw the owner's worker as "not mine", pruned its ack, and the owner re-delivered the same finished result every 10s — 131 times into one session (observed 2026-09-18). Regression test: a second collector in another cwd leaves the first one's ack alone and prunes only ids whose directory is gone.

- `agent-tmux assign` confirm-processing: the delivery proof is compared with all whitespace removed on both sides. Observed 2026-09-17: agy re-flowed the file-ref line at ~78 columns and broke it inside a path, the 40-char proof never matched, and a worker that had already read its task and run its command was reported `launch-failed — the task never reached the CLI`. Same fix in `_sentinel_landed` (start path, 2026-08-19). New: when the proof is on screen but nothing is busy and the pane has been frozen ≥10s, assign presses Enter once (logged `composer nudge`) instead of resending — observed 2026-09-17: a claude worker sat with the ref line in its composer for 294s, $0, until Enter was pressed by hand; the old path would have pasted the prompt a second time. The busy probe now asks the family's own metric (`active_spinner` for claude, `tool_active` otherwise): `--metric busy` was never a metric and answered "Unknown metric", so every confirmation had been riding on `idle <= 3` — which is how the stuck claude worker got confirmed on startup redraws. For the claude family a definite spinner `false` now forbids that idle shortcut (an idle composer holding unsent text has no spinner); the generic families keep it. The claude family's default busy pattern now knows Claude Code v2.1's markers — `● <Verb>… (Ns · …)`, the in-flight `◐ <Tool>` status cell, `esc to interrupt` — measured 2026-09-18 against a live pane where the braille-only pattern read `false` for the whole of a 60s task. The probe's boolean is read with an explicit null check, not `.value // empty`, which swallows `false`. The nudge goes through `send --key enter` (send lock, audit trail), not raw tmux. `test-dispatch-delivery-smoke` case 3 (re-flowing TUI, tty echo off) and case 4 (claude-family fake that redraws 30s then freezes with the text in its box) fail on the old wrapper — case 4 also on the first nudge version — and pass on this one.

- `mods/tmux-agent` 0.5.0 — `/tmux` panel moves from a `Pane` to the `AbovePrompt` band. Observed 2026-09-17 on two machines: the Pane docked to the right of the transcript from 110 columns (fullscreen layout) and sat inline under `CLAUDE_CODE_NO_FLICKER=0` / in tmux — and inline, none of its buttons could be pressed (clicks are only reported in the fullscreen layout; `hotkey` is honoured only in the band). The band is always above the prompt in both layouts. Rows 1–9 press on a bare digit from an empty prompt (`1: name`); `r` refresh, `x` stop, `q` close once the band is focused (`ctrl+x tab`); a `[close]` button replaces the Pane's ✕. The tree stays under the band's `maxRows` (a scrolling band disarms the digit hotkeys), so the mirror is sized from `maxRows`, not `viewport.rows`. The hook yields to a survey and nests whatever plugins below drew. No `mobile`/`desktop` surface any more: the band is terminal-only (the Pane's mobile branch was defensive, never requested). README advice to pin the panel with `NO_FLICKER=0` is withdrawn — the position no longer depends on it.

## v0.40.1 - 2026-09-17

- `mods/tmux-agent` 0.4.1 — `/tmux` panel: the rows no longer wait on `$.config.list()`. Observed in a fresh session (no reload): panel opened, then an assign, and the new row never appeared — [refresh] did nothing, the 2s clock did nothing, close-and-reopen showed it. The mode-row read was the one await inside `refresh` the rows did not need; if it never settled, `refreshing` stayed set and every later refresh returned early. The read now runs off the rows' path, and a refresh that throws is logged instead of lost. Cause not logged in the field — the regression test drives it with a mode row that never answers (old code: timed out on open).

## v0.40.0 - 2026-09-17

tmux-agent mod v0.4.0（隊友：tell／stop／peek／keys／stop all、/tmux 面板保留已交付隊友、session-id 所有權與孤兒接手、needs-input、狀態色點）；wrapper 側 preflight、prompt_delivery=file-ref、assign 一步派工、result wait-required 修正等。

### tmux-agent mod：peek／keys／stop all，交付不再截斷

- 新工具 `mcp__tmux-agent__peek(name, lines?)`：一次回傳 pane 尾巴（去 ANSI、預設 40 行、上限 200）
  加狀態（running／idle／pane gone／needs input — <blocked_reason>）。Claude 想看就叫，不輪詢。
  Bash gate 對 status／capture／probe 的拒絕文字改指向 `peek`。
- 新工具 `mcp__tmux-agent__keys(name, keys[])`：白名單鍵（Enter Escape Tab Space 方向鍵 y n）
  送進該 worker 的 tmux session，回答 trust／permission／login 對話框。不能打字；打字走 `tell`。
- 面板新狀態 `needs input — <reason>`：status 探測讀 `blocked_reason`，一出現就改標並 toast 一次。
- `stop` 加 `all: true`：停掉本專案所有還有 tmux session 的 worker（含已交付但忘了關的）。
  只掃本專案的 dispatch 紀錄，不碰別的 tmux session。
- 交付截斷修正：summary 上限 800 → 12,000 字元，截斷提示改為指名 result.json 路徑。
  實測起因：cursor／agy 兩個搜尋任務各 11／23 筆結果，交付時只剩前 6／7 筆。
- 修 README 因錨點錯誤重複整節的問題（12d40bb 引入）；三份 handoff 加 STALE 橫幅。
- 面板每列前加狀態色點（running 綠、done／finished 青、stalled 黃、needs-input 紫 `?`、exited／
  launch-failed 紅），summary 行 success 綠、其他黃。Button 沒有 color 屬性，所以色點放在旁邊。
- 面板：`tmux ls` 上限 2s → 5s，失敗時沿用上一次結果（一次慢 tick 不再清空已交付的隊友）；
  行列重讀單飛，慢的那次不會被下一個 tick 疊上；標頭加 `[refresh]` 按鈕手動重刷；
  面板開啟讀完列表立刻重繪（不再等 2 秒才從「No workers outstanding」變成真狀態）。
- peek：有終態 result.json 的 worker 說 `finished (result.json: <status>)`，不再照 wrapper 的
  `running:true` 說 running；idle 秒數照印。

### tmux-agent mod：已投遞的隊友留在 /tmux

- `/tmux` 改畫「還有 pane 的隊友」：已投遞記帳的 worker 標 `done — tell it more, or stop it`，
  選中仍有輸入列、`[stop]` 與 `success: <summary>`；tmux session 沒了才從面板消失。
  每個 tick 多一次 `tmux ls -F '#S'`（2s 上限），用 `-<name>` 尾綴比對，不猜 profile 前綴。
  實測起因：assign→tell→投遞完後 `/tmux` 只剩 `No workers outstanding.`。
- Bash gate 對 status／capture／probe／result 的拒絕文字改成一句話（原本印成 `use nothing: …`）。
- pane 已死、沒寫 result 的 worker 不再永遠掛在 `/tmux` 等人按 stop：status 探測到
  `exists:false` 後，下一個 tick 以 `exited` 交付一次並記帳，列就消失。
  `exists:true, running:false` 是 idle（活著、停在 prompt），不算 exited。
  實測起因：兩個 P5 fixture（p5a／p5b）掛在面板上 1 小時 41 分。
- dispatch.json 新增 `owner`（派工 session 的 `$.session.id()`）與 `ownerCwd`。collector／
  `/tmux`／tell／stop 只認本 session 的 worker；每次對帳 touch `<root>/.collector-<id>` 心跳，
  別的 session 的 worker 只在它心跳停 90 秒以上且 `ownerCwd` 同 cwd 時接手（孤兒不漏收）。
  同一 repo 多個 session 各做各的不互搶；沒有 `owner` 的舊紀錄照舊可被接手。實測起因：
  兩個 session 共用一個 state root，彼此把對方的 worker 當自己的交付。
- 已知代價（不修）：交付是「先 submit、後記帳」，模組若在兩步之間被卸載（plugin 目錄
  熱重載、session 結束），該結果會多送一次（僅一次）。反過來先記帳會在崩潰時弄丟結果，
  重複比遺失便宜。2026-09-17 觀察到 p5a／p5b 各送兩次（16:23:17、16:25:25），同時段
  有 mod 原始檔存檔；「熱重載落在窗口內」是與 commit 時序一致的推論，未在 log 中抓到。

### Added
- **`tmux-agent` mod — workers are teammates: `tell`, `stop`, and a Bash gate.**
  `mcp__tmux-agent__tell` sends a follow-up to a worker this mod dispatched: it
  resets the worker's `result.json` (`result init`), sends the text with the
  result path spelled out (follow-up sends are never prefixed by the wrapper),
  and bumps `dispatch.json`'s `since` — strictly above the previous value, since
  the id is `<name>@<since>` and a collision would inherit the old "delivered"
  mark — so the collector watches the worker again and it returns to `/tmux`.
  `mcp__tmux-agent__stop` stops the worker and acknowledges it, so it leaves the
  panel instead of sitting there as `exited`. While the mod is loaded, a
  hand-typed `agent-tmux <cli> assign|send|send-wait|stop|status|capture|probe|result`
  in Bash is denied with the tool to use instead (`--help` passes): only the tool
  writes the record the collector reads, and a status poll is a second
  supervisor. `assign`'s description now says `profile` is any agent-tmux profile,
  including a custom one (a second claude through a provider gateway via its own
  `--settings`), and the mod README shows that profile.
  Verification moved into CI: `scripts/test-mod-permissions-smoke` pins the
  `claude plugin validate` surface to `mods/tmux-agent/permissions.txt` and runs
  `claude plugin test` (55 tests, previously developer-machine only); CI installs
  the latest Claude Code for these on purpose — the API moves fast, and the
  typecheck against the committed declarations (regenerated on 2.1.274) is what
  says it moved under the mod. A first `claude plugin eval` case checks that the
  model, denied the shell probe, reports the denial instead of a status.
  The panel itself grew the teammate controls: the selected row carries an input
  line (type, Enter — that is a `tell`) and a `stop` button, both through the
  same functions the tools use, and a finished row shows its `status: summary`
  instead of a pane mirror.
- **`tmux-agent` mod — the panel and the `assign` receipt say who will deliver.**
  The `/tmux` panel gains a fifth row state, `launch failed` (read from the same
  `launch.exit` receipt the collector reads), so a dispatch whose `agent-tmux
  assign` died no longer draws as `running`. Its first line now names why nothing
  will be delivered when that is so — mode `lite`, paused after three refusals,
  or paused over the store budget — with the fix beside it. The `assign` tool's
  result ends with the same verdict: `collector: active …` (end the turn and wait
  to be woken) or `collector: NONE — …` plus the exact `result wait-required`
  command to harvest by hand. `skills/using-tmux-agent-tools/SKILL.md` gains a
  COLLECTOR section that branches on that sentence, so a mod session ends its
  turn instead of starting a second supervisor, while Codex, Cursor and mod-less
  sessions keep the ONE OWNER proxy/harvest procedure untouched. Five new tests,
  each mutation-checked (`50 pass, 0 fail`); the row-switch test closes the last
  panel acceptance item left UNCONFIRMED on 2026-09-17.
- **`tmux-agent` mod v0.3.0 — `/tmux` panel and stall detection.**
  `/tmux` opens a pane listing every outstanding worker (name, repo, state,
  elapsed, and the brief's GOAL line, now recorded at dispatch). Pressing a row
  mirrors that worker's pane tail; only the selected row is mirrored, and the
  2-second mirror clock exists only while the panel is open, so a closed panel
  spawns no captures at all while reconcile keeps running. The mirror strips
  ANSI rather than guessing at a colour mapping the engine does not document.
  A live worker whose pane has not changed for 15 minutes is flagged `stalled`
  and shown apart from `running`, announced once, never killed — reusing the
  `idle_seconds` `agent-tmux status --json` already maintains.
- **`tmux-agent` mod v0.2.0 — the collector session owns the wait.**
  A function-hook plugin (`mods/tmux-agent/`, its own version line) that adds
  `$.tmux` and an `assign` tool over `agent-tmux`, reconciles `result.json` on a
  clock and submits a prompt when a worker reaches a terminal state, so a
  dispatch no longer needs a supervising proxy to sit and wait. Delivery is
  submit-then-record: a worker is marked reported only after the session accepts
  the prompt, because `prompt.submit` can legitimately answer `{ drop }`.
  Ownership comes from minting a fresh state directory per dispatch, so
  re-assigning a name can never collect the previous generation's result, and no
  producer-side protocol field is required. The `mode` gate reads the live
  `/config` row every tick, so switching `lite` to `full` takes effect without
  restarting the session.
- **`preflight` — the CLI's own launch probe, before any tmux session exists.**
  `agent-tmux <cli> preflight [--json]` runs the profile's `preflight_flags`
  (default `--version`), and classifies a failure as `keychain_locked`,
  `login_required`, `quota_exhausted`, `cli_not_found` or
  `cli_preflight_failed`, keeping the CLI's own output in `detail`. Exit `4`
  when blocked. `assign` runs it as step 0 and exits `4` with
  `{assigned:false,failed_step:"preflight",blocked_reason,...}`, starting no
  session; `doctor` reports it as a `cli_launch` check. On 2026-09-08
  `cursor-agent` was blocked on a locked macOS login keychain and the review it
  was meant to run was never dispatched — nothing in the wrapper distinguished
  that from a slow worker. Verified against all five real CLIs (claude, codex,
  agy, cursor, grok: launchable, side-effect-free, sub-second).
- **`prompt_delivery=file-ref` — one-line dispatch for TUIs that submit on
  every newline.** agy's own transcript shows a single bracketed-pasted prompt
  arriving as **12 separate inputs** on 2026-09-08, the first being a fragment
  from the MIDDLE of the prompt, with `GOAL` and `CONTEXT` never delivered at
  all — while the wrapper reported `assigned:true` and the worker looked busy
  (it invented its own context and produced a plausible report). `file-ref`
  composes scope-guard + result-path + body into
  `$TMUX_AGENT_DIR/<name>/prompt.md` and sends ONE line naming that file, so
  there is no newline for the TUI to submit on; delivery proof matches the line
  actually sent, and an `assign.file_ref` audit event records the file, its
  byte count and sha256. `agy.conf` now ships `prompt_delivery=file-ref`;
  override per dispatch with `assign --prompt-delivery paste|file-ref`. New
  `scripts/test-dispatch-delivery-smoke` reproduces the defect (paste → 6
  inputs on a newline-submitting fake CLI) and pins the fix (file-ref → exactly
  1 input, whole task retrievable): `21 passed, 0 failed`. File-ref delivery
  records the scope-guard and result-path instructions as landed without a
  pane-echo check: that check exists to catch a half-landed *paste*, and a
  composed file either exists or does not, so requiring it would mark both
  instructions UNCONFIRMED on every dispatch and re-inject them on every
  follow-up send. A same-named profile under `~/.config/agent-tmux/profiles`
  shadows the bundled one whole (keys are not merged), so a host with its own
  `agy.conf` needs `prompt_delivery=file-ref` added there too.

### Fixed
- **`tmux-agent` mod — the v0.3.0 review round.** An external adversarial review
  (`.review/astra-v030-review.md`, `VERDICT: BLOCK`) found eight defects, all
  fixed here: four type errors that `claude plugin validate` and `claude plugin
  test` both pass over; a `ui.close` that tore the panel down on a *resolved*
  `{ deny }`, killing the mirror of a pane still on screen; a mirror that could
  start a second capture on top of a slow one, and could paint a frame captured
  before a close onto the panel reopened after it; a stall probe window pinned to
  the first eight workers, so a ninth was never probed; a stall registry that only
  ever grew, because a delivered worker was never removed; a probe timeout that
  could overrun the sweep budget by a whole probe; a control-character strip using
  a non-global regex, which cleaned only the first escape in a string; and a panel
  that drew a finished-but-undelivered worker as `running`. Each fix has a
  regression test that was mutation-checked -- reverting the fix fails that test
  and only that test (`tests/register.test.ts`, `regressions`). The one exception
  is documented at its call site: with the per-probe cap in place, the sweep's
  `left <= 0` early return cannot be told apart from the engine's own refusal of a
  non-positive `timeoutMs`, so the harness cannot isolate it.
- **`scripts/test-mod-typecheck-smoke` — the type check is no longer skippable.**
  `claude plugin validate` and `claude plugin test` do not type-check the mods, so
  v0.3.0 reached review with four `tsc` errors while both reported clean. The
  check is now a smoke, picked up by `run-all-smokes` and CI.
- **`result wait-required` waited out its whole budget on a field the producer
  never writes.** Both workers of the 2026-09-08 dispatch had written terminal
  results with `status,summary,artifacts,errors`; the parent harvested with
  `--fields status,summary,artifact_path` and sat in a `--wait 2400` for ~24
  minutes until a human asked whether it was stuck. Replaying the untouched
  results with the correct field list returns `exit 0` immediately, which is
  the whole diagnosis. A terminal result that lacks a requested field now exits
  **3** at once with `event:"contract-mismatch"`, `timeout:false`,
  `missing_fields`, and the worker's `body` attached — a finished producer
  cannot be made to answer a field it never writes, and losing its result to a
  fake timeout was the expensive part. Usage errors keep exit `2`. The waiter
  also no longer aborts on a transient read failure or a half-written
  `result.json` (agy rewrote its result 26s after the first write), and it
  checks the required fields against the SAME snapshot it returns.
  `test-result-contract-smoke` covers all of it across five profiles:
  `150 passed, 0 failed`.
- **`result wait-required` could report progress as completion.** It returned
  the moment the named fields were non-empty, so a worker's `status:"pending",
  summary:"working on it"` ended the wait as a success — the false-completion
  trap `references/multi-agent.md` warns about, reached through the field list
  instead of a stale file. The wait now also requires a TERMINAL canonical
  status (`success` with a non-empty summary, or `failed`/`blocked`/
  `needs-input`), sharing the `result_terminal_ready` adjudicator with
  `supervise`. Behaviour change for callers that deliberately polled for
  interim fields: they now wait out the bound. `contracts.md` states the new
  condition.
- **Plugin manifests and `--version` lagged the CHANGELOG by a release.**
  `.codex-plugin/plugin.json` and `.cursor-plugin/plugin.json` still said
  `0.38.0` against a released `0.39.0`, and `AGENT_TMUX_VERSION` — what
  `--version` and `doctor` print, the offline signal for multi-machine
  skill-copy drift — said `0.38.0` too because nothing compared it.
  `test-version-sync-smoke` now covers it: `4 passed, 0 failed`.
- **`test-result-path-once-smoke` merged stderr into a JSON payload.** The
  `send-wait` result-fallback case captured `2>&1`, so the `codex-tmux` shim's
  deprecation banner (`print -u2`) landed in front of correct JSON and both
  `jq` reads failed. The payload was always right
  (`completion_source: result_json`, `submitted: true`); the capture was wrong.
  Now `26 passed, 0 failed`.
- **`using-tmux-agent-tools` contradicted the dispatch gate.** ONE OWNER told
  the parent to dispatch with `assign --detach` "in a short foreground call",
  which `tmux-assign-host-gate.sh` blocks outright (with or without
  `--detach`). Following the hook instead meant a BLOCKING `assign` inside a
  proxy sub-agent, reaped at ~600s three times on 2026-09-03, each reporting
  in-flight with nobody left to wait. The shape that satisfies both is now
  stated: proxy runs `assign --detach`, parent harvests with bounded
  background `result wait-required`.
- **`result-path delivery UNCONFIRMED` was documented as a delivery failure.**
  For `heuristic_family=generic` (cursor) `_sentinel_trustworthy` declines to
  mark by design, so the warning fires on every dispatch while the path
  instruction is re-injected on every send. The skill no longer reads it as
  proof of permanent `pending`, and notes that a TUI collapsing pasted input
  makes a pane capture inconclusive either way.
- **`cursor` resolved the wrong binary.** The bundled profile and the legacy
  preset both set `bin=cursor`, but the Cursor agent CLI installs as
  `cursor-agent`; `cursor` is the editor launcher and never starts an agent
  TUI. Line 268 does one `command -v` with no fallback, so every
  `agent-tmux cursor assign` died at the `start` step with
  `cursor not found at <empty>` and `assigned: false` — measured 2026-09-03,
  worked around only by passing `CURSOR=/path/to/cursor-agent`. The script's
  own approval-prompt comment already referenced `cursor-agent`, so the preset
  was the odd one out. Verified: `agent-tmux cursor doctor` now reports
  `cursor: …/cursor-agent` with no env override.

### Added
- **`assign` — the stepwise dispatch sequence as one command** (W32 retro M5,
  P0). Runs `start --exact` → `result init` → `send --from-file` → a
  confirm-processing check (busy probe, else pane-still-changing fallback) →
  one blocking `supervise --result-required`, refusing to continue past a
  failed step and printing the failed step + pane capture + a JSON line on
  error. Encodes the user-verified sequence that replaces the stale
  `start --prompt-file` shape (worker sits idle with no task; the symptom
  mimics an auth hang — re-hit by ≥4 sessions after the lesson was recorded).
  Smoke: `scripts/test-assign-smoke`.

## v0.39.0 - 2026-07-30

### Changed
- **tmux-dispatch-gate hardened to proxy enforcement.** GATE 1 no longer
  accepts a read-the-rules receipt from the parent session: task-carrying
  dispatch (`start`/`send`/`send-wait`) now passes only from a subagent
  context (harness-injected `agent_type`, probed on Claude Code 2.1.220).
  The parent's escape hatch is `gate-receipt-parent-dispatch` quoting the
  user's explicit direct-dispatch instruction. The old
  `gate-receipt-dispatch` marker is retired.
- GATE 2 (workflow escalation) now counts review-shaped dispatches from
  subagent contexts too — the pass-through was moved after the counter, so a
  proxy-driven manual review loop still escalates to a workflow recipe.
- Gate receipts are content-validated: a receipt opens a gate only if it
  carries a `YYYY-MM-DD` date and at least 40 bytes of rationale; an empty
  `touch` no longer counts.

## v0.38.0 - 2026-07-28

### Deprecated
- The per-CLI shims `claude-tmux` / `codex-tmux` / `agy-tmux` are deprecated in
  favor of the canonical `agent-tmux <cli> <command>` spelling. They keep
  working through v0.38 but print a one-line stderr warning
  (suppress with `AGENT_TMUX_SUPPRESS_DEPRECATION=1`); removal is planned for
  v0.39. All docs, skills, references, and the wiki now use the canonical
  spelling; `tmux-agent-fanout` and `tmux-agent-sessions` invoke
  `agent-tmux <cli>` directly instead of resolving shim paths at runtime.
  The `wrapper` display field in `tmux-agent-sessions` JSON keeps the legacy
  names until the v0.39 removal.

### Added
- `start` now waits out transient CLI startup screens (new
  `blocked_reason=startup_pending`, e.g. agy "Verifying your account
  eligibility") before injecting the initial prompt, fails loudly at
  `AGENT_TMUX_START_READY_TIMEOUT` (default 45s) if the screen never clears,
  and blocks `send` paths while the screen shows. "Please run /login"
  screens classify as `login_prompt`. (`scripts/test-start-readiness-smoke`)
- Runtime-agnostic dispatch gate: when `AGENT_TMUX_REQUIRE_GATE_RECEIPT` is
  set, dispatch-shaped commands (`start`/`resume`/`start-ssh`/`send`/
  `send-wait`/`send-wait-literal`) are refused with
  `blocked_reason=gate_receipt_missing` unless the receipt file named by
  `AGENT_TMUX_GATE_RECEIPT` exists. Mirrors the Claude Code dispatch-gate
  hook for runtimes without a hook system (Codex, agy).
  (`scripts/test-gate-receipt-smoke`)
- The Claude Code plugin now ships a `PreToolUse(Bash)` hook
  (`hooks/hooks.json` + `hooks/tmux-dispatch-gate.sh`, moved here from
  ohyeh/agent-scripts): GATE 1 requires a per-session dispatch receipt before
  driving tmux workers from a parent session; GATE 2 routes the second
  review-shaped dispatch of a session to a workflow recipe. Subagent
  (supervision proxy) contexts pass through. The review-shape detector now
  also sees names behind bare flags (`start --exact review_x`).
  (`scripts/test-dispatch-gate-hook-smoke`)

### Changed
- `skills/tmux-agent-tools/SKILL.md` is repositioned as the mechanics
  library; the `using-tmux-agent-tools` router skill is the single entry
  point.

### Fixed
- Secret redaction: values containing backslashes (e.g. `\d`) leaked
  unredacted from `capture` because `awk -v` C-escape processing mangled the
  literal match value; the secret now reaches awk via `ENVIRON`, which does
  no escape processing. (`test-secret-uri-smoke` regex-meta case)
- `tmux-agent-sessions list`/`watch` died under `set -euo pipefail` whenever
  the tmux server had no sessions at a poll tick (`tmux ls` exits 1), so
  `watch` silently emitted no events on an otherwise idle machine; an empty
  server now yields an empty inventory. (`test-sessions-watch-smoke`)

## v0.37.0 - 2026-07-26

### Changed
- The supervision-proxy mandate is now runtime-neutral. It was documented only under "CODEX VISIBILITY" / "Codex native proxy" headings, which a Claude Code commander read as Codex-only and drove tmux workers directly with `send-wait` (observed in a live session on 2026-07-26, violating model-dispatch §4's "supervise external CLI worker → general-purpose on haiku" row). The router section is renamed "NATIVE PROXY (ALL RUNTIMES)", the hub fast-path and `references/core-workflow.md` (heading renamed to "Native proxy for an external CLI worker") name the Claude Code shape explicitly (`general-purpose` sub-agent on `haiku`), and all three surfaces now state the hard boundary in place: the parent MUST NOT run `start`/`send-wait`/`supervise` on an external worker directly — exactly one supervision-only native proxy owns it.

## v0.36.0 - 2026-07-21

### Added
- Codex-native proxy routing for external CLI workers: one supervision-only native sub-agent named `<cli>_<task>` drives exactly one existing `claude-tmux` / `codex-tmux` / `agy-tmux` / `agent-tmux <cli>` worker so Codex App can track allocation and running/done state. Shell supervision prefers `gpt-5.6-luna`, falls back to `gpt-5.6-terra`, and reserves `gpt-5.6-sol` for proxy tasks that need frontier reasoning. Headless proxies summarize material progress changes with a bounded heartbeat; headed proxies report passive pane liveness and use `ping` only when stale. External `result.json` remains terminal evidence, and runtimes without native sub-agents fall back explicitly as `UNAVAILABLE-NATIVE`.

### Fixed
- Audit events are now written to the documented default path without requiring `--audit-log` or an environment opt-in. `AUDIT_LOG=0` remains an explicit opt-out, and directory/append failures now fail fast instead of silently losing telemetry.
- `result.json` writers and templates now use `success|failed|blocked|needs-input`. Read surfaces normalize legacy spellings into `canonical_status`, while schemas keep accepting existing string values so on-disk results remain valid.

### BREAKING
- Retired the `tmux-delegate` / `codex-oneshot` / `claude-oneshot` subagent defs and their four synced locations (`agents/`, `.claude/agents/`, `.codex/agents/*.toml`, `skills/tmux-agent-tools/agents/`), plus the `.gitignore` whitelist that tracked the project-local copies. Rationale: usage-trigger investigation found 100% of real `codex-oneshot`/`claude-oneshot` invocations (16/16) already depended on repo-local `.claude/agents/` auto-discovery rather than the plugin-root registration, `tmux-delegate` itself had 0/16 real triggers (its decision logic was already being carried ambiently by the `using-tmux-agent-tools` router prose), and `codex exec` never exposed the `.codex/agents/*.toml` mirrors as `spawn_agent` agent_type values at runtime despite passing Codex's validator. The inline-vs-worker gate and the one-shot forwarding pattern now live directly in `skills/using-tmux-agent-tools/SKILL.md` as a forcing-gate section (observable-trigger + naming obligation, not ambient advice) — no file to install, no plugin-restart lifecycle, and one fewer four-way drift surface to maintain (the skill-packaged `agents/` copy had already silently drifted from the canonical source before this change). `scripts/test-agent-delegate-packaging-smoke` is repointed accordingly: it now asserts the four legacy locations stay gone and that the skill carries the gate in forcing-gate form. GitHub repo metrics at removal time (0 stars/forks/watchers, 14-day views=1, clone count consistent with the maintainer's own machine fleet + bot traffic) support no silent external consumer of these subagent defs, but this is **UNCONFIRMED** — if you installed this plugin and relied on the `tmux-delegate`/`codex-oneshot`/`claude-oneshot` subagents, the equivalent decision logic is now in the `using-tmux-agent-tools` skill's "Inline-vs-worker gate" section; there is no drop-in subagent replacement.

## v0.35.0 - 2026-07-11

### Added
- `start --task-shape <bounded|series|review-loop|exploratory>` — validated enum recorded in `launch-meta.json` (schema_version 1, additive; invalid values exit 2; free text rejected by design so launch metadata never carries task-sensitive prose). The `tmux-delegate` agent now decides the shape at the delegate-or-inline gate and passes it on every start skeleton — routing decisions become fleet telemetry instead of unverifiable prose compliance.
- `stats` gains top-level `by_task_shape` + `task_shape_coverage`, and `--exclude-selftest` (CLI-anchored name patterns with an `excluded_selftest` count in both JSON and text output — patterns deliberately anchored to known CLI tokens so legitimate workers like `wc-feature` or `release-smoke` are never swept up).
- Router (`using-tmux-agent-tools`) decision tree: persistent-teammate branch ahead of the headless default (interactive `start`, reuse via the canonical worker-reuse protocol pointer), a `resume` line, a loop-shaped-work branch routing whole audit/plan→build/consensus chains to `using-workflows` (mirror of its existing downward pointer — the two routers are now bidirectional), and a new "After the result returns" section (success/failure/series verbs, pointers only).
- `agents/tmux-delegate.md`: one-shot-vs-teammate relationship question, inline boundary clarification (a single already-known test/build/lint command runs inline even when it touches many files), and `--task-shape` in all start skeletons.
- Capability cheatsheet: persistent-teammate scenario row; stats row documents `--exclude-selftest` and the task-shape fields. Skill hub documents the agent model ladder (forwarders haiku, delegate gate sonnet, worker per task).

### Fixed
- `start-ssh` never wrote `launch-meta.json`, `started_at`, or the usage ledger init event, violating the launch-metadata parity the stats work specified — remote-target workers were invisible to `stats`. Now writes all three in the same order as local `start` (found by a Codex adversarial review of this release's diff).

## v0.34.0 - 2026-07-10

### Added
- `skills/unknowns-discovery/` — standalone skill for surfacing map/territory gaps before they get expensive (blindspot pass, brainstorm-before-code, user-invoked interview, references, plan review, explainer). Adapted from "A Field Guide to Fable: Finding Your Unknowns" (Thariq, Anthropic); the stop-and-ask conditions are inlined in a self-contained `§STOP` section so the UNIVERSAL GUARD has no external dependencies.
- `skills/delegation-templates/` — five fill-in-the-blank delegation prompt templates (SEARCH/LOCATE, IMPLEMENT, REFACTOR, RESEARCH, REVIEW/VERIFY) + a common REPORT footer, with dual dispatch shapes: in-process Agent tool and tmux worker (`--prompt-file`, literal injected result path per the result.json contract — never `$TMUX_AGENT_RESULT` in tool sandboxes, plus the no-cascade ban). Prompt-shape only; delegate-or-not, invocation, and supervision stay with the tmux-delegate agent and the tmux-agent-tools skill. Shipped through a 5-round Codex adversarial gate (3 BLOCKs fixed: `$TMUX_AGENT_RESULT` misuse, ownership-boundary inconsistency, rule-sentence duplication into the router).
- Both skill hubs now route worker-prompt shaping to `delegation-templates`: `using-tmux-agent-tools` gains a Prompt-shape router gate, `tmux-agent-tools` a Fast-answers pointer, and `agents/tmux-delegate.md` points worker prompts at it — pointers only, no rules restated.

## v0.33.0 - 2026-07-10

### Added
- Wrapper-owned terminal envelope + append-only launch ledger (P0 from the 2026-07-10 usage survey — ~40% of workers left no result.json and same-name restarts were unrecoverable). `start` now generates a `launch_id` (stamped into `launch-meta.json` and a `usage.jsonl` init event; restart = new launch, never an overwrite), and the wrapper guarantees a terminal envelope on every ending — `launch_id`, `finished_at`, `terminal_reason` (`agent-result|process-exit|stopped|max-runtime|unknown`), `process_exit_code`. Agent-written result fields are merged, never clobbered; invalid agent JSON is preserved as `result.json.invalid` next to a parseable skeleton; heal-on-read refolds lifecycle fields from the ledger when a non-cooperating background writer rewrites result.json after the envelope ran.
- `stats [--json] [--since YYYY-MM-DD]` — usage stats over the state dir: `total`/`by_month`/`by_exec_mode`/`by_cli`/`result_coverage`/`status_buckets`/`status_raw_top`, plus a `launches` block (`total`/`ended`/`end_coverage_pct`/`by_terminal_reason`/`name_reuse`) with line-tolerant ledger parsing (one corrupt line no longer zeroes the fleet). `start` writes `launch-meta.json` (`{schema_version,cli,exec_mode}`) so tui/oneshot/headless are distinguishable.
- `status_bucket_of()` normalizes 20+ observed status spellings into `success/partial/review/failure/unknown`; `result validate --json` gains an additive `status_bucket` field and a stderr hint on unknown statuses.
- `capture <name> --tail <N>` — flag alias for the positional `lines` argument (scan-anywhere; flag wins over positional with a stderr warning; empty `--tail=` is exit 2).
- `--version`/`-V` (top-level and per-CLI) backed by a new `AGENT_TMUX_VERSION` constant; `doctor` prints version + install path, so multi-machine skill-copy drift is visible offline.
- Wrong-engine hint: `status`/`watch` on a missing session scan the other CLI's prefix (tenant-aware); a same-name session elsewhere emits `hint: session exists under <other-cli> prefix — wrong engine?` on stderr and an additive `wrong_engine_hint` JSON field (watch includes it per-agent). Exit codes unchanged.
- `TMUX_AGENT_TOOLS_HEADLESS_FLAGS` env override — replaces the CLI's headless preset flags wholesale for dogfooding; empty override on a CLI whose subcommand lives inside those flags (codex `exec`) is exit 2 naming the variable.
- New smokes: `test-lifecycle-smoke` (43 checks incl. invalid-JSON, clobber-heal, corrupt-ledger, stop-idempotence failure paths), `test-stats-smoke` (35), `test-p1-batch-smoke` (16); `test-capture-smoke` and `test-headless-smoke` extended to 70/19 checks.

### Fixed
- Global `--audit-log` argv prepass consumed the `--` end-of-flags boundary, silently re-exposing post-boundary tokens to downstream scan-anywhere parsers (pre-existing; surfaced by capture `--tail` adversarial review). The boundary and everything after it now pass through untouched.
- `result validate` on schema-invalid results aborted under `set -e` before emitting its JSON verdict (unguarded command substitution); guarded with `|| rc=$?` and covered by regression checks.
- Team/collab smoke suites cleaned up with `tmux kill-server` in EXIT traps, killing unrelated live sessions (including any worker running the suite). Replaced with ownership-based cleanup: snapshot sessions at start, kill only new-since-snapshot sessions carrying the test's team name. `test-audit-query-smoke` no longer leaks a worker via tenant-start/non-tenant-stop mismatch.

## v0.32.0 - 2026-07-10

### Added
- `start --headless` — first-class headless one-shot mode, no profile file needed. Runs the CLI non-interactively (`claude --dangerously-skip-permissions -p '<prompt>'`, `codex exec --dangerously-bypass-approvals-and-sandbox '<prompt>'`; flags verified against the installed CLIs): prompt passes as argv, completion = process exit, no TUI rendering quirks, no pane-heuristic false WAITING. CLIs without a built-in headless invocation exit 2 with guidance to set the new profile keys.
- New profile keys `headless_flags` / `headless_prompt_flag` — swapped in for `launch_flags`/`prompt_flag` under `start --headless`, so one profile serves both interactive and headless starts. Bundled claude/codex profiles ship them; documented in `profiles/README.md` and `profile.conf.example`.
- `scripts/test-headless-smoke` — 13 checks: preset dry-run command assembly (claude `-p`, codex `exec`), unsupported-CLI exit 2, synthesized-result contract via `result wait-required`, worker-authored result preservation.

### Changed
- Oneshot exit-time `result.json` synthesis now emits the full completion contract — `summary` (stdout tail, `(no output)` fallback), `artifacts: []`, `errors: []` alongside `status`/`exit_code`/`stdout_path` — so `result wait-required --fields status,summary` returns the moment the process exits instead of stalling to timeout when the worker wrote no result ("done but stuck WAITING" fix). Synthesis is now also conditional: a result.json the worker wrote itself is preserved, never clobbered (stale results are still cleared at start).
- `claude-oneshot` / `codex-oneshot` forwarder agents start their worker with `--headless`, making the single bounded `result wait-required` deterministic.
- Skill routing now sends bounded fire-and-collect tasks down the headless path first: `SKILL.md` fast answer + command-choice row + headless example block, `using-tmux-agent-tools` decision-tree branch, `references/cheatsheets.md` scenario row, and a new `references/troubleshooting.md` section for the WAITING stall.
- `profiles/README.md`: removed the stale "oneshot not yet active" note (#268 shipped it).

## v0.31.1 - 2026-07-04

### Fixed
- Bumped the three plugin manifests to match the release train so `scripts/test-version-sync-smoke` stays green after the `v0.31.0` workflow bundle release.
- Updated README and wiki first-run docs to prefer the skill-first `send-wait` / wrapper-provided result-path flow instead of steering users toward bare `send` or `$TMUX_AGENT_RESULT` as the primary structured-result path.

## v0.31.0 - 2026-07-04

### Added
- `.claude/workflows/` — 13 saved dynamic-workflow recipes shipped as a team snapshot, `/name`-callable by anyone who clones the repo: drift audits (`docs-vs-code-audit`, `design-vs-code-audit`, `root-cause-deep-dive-audit`), adversarial consensus (`consensus-gate`, `design-consensus`, `feature-plan-consensus`), plan/build pipelines (`plan-pipeline`, `feature-lifecycle-auto`, `spec-implement-dual-review-verify`), `project-direction-review`, the `findings-triage` loop connector (clusters confirmed findings by root cause into mini-PRD briefs / a partitioned-fix list / human intent questions — fail-closed, no finding is ever dropped), and the self-regenerating `workflow-manifest` fleet snapshot; plus shared `_lib/` (fail-closed helpers, findings schema, worker doctrine). Second-model review is neutral throughout: `args.cli` accepts any agent-tmux profile — nothing is hardcoded to codex.
- `skills/using-workflows/` — meta-router skill: routes a described situation to the right recipe via a decision tree with live recipe discovery (never a memorized list), auto-fills args (`cli`/`context`/paths), and chains the closed loop (audit → findings-triage → briefs/direct fixes → re-run the same audit until zero confirmed findings). Optionally co-fires with the `codex-dynamic-workflows` skill (if installed) for `.workflow/<slug>/` run records. Bundles the full recipe set under `workflows/` with `scripts/install.sh` for one-command deployment to `~/.claude/workflows/` or a repo's `.claude/workflows/` (refuses to overwrite files whose content differs unless `--force`).
- `docs/workflow-usage-guide.md` — day-to-day tutorial: 30-second mental model (scheduler / control-flow / executor layers), scenario-to-recipe cheat sheet, zero-install onboarding for new repos, and the feedback loop (wording edits go direct; behavior edits pass `consensus-gate` first).

### Changed
- `codex-consensus-gate` renamed to `consensus-gate` (reviewer = any `args.cli` profile; behavior byte-identical). The old name remains as a deprecated top-level-only forwarding shim. `plan-pipeline` / `feature-plan-consensus` / `spec-implement-dual-review-verify` wording neutralized from codex-specific to second-model-via-`args.cli`.

## v0.30.0 - 2026-07-04

### Added
- Skill payload now ships the delegation policy layer, not just the scripts: `agents/` (tmux-delegate gate + claude/codex one-shot forwarders, installable by copying into `~/.claude/agents/`), `schemas/` (offline `result.json`/fanout validation fallback already resolved by the scripts), `references/troubleshooting.md` and `references/recipes.md` (packaged copies of the wiki pages), and a CI-mode exit-code table in `references/contracts.md`.
- Persistent-teammate worker-reuse policy: new `references/multi-agent.md` section documenting when to reuse one named worker across sequential same-repo tasks vs start fresh, the `result init -> send-wait -> result wait-required` reuse loop, and the stale-`result.json` false-completion trap; mirrored as SKILL.md non-negotiable rule 4 and a Decision Rules line in all four tmux-delegate copies.

### Changed
- `install-bin` links every executable wrapper in `scripts/` via a loop instead of a hand-maintained list, fixing 8 missing symlinks (fanout, dag, cron, monitor, notify, replay, history, dashboard).
- Dev-only eval fixtures moved out of the installable skill payload to `skills/tmux-agent-tools-workspace/evals-archive/`.
- `test-agent-delegate-packaging-smoke` extended: skill-packaged agent/schema/doc copies drift-checked against repo canonicals, CI exit-code table coverage guarded, and evals excluded from the payload (46 checks).

## v0.29.0 - 2026-07-02

### Added
- `<NS>_TMUX_EXTRA_LAUNCH_FLAGS` / `AGENT_TMUX_EXTRA_LAUNCH_FLAGS` append to the effective launch flags (existing `*_LAUNCH_FLAGS` stays full-replacement), and `start --effort <v>` expands a new profile `effort_flags` template with the shell-quoted value (`codex.conf` ships `-c model_reasoning_effort=%s`; profiles without the key reject `--effort` with exit 2). Both surface in `start --dry-run` JSON. Launch-flag env vars are documented as operator-controlled raw shell fragments, not a sanitized argv API (#302).

### Changed
- CI now runs the full smoke suite on every push/PR via new `scripts/run-all-smokes` (per-test 180s timeout, one retry with visible `FLAKY-PASS`/`TIMEOUT` classification, summary table, non-zero exit on residual failure), with `scripts/lint-no-path-tied-locals` as an early step; job timeout raised 10→30 minutes and coreutils added to the runner.
- Skill docs hardened with this round's observed operational traps: the flag-order rule (flags precede positionals), `tmux ls` replaced with `tmux-agent-sessions list`, a cheatsheet triage row, and the commander shrinking-fleet watch loop including the check-`result --json .present`-before-re-arming-`watch --any` nuance (#301).
- writing-great-skills pass over the skill docs: repointed three stale `using-tmux-agent-tools` references that still aimed at SKILL.md's removed "Script capability table" section (the table moved to `references/cheatsheets.md` → "Full script capability table" in v0.28.0), and deduplicated `tmux-agent-tools/SKILL.md` so each rule lives in one place (engine-only ban, PATH fallback, send-wait nonce mechanism, no-polling rule — previously each stated twice). Net −1 line; CI skill-metadata validation still passes and the body stays under the 8KB gate.

### Fixed
- Six #300 hardening fixes to the engine and helper scripts: renamed zsh tied-special locals (`status`, `path`) flagged by `scripts/lint-no-path-tied-locals` — including a runtime-broken `status=` assignment in `tmux-agent-sessions`; `capture_session` no longer reads the undefined `$lines` tied special (renamed to `tail_count`); `send_lock_around`'s mkdir lock fallback is bounded (returns 75 on an unwritable state dir instead of looping forever); `TMUX_AGENT_TOOLS_SESSION_ENV` bare keys deterministically resolve the caller's value and clear-disabled mode (`*_TMUX_CLEAR_*_ENV=0`) explicitly passes provider env through; transcript send events record the caller's text (before task-scope/result-path prepends) via `transcript_emit_send_event`, and liveness/transcript wait-text calls pass `--regex` for regex patterns (#300).
- The task-scope guard preamble is injected once per session (sidecar marker with the #283 semantics: marked inside the send lock right after paste; a wait-timeout still counts as delivered; lock timeout/paste failure/blocked refusal do not mark) instead of on every prompt-bearing send. Fixes the pane-freeze -> false `--max-idle` kill chain against workers that do not consume stdin, and stops re-spending ~330 bytes per follow-up send (#298).
- `start`/`resume`/`start-ssh` and the send family now reject flag-looking tokens that land in positional slots with `unknown or misplaced flag: <tok> (flags must precede positionals; see usage)` and exit 2, instead of silently consuming them as `<name>`/`<directory>` and failing with a misleading `Directory not found: --flag` (#299).
- `codex-oneshot`, `claude-oneshot`, and `tmux-delegate` agents no longer assume `agent-tmux`/`claude-tmux`/`codex-tmux` are on PATH. Wrappers are now resolved from a skill bundle first — probing `<repo-dir>/skills`, `~/.agents/skills`, `~/.claude/skills`, `~/.codex/skills` in order — with PATH lookup as last-resort fallback, so `npx skills add`-style installs work without `install-bin`/Homebrew. `.claude/agents/*.md` and `.codex/agents/*.toml` mirrors regenerated in sync. Verified end-to-end with a clean PATH: template execution against a real codex worker, plus a haiku-model forwarder run against a real claude worker.

## v0.28.0 - 2026-07-02

### Added
- Added `agents/codex-oneshot.md` and `agents/claude-oneshot.md` as thin one-shot forwarder agents, with matching `.claude/agents/` mirrors for Claude Code discovery (#293).
- Added `mcp-adapter/`, a Node.js `codex-tmux-agent-adapter` MCP server exposing `spawn_tmux_agent`, `send_tmux_agent`, `wait_tmux_agent`, `read_tmux_agent`, and `close_tmux_agent` as an optional programmatic integration path. The primary integration remains native agent/skill discovery through `SKILL.md` and host-local conventions (#293).
- Added Codex-native discovery mirrors: `.codex/agents/*.toml` custom-agent definitions converted from `agents/*.md`, plus a `.codex/skills/tmux-agent-tools` symlink to the canonical skill, so Codex can discover the same local content Claude Code reaches through `agents/` and `.claude/agents/` without MCP registration (#293).

### Changed
- Slimmed `skills/tmux-agent-tools/SKILL.md` from roughly 36KB to under 8KB by moving the full workflow and profile detail into `references/core-workflow.md` and `references/profiles.md`, keeping first-open guidance focused while preserving the deeper reference material (#293).
- Hardened `agent-tmux` against live-worker friction: boot-time trust gates now surface structured `blocked` / `blocked_reason` status instead of hanging, worker prompts get a default task-scope project-config guard with `--allow-project-config` as the opt-out, nonce wait timeouts accept fresh authoritative `result.json` completion, and `send --key enter|up|down` provides explicit key delivery (#293).

### Fixed
- Fixed Codex login-prompt false positives in the boot trust gate by anchoring blocking checks to the pane's current prompt area instead of scanning unrelated scrollback, avoiding matches from old MCP login banners or commit-message text that merely mentioned login prompts (#293).

## v0.27.0 - 2026-06-25

### Added
- File/stdin prompt input for `start`, `start-ssh`, `send`, `send-wait`, `send-wait-literal` (#289): `--from-file <abs>` and its alias `--prompt-file <abs>` (aligns with `tmux-agent-fanout`/`tmux-agent-dialogue` naming), plus `-` to read the prompt from stdin. The file/stdin body becomes the prompt verbatim, so large multi-line packets with shell-special characters (`&`, quotes, `$`, backticks), URLs/deeplinks, and non-ASCII no longer need inline shell-quoting. Flags are position-independent (a shared prepass extracts them from anywhere in the argv), so the documented shapes `start --exact N DIR --prompt-file P` and `send-wait N --prompt-file P <timeout>` work. Verified across two rounds of adversarial codex review (which caught that the first cut only accepted the flag before the positionals).
- `agy` is now a first-class tool in `tmux-agent-sessions` (#290): `--tool agy` is accepted by `list`/`watch`/`cleanup`/`resolve`, the `agy-cli-` prefix is recognized, and all usage/error strings enumerate `claude|codex|agy|dialogue`. This makes `tmux-agent-sessions` a genuine engine-neutral supervision surface for mixed codex+agy+claude fleets.

### Changed
- Documented engine-agnostic name resolution semantics for `watch`/`result`/`status` (#290): result paths resolve by bare session name (`$TMUX_AGENT_DIR/<name>/result.json`, fully engine-independent, so result-based `watch` triggers — `reason:result_updated` — are cross-engine), while `status`/`watch` tmux liveness checks are prefix-tied (a still-running foreign-engine session can read as a false `exited`). For mixed fleets, rely on result-based completion and/or `tmux-agent-sessions`. Added a mixed-fleet example to SKILL.md and references/cheatsheets.md.
- When the wrappers/CLIs are not on `PATH`, the not-found diagnostic now points at `install-bin` (or adding the bundle `scripts/` dir to PATH), saving a discovery step (#290).

## v0.26.1 - 2026-06-24

### Changed

- Unified the version carriers (#286). The three plugin manifests (`.claude-plugin`, `.codex-plugin`, `.cursor-plugin` `plugin.json`) had drifted to `0.24.0`/`0.20.0` while releases were at `v0.26.0`; all three are now bumped in lockstep with the release. A new `scripts/test-version-sync-smoke` guard (wired into CI and the release validation) fails the build if any plugin manifest version diverges from the latest `CHANGELOG.md` `## vX.Y.Z`, so this drift cannot silently recur. The Homebrew formula is intentionally excluded from the guard since it is bumped in a separate post-release PR and lags the tag by design.

## v0.26.0 - 2026-06-24

### Fixed

- Result-path injection is now **once per session** instead of on every send (#283). For `result_path_via_prompt=true` CLIs (codex and generic), the `Write final JSON to this exact path: …` instruction was prepended to *every* `send`/`send-wait`, corrupting follow-up prompts and making it impossible to answer a TUI prompt with a single keystroke. The instruction is now injected only on the first prompt-bearing `start`/`send`, tracked by a per-session sentinel written **inside the send lock right after the prompt reaches the pane** — so a wait-timeout still counts as delivered (the next send won't re-inject), while a lock-acquisition timeout or paste failure correctly does not mark. Verified across two rounds of adversarial codex review, which caught a `set -e` control-flow bug in the first cut (caller-side marking was skipped on a non-zero wait return).

### Added

- `send --raw <name> <keys>` delivers literal keystrokes with no result-path/nonce prefix and no trailing Enter (unless `--enter-count N>0`), under the same send lock and wrapper session resolution (#283). Use it to answer a TUI prompt with a single key, e.g. `send --raw <name> t` for a hook-trust prompt.
- `status --json` now surfaces plugin hook-trust prompts: a new `hook_trust_prompt` `blocked_reason` (with `confirmation_detected:true` and a diagnostic) fires on pane text like "N hooks need review … Press t to trust", using hook/trust-anchored patterns that do not false-trigger on ordinary "needs review" prose (#283).
- `start --model <model>` pins a worker's model for that run, passed through to the CLI as `--model <model>` (shell-quoted, shown in `--dry-run`, not validated per-CLI since env vars like `ANTHROPIC_MODEL` are unreliable). For a durable per-CLI default, set `launch_flags` in the profile (#283).
- The `tmux-delegate` subagent now ships at the plugin root `agents/tmux-delegate.md` so it is registered for installed-plugin users (previously only `.claude/agents/` existed, which only works in a checked-out repo). A smoke test keeps the two copies byte-for-byte in sync (#283).

## v0.25.0 - 2026-06-24

### Changed

- Hardened the tmux-agent skill guidance against two recurring failure modes: agents bypassing the engine with raw `tmux`, and prompts that look sent but never submit. `skills/tmux-agent-tools/SKILL.md`, `skills/using-tmux-agent-tools/SKILL.md`, and the `tmux-delegate` agent now carry three non-negotiable rules. (1) Engine-only: drive workers exclusively through `agent-tmux <cli>` subcommands — never raw `tmux send-keys`/`capture-pane`/`new-session`/`kill-session`. (2) Prefer the managed/Agent path over ad-hoc shell, dropping to shell only for genuine gaps. (3) A `send` is not confirmed until verified — default to `send-wait` (fresh nonce), treat a timeout as *unconfirmed* (check `status --json` + `probe --metric` for the busy signal, since `status`/`ping` expose none; resend only if idle), and raise `<NS>_TMUX_SUBMIT_DELAY` for slow TUIs. Also clarified the cascade-spawn ban covers further tmux/engine workers, not Claude Code's separate in-process `Agent`-tool nesting. Verified across 11 rounds of adversarial codex review against the agent-tmux implementation.

## v0.24.0 - 2026-06-22

### Changed

- `tmux-agent-dialogue` now supports **any** CLI agent-tmux can drive as a real participant (claude, codex, agy, gemini, cursor, grok, in-house CLIs, …), not just claude/codex. Real participants are driven directly through the engine as `agent-tmux <cli>` (the claude-tmux/codex-tmux/agy-tmux shims are themselves only `exec agent-tmux <cli>`), so a new CLI works with zero per-CLI code — no shim required — matching how the rest of the suite generalized. `--agent-a/--agent-b` accept any non-flag CLI name (unknown CLIs get generic defaults and fail clearly at launch if their binary is missing); `fake` is unchanged. The transcript schema's `.agent` field relaxed from the `codex|claude|fake` enum to any non-empty string (backward compatible). Enables e.g. claude↔agy or claude↔gemini pair-review/critic/debate/handoff.

## v0.23.0 - 2026-06-22

### Added

- Added a second skill, `using-tmux-agent-tools`: an on-demand meta-router (modeled on the using-superpowers pattern) that routes a tmux-agent task to the right wrapper via a task-shape → wrapper decision tree, then defers to the canonical capability table in `tmux-agent-tools/SKILL.md` (single source of truth, no duplication). Covers all 17 wrappers plus the inline-vs-worker delegate gate, and encodes the router-level gates (multi-agent authorization, cascade-spawn ban). Auto-discovered via the existing `skills/` plugin scan (#274, #275).

## v0.22.0 - 2026-06-22

### Added

- Added `scripts/profiles/profile.conf.example`: a canonical generic profile template documenting every supported profile key (bin/env_ns/launch_flags/heuristic_family/pattern_*/session_id_pattern/session_id_capture/exec_mode/prompt_via/prompt_flag) with inline guidance. New CLIs now start from one template instead of copy-pasting a CLI-specific example (#270).
- `.gitignore` now blocks `scripts/profiles/*.conf` (personal/local profiles live in `~/.config` and must never ship in the repo) while whitelisting `*.conf.example` templates. Already-tracked bundled defaults (agy/claude/codex/cursor/grok.conf) are unaffected — gitignore does not untrack committed files (#270).

### Changed

- `scripts/profiles/README.md` points users to `profile.conf.example` as the single entry point and removed the redundant inline gemini example.

### Fixed

- `agy`, `cursor`, and `grok` bundled profiles (and the engine preset fallback) switched `heuristic_family` from `codex` to `generic`. The codex family's provider-inheritance gate (`cli_provider_env_keys`) was injecting the full `OPENAI_*`/`CODEX_*` credential set into these CLIs' tmux panes, which is wrong for them (notably agy, which is Anthropic-backed). Generic inherits zero provider keys; each CLI must receive credentials via its own env/cc-switch injection. Pane detection is unchanged because codex and generic share the same `probe_generic_metric_parse` path (#271).

### Removed

- Removed `scripts/profiles/gemini.conf.example`; the generic template supersedes it (#271).

## v0.21.0 - 2026-06-21

### Added

- Added `exec_mode=oneshot` (#268): run any CLI headless once in-pane via one argv path — flag form (`prompt_flag=-p` → `cli -p "<prompt>"`) and subcommand form (`launch_flags=exec`, empty prompt_flag → `cli exec "<prompt>"`). The prompt is passed as a single shell-quoted argv, `result.json` is synthesized, marker `__AGENT_TMUX_ONESHOT_EXIT__<code>` is printed, the pane stays open, and `status --json` reports `exit_detected` / `exit_code`. New profile keys: `exec_mode`, `prompt_via`, and `prompt_flag` (default `interactive` / `paste` / empty). Closes #268.
- Added `session_id_capture=off|supplied|transcript` (v3): Claude supplies a race-free `--session-id` written to the sidecar before launch; Codex and Agy correlate a CLI-owned transcript/store after launch (null-on-ambiguity with one observable signal). A mutual-exclusion single writer protects the sidecar. Bundled profiles remain default-off until per-CLI L-phase enablement.

### Changed

- CI now runs `test-session-meta-smoke` and `test-oneshot-smoke`. Added `scripts/test-oneshot-smoke` (28 checks); `test-session-meta-smoke` expanded 27→58 checks for Codex/Agy correlation plus decoy and ambiguity fixtures.

## v0.20.0 - 2026-06-20

### Added

- Added opt-in v2 session resume: `agent-tmux <cli> resume` can reattach to a prior CLI session via a `cli_session_id` captured into a per-session `session-meta.json` sidecar. Capture is label-anchored then RFC-4122-validated; decoy UUIDs on non-matching lines are ignored.
- Added `scripts/test-session-meta-smoke` (27 checks): null init, UUID validation, blank-pattern no-op, sidecar field reads, invalid-UUID rejection, and label-anchored decoy handling.

### Changed

- `result --field .cli_session_id` now reads the `session-meta.json` sidecar independently of `result.json`, so the post-start / pre-final-result resume window works without an initialized result file.
- `tmux-delegate` subagent and SKILL.md document the v2 resume capability and its default-off guardrail.

### Security

- Bundled `claude.conf` / `codex.conf` ship `session_id_pattern` UNSET — resume is unsupported by default; operators opt in per-CLI with a label-anchored ERE. The session UUID is treated as a non-shareable resume capability (never logged, never synthesized).

## v0.19.0 - 2026-06-19

### Added

- Added the Claude Code `tmux-delegate` subagent for deciding inline vs supervised tmux-worker execution.
- Added `agent-tmux <cli> doctor --json` with independent named checks for tmux, agent CLI binary, git, and git worktree support.
- Added `agent-tmux <cli> setup` as a combined JSON preflight for `doctor --json` plus `self-test`.
- Added delegation-path eval coverage for trigger decisions and exact-call planning.
- Added `scripts/test-supervision-stress-smoke`: adversarial supervision coverage (missing/stale marker, no/malformed result.json, unresponsive stall) across three presets — codex, claude, and agy.

### Changed

- Tightened SKILL.md + references supervision guidance so an agent never idle-waits or hangs: structured `status`/`result`/`watch` first with pane capture as diagnostic fallback only, mandatory timeouts on every blocking wait (no bare `wait`, shell `sleep`, or status-polling loops), `watch --any|--all` for multi-worker, `status --json` + `ping` for liveness, and an explicit bounded fallback when a worker stalls.

### Fixed

- `result wait-required` now reports every requested field in `missing_fields` when `result.json` is absent or malformed (previously returned an empty list), so a non-compliant worker can no longer be misclassified as complete.

## v0.18.1 - 2026-06-11

### Changed

- Removed internal planning/design docs and task_plan.md from the public repo; no functional changes.

## v0.18.0 - 2026-06-10

### Changed

- SKILL.md: new "Fast paths" decision block at the top (bundle-path
  resolution when wrappers are off PATH; resolve → status → result
  supervision quick path; `watch --any|--all` instead of hand-rolled
  polling loops; profile + doctor proof for new/renamed CLIs), and the
  frontmatter description now includes natural-language triggers
  (result.json, watch --any, "which worker finished first",
  "wait for any of these agents"). Driven by a two-iteration
  with-skill/without-skill benchmark: the without-skill baseline
  repeatedly hand-rolled polling loops and omitted orchestration
  guardrails (cascade-spawn ban, literal result paths); iteration-2
  pass rate was 100% with skill vs 68.8% without.

## v0.17.0 - 2026-06-10

### Changed

- Profiles are now the canonical per-CLI configuration. The bundled
  `scripts/profiles/` directory ships default profiles for
  claude/codex/agy/cursor/grok that exactly mirror the legacy in-script
  preset table; `preset_for_cli()` is frozen as a fallback for when the
  profiles directory is missing. New CLIs are added as `.conf` files, not
  code. Equivalence verified: `doctor` output is identical between the
  legacy table and the bundled profiles for all five CLIs.

### Added

- Use-time profile selection flags, recognized between `<cli>` and
  `<command>`: `--profile-dir <dir>` (look up `<cli>.conf` in a
  user-managed directory; highest-priority search location) and
  `--profile <file>` (load an exact file, bypassing the search). They
  compose with the existing leading `--audit-log` flag in either order.

## v0.16.0 - 2026-06-10

### Added

- Declarative CLI profiles: `agent-tmux <cli>` now loads `<cli>.conf` from
  `$AGENT_TMUX_PROFILE_DIR` > `~/.config/agent-tmux/profiles` > the bundled
  `scripts/profiles/` directory. Plain `key=value` files (never sourced) can
  override `bin`, `env_ns`, `prefix`, `launch_flags`, `resume_keyword`,
  `heuristic_family`, `usage_kind`, and detection regexes (`pattern_busy`,
  `pattern_permission_prompt`, `pattern_approval_prompt`,
  `pattern_login_prompt`). Precedence stays env vars > profile > built-in
  preset. `doctor` reports the loaded profile path. Adding a new CLI or
  renaming a binary per machine no longer requires code changes.
- `agent-tmux <cli> watch [--any|--all] [--timeout <s>] [--interval <s>]
  [--json] <name...>`: one blocking call that supervises N workers. A worker
  counts as done when it (re)writes `result.json` after the watch started
  (mtime + content checksum signature, so same-second rewrites are caught) or
  its tmux session exits. Exit 0 when the condition is met, 1 on timeout,
  2 on invalid input.
- `scripts/profiles/README.md` and `gemini.conf.example`; SKILL.md rewritten
  around the unified `agent-tmux` engine and the profile mechanism.

## v0.15.0 - 2026-06-04

### Added

- Plugin-form distribution. The repository now ships CLI plugin manifests, all
  pointing at the same `./skills/` directory (no duplicated content):
  - `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` — installable
    via `/plugin marketplace add ohyeh/tmux-agent-tools` then
    `/plugin install tmux-agent-tools@tmux-agent-tools` in Claude Code.
  - `.codex-plugin/plugin.json` — skills-only manifest for Codex CLI.
  - `.cursor-plugin/plugin.json` — skills-only manifest for Cursor.
  No MCP server or hooks are declared: this project is a skill + shell wrappers,
  so the manifests intentionally expose only the shared skill.

## v0.14.0 - 2026-06-04

### Added

- `agent-tmux <cli> <command>` unified entrypoint: a single engine where the CLI
  identity (`claude`, `codex`, `agy`, `cursor`, `grok`, or any custom binary) is a
  hardcoded preset (binary, env namespace, launch flags, resume syntax, session
  prefix, status `tool` field, pane-scraping heuristic family, provider-env keys).
  `claude-tmux`, `codex-tmux`, and `agy-tmux` are now 1-line shims that delegate to
  it; all existing commands, flags, and env vars behave identically.
- `agent-tmux pair <cli> <team> <dir> [--workers N] [--worker-cli <cli>] [--role lead]`:
  idempotent multi-agent worker bootstrap (resume-if-alive / start-if-gone),
  conservative scale-down (surplus workers are warned `orphan`, never auto-stopped,
  and retained in team state), per-team `mkdir` lock with stale reclaim, and atomic
  team-state writes.
- `agent-tmux team list|workers|lead|stop|rm|broadcast|send|wait|results`: team
  lifecycle plus collaboration primitives over a `teams/<team>.json` state file.
  Mixed-CLI teams are first-class — every per-member operation re-invokes the engine
  with that member's own CLI. `team wait` exits `0` idle / `7` blocked / `8` timeout;
  `team results` branches on `.present`/`.valid` and reports missing results.
- `--role <value>` flag on `start`/`resume` (free-form sugar for `--tag role=<value>`).
- `AGENT_TMUX_*` universal env-override namespace; CLI-specific `<CLI>_TMUX_*`
  variables still take precedence.

### Changed

- Per-CLI `TMUX_CONF` default path is now `${TMPDIR:-/tmp}/agent-tmux-<cli>.tmux.conf`
  (scoped per CLI; `*_TMUX_CONF` overrides are still honored).

## v0.13.0 - 2026-06-01

### Breaking

- BREAKING: `claude-tmux wait-text` and `codex-tmux wait-text` are now
  literal-by-default; pass `--regex` to opt into zsh extended-regex matching.

### Added

- Added `claude-tmux send-wait` and `codex-tmux send-wait`, which append a
  fresh `MARK-<hex>` nonce instruction to each send and wait for that nonce on
  its own line (#223).
- Result contract: optional `verdict` (`ACCEPT|BLOCK|ACCEPT_WITH_CHANGES`,
  `blockers`, `marker`) and `decision` (`decision_by`, `delegate_name`,
  `authority`, `scope`, `decision`, `evidence`, `limits`) blocks in
  `result.json`, plus `result init`, `result validate`, `result wait-required`,
  and `result --path` on both wrappers (#218, #224, #220). The default schema
  path now resolves in both repo and Homebrew layouts; `schemas/` ships in the
  formula.
- `tmux-agent-sessions resolve --name <partial|full> --json` to map any name to
  its owning wrapper and safe next commands, plus `diff --since`,
  `list/cleanup --created-after`, `--cwd`, and `--force` (cleanup refuses dirty
  managed worktrees without `--force`) for accidental-session recovery (#216,
  #222).
- New `tmux-agent-monitor`: polls a manifest of read-only commands on a cadence,
  emits JSONL observations, stops on changed output/exit-code or `--until`, and
  never sends prompts (#219).
- `wait-and-capture --wait-for-human` heartbeat mode: holds without treating
  idle/timeout as completion, returns only on the marker or cancel, and
  maintains `awaiting-next-round.json` (#225).

### Documentation

- SKILL.md: capability table for all 14 scripts, "listen before send"
  supervision recipe, and a peer-review loop recipe; `cheatsheets.md` gains a
  marker-pitfalls section (stale-pane vs prompt-echo). Documented that agent
  CLIs run tool commands in a sandboxed env where `$TMUX_AGENT_RESULT` is empty,
  so orchestrators must pass the literal path from `result --path` (#226, #217,
  #228, #221).

## v0.12.2 - 2026-05-25

`v0.12.2` is a tmux color-environment patch release for managed Claude and
Codex panes.

### Fixed

- `claude-tmux` and `codex-tmux` now normalize color-related environment
  variables immediately before launching the CLI process. When color
  normalization is enabled, managed panes unset leaked caller `NO_COLOR` instead
  of passing `NO_COLOR=`, then set `COLORTERM=truecolor`, `FORCE_COLOR=3`, and
  `CLICOLOR_FORCE=1`. Explicit `TMUX_AGENT_TOOLS_SESSION_ENV` entries still win,
  including deliberate `NO_COLOR` overrides.

- Local `start`, local `resume`, and `start-ssh` now share the same color policy
  instead of hardcoding SSH-only behavior. Setting `CLAUDE_TMUX_COLOR_ENV=0` or
  `CODEX_TMUX_COLOR_ENV=0` disables the wrapper color normalization for both
  local and SSH launches.

- Removed a stale `--workdir-fresh` branch from the SSH launch path that could
  trip `set -u` before creating remote sessions.

### Validation

- Added `scripts/test-color-env-smoke` and wired it into CI. The smoke covers
  default `NO_COLOR` removal, truecolor/force-color defaults, explicit
  environment overrides, and disabled color normalization for SSH command
  generation across both wrappers.

## v0.12.1 - 2026-05-25

`v0.12.1` is a provider-environment isolation patch release for managed tmux
workers.

### Fixed

- `claude-tmux` now clears known Claude provider environment variables by
  default when starting or resuming a managed tmux session, including
  `ANTHROPIC_*` model/base/token settings and `API_TIMEOUT_MS`. This prevents
  stale shell or tmux server environment values from forcing Claude Code onto
  the wrong provider or transport path. Explicit inheritance remains available
  with `CLAUDE_TMUX_INHERIT_CLAUDE_ENV=1`, and explicit
  `TMUX_AGENT_TOOLS_SESSION_ENV` entries still win.

- `codex-tmux` now applies the same default isolation for Codex/OpenAI provider
  variables, including `OPENAI_*`, `CODEX_*`, and `API_TIMEOUT_MS`, with
  opt-in inheritance through `CODEX_TMUX_INHERIT_CODEX_ENV=1`.

### Added

- `claude-tmux env-doctor [name]` and `codex-tmux env-doctor [name]` compare
  caller environment, tmux global environment, and the running CLI child process
  environment with token/key redaction. This makes tmux-side provider pollution
  visible before operators chase shell startup files, app switchers, or CLI
  login state.

### Validation

- Added `scripts/test-claude-env-inherit-smoke` coverage for default provider
  env clearing, explicit opt-in inheritance, explicit `TMUX_AGENT_TOOLS_SESSION_ENV`
  precedence, and bare-key session env preservation.

## v0.12.0 - 2026-05-23

`v0.12.0` is the skill-disclosure and wrapper followup release. It keeps the
existing wrapper contracts backward-compatible while making the skill easier for
agents to load progressively and closing the two post-v0.11 operator gaps:
first-class multi-line send injection (#202) and CLI-aware progress probes
(#203).

### Added

- `claude-tmux send --from-file <abs-path>` and `codex-tmux send --from-file
  <abs-path>` for first-class multi-line / paste injection (#202). The new path
  uses the existing per-agent send-lock, supports `--enter-count N` and
  `--enter-delay S`, records transcript metadata (`multiline`, `bytes`,
  `text_sha256`), and writes a body-free `send.multiline` audit event with size
  and hash metadata. `scripts/test-send-multiline-smoke`: 22 sub-assertions
  across both wrappers, including embedded newlines, payloads larger than 16 KB,
  `--enter-count 3`, and concurrent multi-line + single-line sends under one
  agent name.

- `claude-tmux probe --metric <metric> [--json] <name>` and `codex-tmux probe
  --metric <metric> [--json] <name>` for CLI-aware progress parsing (#203).
  Claude metrics: `context_percent`, `goal_active`, `active_spinner`. Codex
  metrics: `progress`, `tool_active`, `approval_pending`. JSON output carries
  `schema_version: 1`, `name`, `metric`, `value`, `confidence`, and
  `parsed_from`, so downstream watchdogs can depend on one wrapper-local parser
  instead of each consumer shipping its own pane regex. `scripts/test-probe-smoke`:
  10 sub-assertions covering valid metrics, unknown metric exit 2, missing
  session exit 1, and JSON schema fields.

- `skills/tmux-agent-tools/SKILL.md` now uses progressive disclosure: the top
  file is the compact entrypoint, while detailed operator guidance lives under
  `skills/tmux-agent-tools/references/`. New eval manifests under
  `skills/tmux-agent-tools/evals/` cover trigger behavior, multi-agent
  coordination, and safety-boundary expectations for skill consumers.

### Notes

- The new `probe` command complements `ping`: `ping` answers whether a pane is
  responsive; `probe` extracts CLI-specific progress signals from the pane tail
  with an explicit confidence field.
- The new `send --from-file` path does not change existing `send <name> <text>`
  behavior. Existing single-line and inline multi-line callers continue to work.

## v0.11.0 - 2026-05-21

`v0.11.0` upgrades the L5/L6 surfaces from argv-smoke proofs to real runtime contracts. Closes 6 issues (#184–#189) re-opened against the v0.10.0 audit, plus a re-verified fix on #189 (PR #198) that hoists secret-backend preflight to parse-time. Adds two new operator binaries (`tmux-agent-audit`, `tmux-agent-worktrees`). All v0.10.0 callers continue working — every change preserves back-compat.

Total new smoke coverage: ~140 sub-assertions added across this release (fanout 33, approval-gate 20, DAG 32, worktree 18, audit-query 11, audit-rotation 12, audit-tamper 16, secret-uri 26 with 2 timing-bounded). All carry `schema_version: 1` on every JSON surface.

### Added

- L5 fanout runtime controls (#184 / PR #191). `tmux-agent-fanout run` is the canonical entrypoint; bare invocation prints help and forwards to `run` only for the legacy `--workdir`+`--prompt-file` shape (back-compat preserved). New flags: `--agent tool:name` (repeatable, mixes `claude:` and `codex:` in one call), `--result-dir <path>` (default `${XDG_STATE_HOME}/tmux-agent-tools/fanout/<run-id>/`, printed to stderr at start so callers can discover it), `--merge-mode {all|first-success}` (default `all`), `--summary-out PATH`. Consolidated JSON to stdout with per-agent status, result path, error, and final `ok`. Schema: `schemas/fanout-summary.schema.json`. Failure isolation: each child's `result.json` is preserved on disk even when siblings fail or time out — `--merge-mode first-success` does **not** kill remaining children. Wrapper exec failures now synthesize a `status:"error"` `result.json` immediately so the parent fails fast instead of hanging on the wait loop (previously, missing wrapper binaries caused a ~10-minute timeout). `scripts/test-fanout-run-smoke`: 33 sub-assertions covering 4 acceptance cases + legacy back-compat + schema-shape + exec-fail timing bound. Design doc: `docs/design-issue-184-fanout.md`. Daemon / async / supervisor-tree / cross-agent cancellation remain explicit deferrals.

- L5 approval gate runtime (#185 / PR #195). `wait-and-capture --pause-until-file <path>` is now a documented runtime contract, not just an argv smoke. While `<path>` is missing or empty, the wrapper blocks (1s poll). Decision file content: leading `approve` (case-insensitive) → resume + exit 0; leading `reject` → exit 7; other non-empty content → reject with diagnostic. `--pause-timeout <seconds>` triggers exit 8 on deterministic fail. While blocked, `$TMUX_AGENT_DIR/<name>/approval-status.json` reports `state: "awaiting_approval"` with the marker path; on resume it is replaced with the final state. Transcript records an `approval` event (`kind`, `decision`, `marker_path`, `decided_at`). Audit log (when enabled) emits `approval.approve`/`approval.reject`/`approval.timeout`. Existing callers without `--pause-until-file` are unaffected. Exit codes 7 and 8 are documented in `docs/ci-mode-exit-codes.md`. `scripts/test-approval-gate-smoke`: 20 sub-assertions covering all three decision paths plus `awaiting_approval` status visibility on both wrappers. Design doc: `docs/design-issue-185-approval-gate.md`. Webhook / exec handlers remain deferred.

- L5 DAG validation + topological execution (#186 / PR #190). `tmux-agent-dag <manifest.json>` now performs full graph validation before launching any task. Fails fast (exit non-zero) on missing dependency, duplicate task name, self-dependency, cycle (Kahn-based detection), and duplicate dependency within one task. Executes in computed topological order regardless of manifest order. Manifest schema (`schema_version: 1`) supports `fail_fast: true` (default; downstream tasks `skipped` on failure) and `fail_fast: false` (independent branches continue; only the dependent subtree skipped). Task names with spaces and special characters are supported via US (0x1f) / RS (0x1e) delimited dep storage — the v0.10.0 space-joined storage broke task names with whitespace and double-counted duplicate deps in in-degree computation. Final JSON summary on stdout + `--summary-out PATH`: `ordered_tasks`, `results[{name,status,result_path,error}]`, overall `ok`. `scripts/test-dag-validation-smoke`: 32 sub-assertions covering all 7 acceptance cases plus task-name-with-space, duplicate-dep rejection, and special-char names. Design doc: `docs/design-issue-186-dag-manifest.md`. YAML manifest, parallel execution, full `when:` expression engine remain explicit deferrals.

- L6 managed worktree lifecycle (#187 / PR #194). `--workdir-fresh` now uses managed naming `tmux-agent/<sanitized-agent>-<uuid8>` with worktree dirs under `${XDG_STATE_HOME:-$HOME/.local/state}/tmux-agent-tools/worktrees/`. Per-worktree metadata at `.tmux-agent-worktree/meta.json` (schema_version 1) records `source_repo`, `base_ref`, `agent_name`, `tool`, `created_at`, `path`, `branch`, `cleanup_policy` (`no-change-cleanup` default / `has-change-keep` / `always-keep`; override via `TMUX_AGENT_WORKTREE_POLICY`). The wrapper also writes a sibling `worktree.json` under `$TMUX_AGENT_DIR/<name>/` as a machine-readable surface and prints `fresh worktree: <path>` to stderr. New `tmux-agent-worktrees` binary with `list [--json]` and `prune [--dry-run] [--force]` subcommands; `prune` applies the cleanup policies and removes worktrees whose tmux session is dead. `doctor` gains `git` + `git worktree` capability checks. Legacy `fresh-worktree` marker remains for back-compat. `scripts/test-worktree-lifecycle-smoke`: 18 sub-assertions including a `$PATH`-survives regression check. Auto merge-back remains explicit deferral.

- L6 audit operator surface (#188 / PR #193). New `tmux-agent-audit` binary exposes `verify [--log PATH]`, `query [--since ISO] [--until ISO] [--tenant T] [--agent A] [--tool T] [--event E] [--log PATH]`, `rotate [--log PATH] [--force]`, and `path` subcommands. Wrappers gain `--audit-log [PATH]` flag and recognise `AUDIT_LOG=1` env (default path `${XDG_STATE_HOME:-$HOME/.local/state}/tmux-agent-tools/audit.jsonl`); existing `TMUX_AGENT_TOOLS_AUDIT_LOG=<path>` still works. Size-triggered rotation (`TMUX_AGENT_TOOLS_AUDIT_MAX_BYTES` default 10485760, `TMUX_AGENT_TOOLS_AUDIT_RETAIN` default 5). An advisory lock (flock when available, mkdir-fallback otherwise) guards rotate+append against concurrent appenders; an `audit.rotation` HEAD-link record preserves the hash chain across rename so `verify` is rotation-aware and tampering is still detected across rotated segments. Event schema (`schema_version: 1`) covers `wrapper.start`, `wrapper.stop`, `wrapper.send`, `hook.allow`, `hook.reject`, `hook.run`, `secret.read` (records `secret_name` + `backend` only — never the value), `approval.approve`, `approval.reject`, `approval.timeout`, `fuse.max_trigger`. Legacy event names are auto-namespaced to `wrapper.<verb>` for back-compat. Smokes: `test-audit-smoke` 16, `test-audit-query-smoke` 11, `test-audit-rotation-smoke` 12 (including a 2-appender + 1-rotator concurrency stress run). Design doc: `docs/design-issue-188-audit-surface.md`. Cross-host non-repudiation remains explicit deferral.

- L6 `--secret KEY=URI` URI backends + redaction (#189 / PR #192 + PR #198). `--secret` now accepts `file:<path>` (and bare `<path>` for back-compat with the v0.10.0 file-only form), `env-file:<path>` (dotenv loader), `op://<vault>/<item>/<field>` (1Password CLI via `op read`), and `keychain:<account>/<service>` (macOS `security find-generic-password`). **Missing backend CLI exits 4 in under 100ms** before any tmux session is created — preflight is hoisted to immediately after the `--secret` parse loop, so the failure path can never accidentally drift to "after session creation" (PR #198 made this explicit; the regression-proof smoke wraps the case in a 3s alarm assertion). Registered secret values are redacted from `capture` output and transcript events as `[REDACTED:KEYNAME]`. The matcher stores secrets as `KEY<TAB>BASE64(VALUE)<NEWLINE>` so newlines, NULs, and regex metacharacters in the secret cannot corrupt the redactor; substitution runs through `awk RS="\0"` so multi-line values (PEM keys, multi-line tokens) are scrubbed in full. `--secret-redact=false` bypasses redaction for debugging and prints a loud stderr warning. When audit is enabled, `secret.read {secret_name, backend}` is recorded — never the value. `scripts/test-secret-uri-smoke`: 26 sub-assertions including multi-line secret, trailing-newline, regex-meta values, and a `≤3s` timing assertion on the missing-CLI path. README + `skills/tmux-agent-tools/SKILL.md` document the safe `op://` usage example.

### Notes

- Two new binaries are installed by the existing `install-bin` mechanism: `tmux-agent-audit` and `tmux-agent-worktrees`. Both follow the same prefix/install conventions as the wrappers.
- Every new JSON surface carries `schema_version: 1` (fanout summary, fanout per-agent `result.json`, DAG summary, worktree `meta.json` / wrapper `worktree.json`, audit events, approval-gate status).
- Lint coverage gap tracked at #196: `scripts/lint-no-path-tied-locals` does not yet catch the multi-name `local path agent foo` form. Not a runtime issue post-PR #194's rename pass (zero tied-pair locals remain on `main` per a targeted grep) but planned for a separate follow-up.
- This release sits entirely within the v0.10.0 "no hidden autonomy" non-goal: every new surface is operator-explicit, synchronous, and creates no resident daemons or background supervisors.

## v0.10.0 - 2026-05-21

`v0.10.0` closes the entire issue backlog. All 33 GitHub issues from the original list are now closed. This release lands the L5/L6 batch (#112–#119) under the "no hidden autonomy" non-goal: every L5/L6 surface is synchronous, operator-explicit, with no resident daemons or shared cross-session state.

Total smoke coverage: ~440 sub-assertions across 21 smoke runners.



### Added




- L5 batch (#112 #113 #114): `tmux-agent-fanout` spawns N agents synchronously and waits for all to write `result.json` before emitting a consolidated payload (no daemon, no async). `tmux-agent-dag run <manifest.json>` walks a JSON-declared task DAG in topological order, BLOCKING after each task. `wait-and-capture --pause-until-file <path>` blocks after the marker match until the operator writes the gate file. All three respect "no hidden autonomy" — synchronous, operator-explicit, no resident processes. `scripts/test-l5-batch-smoke`: 6 sub-assertions.
- L6 batch (#115 #116 #117): `--on-exit-allow <regex>` rejects hook strings that do not match (#115; exit 3 on policy violation). `--secret KEY=PATH` reads file content into the session env so callers do not embed secrets in command lines (#116; missing file exits 4). `--workdir-fresh` creates a `git worktree add` of the target directory so the agent operates on its own copy (#117; non-git source exits 1). All three respect the "no hidden autonomy" non-goal: no daemons, operator-explicit invocation, synchronous side effects only. `scripts/test-l6-batch-smoke`: 14 sub-assertions.
- `TMUX_AGENT_TOOLS_AUDIT_LOG=<abs.jsonl>` opt-in audit log (issue #119). Each subcommand appends a JSONL event chained via SHA-256 to the previous (`prev_chain_hash` + `chain_hash` + `schema_version: 1`). Chain key derived from `/etc/machine-id` (Linux) / `IOPlatformUUID` (macOS) / `$HOME` (fallback) — no operator-managed key. `audit-verify <log>` walks the chain and reports tamper. No daemon, fully synchronous on each call path — respects "no hidden autonomy". `scripts/test-audit-smoke`: 16 sub-assertions covering append, chain shape, verify-ok, tamper-detection, env-unset no-op.
- `TMUX_AGENT_TOOLS_TENANT=<name>` env var appends a tenant suffix to the session prefix (issue #118). Operators on the same host get isolated session names + state dirs by exporting different tenant names — no shared state, no daemon, fully operator-explicit. New `tenant` subcommand on both wrappers prints the effective prefix. Respects the "no hidden autonomy" roadmap non-goal: tenant scoping is env-var only with no policy machinery. `scripts/test-tenant-smoke`: 6 sub-assertions.
## v0.9.0 - 2026-05-21

`v0.9.0` clears the entire L4/L7/L8 backlog with v1 slices. Closes 7 issues (#103, #111, #120, #122, #123, #127, #129) and lands two design docs (#167 L5/L6 policy-block, #170 v1-slice contracts). Only L5/L6 (#112–#119, policy-blocked per "no hidden autonomy") remain open.



### Added







- `tmux-agent-history` SQLite + FTS5 index tool (issue #129 v1 slice). Subcommands: `index <transcript>...`, `search <query>`, `show <name>`. Stores per-session metadata at `~/.tmux-agent/history.db`; full transcript body indexed via FTS5 unicode61 tokenizer. Time filters (`--since 7d`), cross-session rollups (`top --by cost`), and `diff` are deferred per design batch. `scripts/test-history-smoke`: 9 sub-assertions.
- `tmux-agent-dashboard [--watch] [--interval s] [--count n]` JSON snapshot tool (issue #123 v1 slice). Single JSON object per snapshot with totals + per-session payloads. `--watch` polls bounded by `--count`. Interactive ncurses TUI deferred per design batch. `scripts/test-dashboard-smoke`: 5 sub-assertions.
- `tmux-agent-cron` catalog tool (issue #122 v1 slice). Subcommands: `add`, `list`, `remove`, `show`, `history`. Schedules persist to `~/.tmux-agent/cron/schedules.jsonl`. Platform integration (launchd / systemd-timer / crontab) is deferred to v2 per design batch — operator reads the catalog from their own scheduler. `scripts/test-cron-smoke`: 12 sub-assertions.
- `checkpoint <name> <abs.tar.gz>` and `restore <input.tar.gz>` subcommands on both wrappers (issue #111 v1 slice). `checkpoint` snapshots the per-agent state dir + a 2000-line pane scrollback into a gzip-compressed tarball. `restore` is read-only: extracts to a scratch dir and prints contents. Spawning a fresh session from the checkpoint is deferred to v2 per design batch. `scripts/test-checkpoint-smoke`: 12 sub-assertions.
- `--ci` flag on `start` / `resume` (issue #120 v1 slice). Persists a per-agent marker at `$TMUX_AGENT_DIR/<name>/ci-mode` so future subcommands can branch on it. `docs/ci-mode-exit-codes.md` documents the stable exit code contract: 0/ok, 1/generic, 2/usage-error, 3/permission-wall, 4/secret-missing (placeholder), 5/schema-fail (placeholder), 124/timeout. Deferred to v2: JSON-by-default flip, `doctor --ci`, GH Actions example. `scripts/test-ci-mode-smoke`: 6 sub-assertions.
- `usage.jsonl` skeleton + `status --usage` aggregator (issue #103 v1 slice). `start`/`resume` now write a `{event: "usage_init", at, schema_version: 1}` line under `$TMUX_AGENT_DIR/<name>/usage.jsonl` (or `--usage <abs>` for a custom location). `status --usage <name>` reads the file, folds `input_tokens`, `output_tokens`, `cache_read_tokens`, `cache_write_tokens`, `cost_usd`, `turns` and emits a structured payload (`schema_version: 1`). v1 has no real CLI-tee mechanism (tracked in design doc) — every aggregate field is 0/null with an explanatory note. `scripts/test-usage-smoke`: 16 sub-assertions covering default path, custom `--usage` path, aggregator output, and relative-path rejection.
- `--record <abs.jsonl>` is now a documented alias for `--transcript` on `start`/`resume` (issue #127 v1 slice). `tmux-agent-replay fixture-validate <jsonl>` sanity-checks a transcript: all lines parse, all entries carry `schema_version:1`, all timestamps match ISO-8601 UTC, and at least one `start` event is present. Exit 0 on valid, exit 2 on validation failure. Output is structured JSON `{schema_version:1, ok, fixture, generated_at, checks[{name,status,detail}]}`. Replay TMUX_AGENT_FIXTURE replay-from-fixture mode remains deferred (depends on a fake-CLI driver — see `docs/design-remaining-backlog.md`). `scripts/test-fixture-validate-smoke`: 10 sub-assertions.
## v0.8.0 - 2026-05-21

`v0.8.0` ships safety + DX surfaces: max-runtime/idle fuses (#105), health-check ping (#128), result-schema validation (#125), session tagging (#124), webhook notify (#121). Also documents the L5/L6 policy-block roadmap amendment proposals (#112–#119 design batch).



### Added





- `tmux-agent-notify --webhook <url> [--format <generic-json|slack>] [--tag k=v]...` standalone tool (issue #121). Reads `$ON_EXIT_NAME` + `$ON_EXIT_CODE` from the calling shell (set by the #95 on-exit hook), POSTs a JSON envelope (`schema_version: 1`) with retry (3 attempts, exponential backoff). Slack format wraps as `{text, attachments[]}`. v1 ships generic-json + slack; discord/mattermost/teams are followups. Always exits 0 — notification is a side channel and must not break the agent contract. `--dry-run` prints the body without POSTing. `scripts/test-notify-smoke`: 16 sub-assertions.
- `--tag key=value` flag (repeatable) on `start` / `resume` (issue #124). Tags persist to `$TMUX_AGENT_DIR/<name>/tags.json` and are queryable via the new `tags <name>` subcommand on both wrappers. `tmux-agent-sessions list --tag key=value` filters the inventory; multiple `--tag` filters AND-combine. Key must match `[A-Za-z0-9_.-]+`; value is free-form. `scripts/test-tagging-smoke`: 10 sub-assertions covering persist+read, invalid-format rejection, and cross-session AND filtering.
- `--result-schema <abs.json>` flag on `start` / `resume` and `result --validate <name>` subcommand (issue #125). Lightweight v1 validator written in shell + jq: top-level `type`, `required` keys, and `additionalProperties: false`. Full JSON Schema draft-07 (refs, oneOf, nested properties) deferred to an ajv-cli followup. Validator output: `{schema_version: 1, present, valid, errors[{path, message}], body}`. Exit 0 on valid, exit 2 on invalid (distinct from exit 1 = file-missing). Ships example schema `schemas/result-status-summary.schema.json` matching the result-file contract from #107. `scripts/test-result-schema-smoke`: 32 sub-assertions covering valid, missing-required, extra-key, non-JSON, missing-file, relative-path rejection, non-existent-schema rejection. Design doc: `docs/design-issue-125-result-schema-validation.md`.
- `claude-tmux ping <name> [--timeout 10] [--json]` and the equivalent on `codex-tmux` actively probe the pane (issue #128). Sends a benign newline + Ctrl-U (which clears the input line — safe against turn-stealing) and waits for pane bytes to change. Exits 0 / 1 / 2 for ok / timeout / dead with rtt_ms reported. JSON output carries `schema_version: 1`. `scripts/test-ping-smoke`: 28 sub-assertions across both wrappers (live → ok, quiet → timeout, missing → dead, --timeout honored, rtt is non-negative int).
- `--max-runtime <seconds>` and `--max-idle <seconds>` safety fuses on `claude-tmux` / `codex-tmux` `start` (issue #105). A detached watcher process polls the pane and force-stops the agent when the threshold trips; sentinel writes `124` and a sidecar `<sentinel>.reason` records `max_runtime` or `max_idle`. `--on-exit` hooks receive `ON_EXIT_REASON` so callers can branch on cause. `stop` kills the watcher PID recorded at `$TMUX_AGENT_DIR/<name>/fuse.pid` to prevent zombies. `scripts/test-max-fuse-smoke`: 20 sub-assertions covering runtime trip, idle trip, idle reset on activity, watcher cleanup, both-flags-runtime-wins, and bad-value rejection. `--max-cost` deferred until #103 token telemetry lands.
## v0.7.0 - 2026-05-21

`v0.7.0` ships the runtime-safety + replay slice: advisory lock around concurrent send (#102), cross-session inventory watch events (#104), and the read-only `tmux-agent-replay` tool (#126 — `diff` + `redact`, with `run` deferred per acceptance).

### Added

- `tmux-agent-replay` tool with two read-only subcommands (issue #126): `diff` and `redact`. `diff <a.jsonl> <b.jsonl> [--json]` reports send delta, wait outcomes, marker sequences. `redact <in.jsonl> --output <out>` strips secrets via default regex set (AWS keys, GitHub tokens, api_key=, password=, Bearer) plus caller `--pattern`. `run` deferred per acceptance. `scripts/test-replay-smoke`: 21 sub-assertions.

- Advisory lock around `send` / `send-wait-literal` to prevent concurrent input races (issue #102). Each agent gets a `$TMUX_AGENT_DIR/<name>/send.lock` mkdir-style lock with stale-PID recovery (dead PID files are reclaimed automatically). Helper `send_lock_around` is shared across both wrappers and supports `--retry N` (default 50) `--retry-delay s` (default 0.1). Smoke `scripts/test-send-lock-smoke` covers: concurrent acquirers serialize, stale PID recovery, missing-agent-dir tolerance, and inner-command return-code propagation across both wrappers (10 sub-assertions).
- `tmux-agent-sessions watch` event subscribe mode (issue #104). Bounded foreground polling loop that diffs successive `inventory_json_array` snapshots and emits one JSONL line per state transition: `session_added`, `session_state_changed` (with `from` / `to`), and `session_removed`. Every event carries `schema_version: 1`, `tool`, `name`, `session`, and ISO-8601 UTC `at`. Flags reuse the existing list filters (`--tool`, `--name`, `--state`) plus `--count <n>` (default 0 = unlimited, Ctrl-C to stop) and `--interval <s>` (default 2). First tick is silent (no prior snapshot); silent ticks emit nothing. Reuses `list --json` state discovery — no new inventory code path. `scripts/test-sessions-watch-smoke`: 10 sub-assertions covering first-tick silence, `session_added` on new session, silent stable ticks, transition events on stop, `--count 0` parsing, and bad-arg rejection. Implementation note: `local foo` on a re-entered scope prints the existing value in zsh, so all scalar locals are declared once outside the polling loop.

## v0.6.0 - 2026-05-21

`v0.6.0` is the contracts + lifecycle + observability release. Closes 17 issues (#95–#101a, #106, #107, #110, #132, #135, #139, #140, #141, #143, #144). Every JSON surface now carries `schema_version: 1`. Total smoke coverage: 308 sub-assertions across 11 runners.

### Added

- Transcript now records `wait_*` events (issue #141 — followup from #100). Each of `wait`, `wait-text`, `wait-literal`, `send-wait-literal`, and `wait-and-capture` emits one JSONL event when it completes with `{schema_version: 1, event, name, outcome, needle, timeout_seconds, at}`. `outcome` is `matched`, `timeout`, `stable` (for `wait`), or `session_gone` (wait-and-capture only). Only fires when `--transcript` is configured. `scripts/test-transcript-smoke`: 38 → 46 sub-assertions covering matched + timeout outcomes for wait-literal / wait-text plus schema_version validation across the new event types.
- `--strip-ansi` now strips OSC, DCS, APC, PM, and SOS escape sequences in addition to CSI/SGR (issue #135 — followup from #96). Single sed pipeline; out-of-scope: 8-bit C1 controls. `scripts/test-capture-smoke` 26 → 48 sub-assertions adding one synthetic example per category and asserting both introducer removal and visible-body survival. README + design doc remove the "known gap" caveat.
- `--transcript-text-truncate <N>` opt-in flag on `start` / `resume` (issue #140). When set and a `send` event's text payload exceeds N bytes, the transcript records `text: "[truncated, original X bytes]"` plus `text_sha256` (hex) and `text_bytes` (integer) instead of the verbatim payload. Default behavior unchanged: text embedded verbatim with `text_sha256: null`. Threshold persists per agent under `$TMUX_AGENT_DIR/<name>/transcript-truncate`. `scripts/test-transcript-smoke` adds 14 sub-assertions (passthrough on short text, hash + bytes on long text, non-integer + zero rejection).
- `status --json` now carries `schema_version: 1` (issue #143). Retrofit only — no field shape change. Aligns `status --json` with the convention established by #96/#97/#99/#100/#142 so consumers can detect contract version on every JSON surface. `scripts/test-liveness-smoke` now asserts the new field per wrapper (34 → 36 sub-assertions).
- Graceful degrade on liveness-state write failures (issue #144). The four `#98` writers (`record_started_at`, `marker_seen_add` append, `marker_seen_add` FIFO cap, `update_pane_hash`) now run inside a subshell with `2>/dev/null || true`. Under read-only `$TMUX_AGENT_DIR/<name>/` (disk-full, permission-denied, NFS read-only mount), `status --json` continues to emit valid JSON with degraded values (null timestamps, stale hash) instead of crashing the caller. The subshell wrapper is necessary because zsh emits redirect-open errors from the SHELL itself (`update_pane_hash:24: permission denied`) which `2>/dev/null` on the printf line alone does NOT catch. `scripts/test-liveness-degrade-smoke` locks this with 4 sub-assertions across both wrappers (status --json exit code + valid JSON under chmod 555 agent dir).
- `claude-tmux start --dry-run` and `codex-tmux start --dry-run` perform pre-flight checks without creating a tmux session or launching the CLI (issue #110). Emits JSON `{schema_version: 1, tool, name, directory, ok, checks[]}` with per-check `{name, status: pass|fail|skip, detail}`. Checks: workdir_exists, tmux_binary, agent_cli_binary (picks correct env var by tool name — no cross-fallback), session_not_in_use (only with `--exact`), sentinel_path (absolute + writable parent + not pre-existing), on_exit_pairing (`--on-exit` requires `--sentinel`), transcript_path (absolute + writable parent + not pre-existing, no file creation). Exit 0 on all-pass, exit 2 on any failure. Side-effect free: `require_bins` and `write_tmux_conf` are gated after dispatch. Scope is `start` only. `scripts/test-dry-run-smoke`: 36 sub-assertions across both wrappers.
- `claude-tmux help <subcommand>` and `codex-tmux help <subcommand>` print a focused per-subcommand cheatsheet instead of the full multi-page usage (issue #106). Topics: start, resume, start-ssh, attach, send, send-wait-literal, wait, wait-text, wait-literal, wait-and-capture, capture, result, status, list, stop, doctor, self-test, help. Unknown topic exits 2 with the topic list. `scripts/test-help-smoke` covers all topics + fallback + unknown-topic dispatch across both wrappers (42 sub-assertions). `skills/tmux-agent-tools/SKILL.md` gains a scenario → command table linking each scenario to the issue that introduced it.
- `--sentinel <abs-path>` and `--on-exit <shell-cmd>` flags on `claude-tmux` and `codex-tmux` `start` / `resume` for event-driven completion signaling (issue #95). After the wrapped CLI exits, the wrapper atomically writes the decimal exit code to the sentinel file and optionally runs the hook with the exit code and agent name as arguments. Hook stdout/stderr is captured to `<sentinel>.hook.log`. Pre-existing sentinel aborts start; relative paths are rejected; `--on-exit` without `--sentinel` warns and is ignored.
- `--sentinel-keep` flag to retain the sentinel file across `stop` (default removes it).
- Docs: `docs/design-issue-95-event-driven-completion.md` and `docs/implementation-notes.md` capture the design and the decisions made during implementation.
- `--strip-ansi`, `--since-marker <text>`, and `--json` flags on `claude-tmux` / `codex-tmux` `capture` for token-efficient post-processing (issue #96). `--strip-ansi` removes CSI/SGR sequences (known gap: does not strip OSC/DCS/APC/PM/SOS — documented in the design doc). `--since-marker` keeps only lines after the LAST occurrence of the literal text, returning empty / `marker_found: false` when missing. `--json` wraps output as `{name, session, lines_requested, marker_found, stripped_ansi, lines}`.
- `scripts/test-capture-smoke` covers the new flags with 24 sub-assertions (raw / strip / since-marker / JSON / missing-marker / missing-value) against both wrappers.
- Result-file convention: `start` and `resume` export `TMUX_AGENT_NAME` and `TMUX_AGENT_RESULT` into the pane so the agent CLI can write a structured result to a conventional path (`$TMUX_AGENT_DIR/<name>/result.json`). Stale `result.json` is cleared at start. (issue #97)
- `result <name>` subcommand on both wrappers. Supports `--field <jq>` for single-value extraction, `--wait <seconds>` for polling until the file appears, and `--json` for metadata-wrapped output (`{schema_version, path, present, bytes, mtime, body}`). Missing file: exits 1 in text mode, `present: false` in JSON mode.
- `scripts/test-result-smoke` covers the new env injection and subcommand with 18 sub-assertions across both wrappers.
- `wait-and-capture` combined subcommand on both wrappers (issue #99). Replaces the two-step `wait-literal X` + `capture --strip-ansi --since-marker X` pattern with a single call. Flags: `--marker <text>` (required), `--literal` / `--regex` (default regex), `--timeout <s>`, `--tail <n>`, `--strip-ansi`, `--since-marker <text>` (defaults to `--marker`), `--json` (schema_version=1 with `reason: matched | timeout | session_gone`), `--no-timeout-error` (decouples soft-timeout from `--json` per partner R3 review).
- `scripts/test-wait-and-capture-smoke` covers literal/regex match, timeout exit-code semantics, JSON reason field, session_gone case, and missing-value rejection across both wrappers — 28 sub-assertions.
- Single-agent JSONL transcript: `--transcript <abs-path>` on `start` / `resume` records `start`, `send`, `capture`, `stop` events (one JSON object per line, `schema_version: 1`, ISO-8601 `at` timestamp). Transcript path is remembered per agent under `$TMUX_AGENT_DIR/<name>/transcript-path`. Pre-existing transcript aborts start to prevent mixed-run noise. (issue #100)
- `scripts/test-transcript-smoke` verifies env-injection + four events + stale rejection + missing-value rejection across both wrappers — 20 sub-assertions.
- `status --json` now reports five additive liveness fields: `started_at`, `last_change_at`, `idle_seconds`, `bytes_in_pane`, and `marker_seen` (string array). Markers from `wait-literal` / `send-wait-literal` are recorded; regex `wait-text` is intentionally not. Existing field shape unchanged. (issue #98)
- `scripts/test-liveness-smoke` covers ISO-8601 timestamps, byte counting, idle growth, marker recording, dedup, and null-on-missing-session — 28 sub-assertions across both wrappers.

### Notes

- Sentinel support is wired into local `start` and `resume` for both wrappers; `start-ssh` sentinel support is pending a separate design decision on remote-vs-local sentinel placement.
- The sentinel format is plain decimal exit code plus newline by design; structured telemetry stays a separate artifact (see roadmap L3 issues).

## v0.5.0 - 2026-05-17

`v0.5.0` is the observability and multi-session composability release.

### Added

- `tmux-agent-sessions list --watch --json --count N --interval S` for bounded inventory polling without creating a daemon.
- Wrapper `status --json` now includes nullable `exit_code` detail parsed from wrapper exit markers.
- `tmux-agent-dialogue validate-transcript --schema-version 1` for explicit transcript contract validation.
- `tmux-agent-dialogue --on-blocked-trigger <path>` for local blocked-session trigger artifacts.
- `tmux-agent-dialogue summarize --output-format json` for structured summary output while keeping Markdown as the default.
- Participant profile `timeout` values for per-agent bounded dialogue waits.
- `github-comment --edit-existing <comment-id>` for explicitly updating a known GitHub issue comment instead of appending.

### Changed

- Cleanup preview JSON coverage now asserts scriptable cleanup decisions for owned sessions, tool filters, name filters, unrelated sessions, and execute-mode rejection.
- Summary-file comment coverage now includes empty summary files and `--max-bytes` truncation behavior.
- GitHub comment helpers remain dry-run by default; posting or editing still requires explicit `--post-github-comment`.

### Notes

- Default CI remains credential-free and uses fake participants.
- Real Codex/Claude runs remain manual release evidence, not default pull-request checks.
- Homebrew Formula stable URL and SHA-256 should be bumped in a follow-up PR after the `Release` workflow creates the `v0.5.0` tag and summary.

## v0.4.0 - 2026-05-16

`v0.4.0` is the automation-readiness release.

### Added

- `tmux-agent-sessions list --json` now reuses wrapper status for Claude/Codex rows and reports a derived `state`.
- `status --json` now includes bounded diagnostic tail lines through `last_capture_lines`.
- `status --json` now includes diagnostic prompt fields: `confirmation_detected` and nullable `blocked_reason`.
- `tmux-agent-dialogue handoff` for bounded two-turn context transfer with local transcript and optional summary output.
- `github-comment --summary-file` for reusing a pre-rendered local Markdown summary body.
- `tmux-agent-dialogue pair-review --swap` for reversing proposal/review speaker order without changing participant definitions.
- Participant profile `env` support for generic per-session environment variables passed into local tmux sessions.

### Changed

- Session inventory and cleanup previews use wrapper-backed running/exited state instead of assuming every owned tmux session is running.
- Status diagnostics remain bounded, best-effort, and non-authoritative; prompt detection never auto-accepts or interacts with prompts.
- Handoff and summary-file flows stay local by default, with GitHub posting still requiring explicit `--post-github-comment`.
- Participant profile env is validated before session start, remains profile-scoped, and is documented with SSH caveats rather than treated as a secret transport.

### Notes

- Default CI remains credential-free and uses fake participants.
- Real Codex/Claude runs remain manual release evidence, not default pull-request checks.
- Homebrew Formula stable URL and SHA-256 should be bumped in a follow-up PR after the `Release` workflow creates the `v0.4.0` tag and summary.

## v0.3.0 - 2026-05-16

`v0.3.0` is the session hygiene and transcript usability release.

### Added

- `tmux-agent-sessions` for inspecting and cleaning up owned tmux-agent-tools sessions with preview-first cleanup.
- `tmux-agent-dialogue validate-transcript` for local JSONL transcript validation before summarizing or sharing.
- Failure classification for dialogue failure events, including conservative `failure_type` values such as `marker_timeout` and `session_missing`.
- Sharing controls for transcript summaries and GitHub comment bodies: `--max-lines`, `--max-bytes`, and repeated `--redact-pattern`.
- Stable `status --json` fields for both `claude-tmux` and `codex-tmux`.
- Participant profiles for reusable local or SSH-backed dialogue participants.
- `critic` preset for bounded critique/response loops.
- Manual `v0.3.0` release evidence for real Codex/Claude wrapper and bounded dialogue smoke checks.

### Changed

- Transcript summary and GitHub comment rendering use a generic `transcript` label unless a preset explicitly sets its own label.
- Wrapper and dialogue capture now join tmux soft-wrapped screen lines before matching or writing transcript text.
- Copy-mode keyboard and mouse-drag copy paths now use the same clipboard selection behavior.
- Clipboard behavior can be forced with `CLAUDE_TMUX_CLIPBOARD` or `CODEX_TMUX_CLIPBOARD` (`auto`, `internal`, or a custom copy command).

### Notes

- Default CI remains credential-free and uses fake participants.
- Real Codex/Claude runs remain manual release evidence, recorded without committing raw real-agent transcripts.
- Homebrew Formula stable URL and SHA-256 should be bumped in a follow-up PR after the `Release` workflow creates the `v0.3.0` tag and summary.

## v0.2.0 - 2026-05-16

`v0.2.0` is the first stable orchestration release.

### Added

- `tmux-agent-dialogue` for bounded two-party tmux dialogues with JSONL transcripts.
- `pair-review` preset for local proposal/review loops.
- `summarize` and `github-comment` helpers for transcript summaries; GitHub posting is dry-run by default and requires `--post-github-comment`.
- Participant-scoped remote dialogue options through existing `start-ssh` wrappers.
- `send-wait-literal` and `wait-text --literal` for stale-marker-safe orchestration.

### Changed

- Stable Homebrew install now includes `tmux-agent-dialogue`.
- CI covers fake dialogue, pair-review, summary rendering, GitHub comment dry-run behavior, and post command shape without real credentials.

### Notes

- Real `codex`/`claude` dialogue runs remain manual release evidence, not default CI.
- GitHub publishing remains explicit opt-in; local transcript and summary generation are the default paths.

## v0.1.0 - 2026-05-16

Initial public MVP.

### Added

- `claude-tmux` and `codex-tmux` wrappers for named local tmux sessions.
- `start-ssh`, `send`, `wait`, `wait-text`, `wait-literal`, `capture`, `status`, `doctor`, `self-test`, and `stop` commands.
- `skills.sh` compatible skill package.
- Homebrew formula for stable and `--HEAD` installs.

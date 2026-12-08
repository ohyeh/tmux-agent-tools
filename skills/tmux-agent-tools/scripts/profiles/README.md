# agent-tmux CLI profiles

Declarative per-CLI profiles. **This directory is the canonical source of
per-CLI defaults**: `claude.conf`, `codex.conf`, `agy.conf`, `cursor.conf`,
and `grok.conf` mirror the legacy in-script preset table, which is frozen and
only acts as a fallback when this directory is missing. New CLIs are added as
profiles, not as code.

`agent-tmux <cli> ...` looks for `<cli>.conf` in:

1. `--profile-dir <dir>` (use-time flag, e.g. a user-managed profile repo)
2. `$AGENT_TMUX_PROFILE_DIR`
3. `~/.config/agent-tmux/profiles` (or `$XDG_CONFIG_HOME/agent-tmux/profiles`)
4. this directory (bundled defaults)

`agent-tmux <cli> --profile <path-or-name> ...` loads that profile: a path is used as-is; a bare name is resolved as `<name>.conf` (then `<name>`) through the same search order. It bypasses the `<cli>.conf` lookup and loads the named
exact file. The first match wins and overrides the built-in preset for that
CLI.
Files are plain `key=value` (never sourced, so they cannot execute code).
Env vars (`<NS>_TMUX_*`, `AGENT_TMUX_*`, bare `<NS>` binary override) still
take precedence over profile values.

## Supported keys

| Key | Meaning | Example |
| --- | --- | --- |
| `bin` | binary name or absolute path | `bin=agy-local` |
| `env_ns` | env namespace (uppercased) | `env_ns=GEMINI` |
| `prefix` | tmux session prefix | `prefix=gemini-cli` |
| `launch_flags` | flags appended at launch; the durable per-CLI mechanism for a default model (e.g. `--model`). For a one-run override use `start --model <m>` instead. | `launch_flags=--yolo --model gpt-5-codex` |
| `resume_keyword` | resume subcommand/flag | `resume_keyword=--resume` |
| `heuristic_family` | `claude`, `codex`, or `generic` pane-heuristic baseline. For `mcp__tmux-agent__assign` it also says how a `bin` that is not a proven program name (a wrapper script on PATH) takes its task on hc: `claude` or `codex` reaches hc, `generic` stays on tmux | `heuristic_family=generic` |
| `usage_kind` | usage text label | `usage_kind=CLI` |
| `approval` | `prompt` (default) or `auto`; controls profile-level approval behavior | `approval=prompt` |
| `result_required_fields` | comma-separated default required fields for `result wait-required` | `result_required_fields=status,summary` |
| `result_path_via_prompt` | `true`/`false`; prepend the literal result path to prompt sends | `result_path_via_prompt=true` |
| `pattern_busy` | ERE overriding busy detection (`active_spinner`/`tool_active`) | `pattern_busy=(thinking\|generating)` |
| `pattern_permission_prompt` | ERE matched (case-insensitive) against pane text → `permission_prompt` | |
| `pattern_approval_prompt` | ERE → `approval_prompt` | |
| `pattern_login_prompt` | ERE → `login_prompt` | |
| `session_id_pattern` | grep-compatible ERE to extract the CLI's internal session UUID from pane output; enables `resume` when matched. **Sensitive** — UUID is a resume capability; treat as non-shareable. Leave unset when the CLI output format is unknown or unstable; resume falls back to tmux supervision only. | `session_id_pattern=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}` |
| `exec_mode` | `interactive` (default) or `oneshot`. `interactive` starts the CLI in a tmux pane as usual. `oneshot` runs the CLI once headlessly: completion = process exit, and a contract-valid `result.json` (status, summary, exit_code, stdout_path) is synthesized at exit unless the worker wrote its own. | `exec_mode=oneshot` |
| `prompt_delivery` | `paste` (default) or `file-ref`. How `assign` hands over the task in interactive mode. `file-ref` composes scope-guard + result-path + body into `$TMUX_AGENT_DIR/<name>/prompt.md` and sends ONE line naming it — for TUIs that submit on every newline (agy split one pasted prompt into 12 inputs, 2026-09-08). | `prompt_delivery=file-ref` |
| `preflight_flags` | argv for the launch probe run by `preflight` and `assign` step 0 (default `--version`; empty disables). Must be side-effect-free and must exit. | `preflight_flags=--version` |
| `prompt_via` | `paste` (default) or `argv`. How the prompt is delivered in oneshot mode. `paste` sends via tmux send-keys; `argv` passes the prompt as a shell-quoted positional argument. Ignored in interactive mode. | `prompt_via=argv` |
| `prompt_flag` | Optional string. Flag prepended to the prompt argv in oneshot mode (e.g. `-p`, `--print`). May be empty; when empty the prompt is the bare positional argument. Ignored in interactive mode. | `prompt_flag=-p` |
| `headless_flags` | Flags used **instead of** `launch_flags` when the caller passes `start --headless`, so one profile serves both interactive and headless starts. Built in for claude (`--dangerously-skip-permissions` + `-p`) and codex (`exec --dangerously-bypass-approvals-and-sandbox`); any other CLI must set `headless_flags` and/or `headless_prompt_flag` or `start --headless` exits 2. | `headless_flags=exec --noninteractive-flag` |
| `headless_prompt_flag` | Prompt flag used instead of `prompt_flag` under `start --headless`. May be empty (bare positional prompt). | `headless_prompt_flag=-p` |
| `session_id_capture` | Capture mechanism for the CLI's internal session ID. `off` (default) — no capture. `supplied` — caller supplies the ID at session creation. `transcript` — ID is extracted from the CLI's output transcript. This is a mechanism enum, **not** a per-CLI source list; bundled profiles leave this unset (defaults to `off`). | `session_id_capture=off` |

## Examples

Start from the generic template (`profile.conf.example` in this directory),
which documents every supported key with inline guidance:

```
mkdir -p ~/.config/agent-tmux/profiles
cp skills/tmux-agent-tools/scripts/profiles/profile.conf.example ~/.config/agent-tmux/profiles/<cli>.conf
agent-tmux <cli> doctor          # verify the profile loads
agent-tmux <cli> start --exact --dry-run <name> <dir> 'ping'   # inspect invocation
```

Use a differently named binary on this machine only
(`~/.config/agent-tmux/profiles/agy.conf`):

```
bin=agy-local
```

Migration note: unlisted CLIs now default to `generic` instead of Codex-family behavior. Generic means no provider-key inheritance, no `--yolo`, and `result_path_via_prompt=true`; set those fields explicitly if a custom CLI needs the old Codex-like behavior.

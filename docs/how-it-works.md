# How it works

[All guides](../README.md#guides)

This is how a full team works a task. New projects start in [project manager mode](tickets.md#project-manager-mode-one-pm-with-subagents) instead, where one main agent plans and builds in one session and only the check is apart.

```
 you ──task──▶ planner plans ──baton──▶ a reviewer checks the plan
                                            │ blocking findings? back to the planner (capped)
                                            ▼
          a reviewer checks the code ◀──baton── developer builds (on its own branch)
                    │ blocking findings? back to the developer (capped)
                    ▼
                  done: changes waiting for you to keep or throw away
```

- **A baton, not a chat log.** Every step writes a short shared record, the baton, so nobody starts cold. Each step ends with a structured summary (checked against a schema). The next agent gets it first, in its prompt and as `baton.md` / `baton.json` on disk.
- **Review in both directions, plans included,** with any mix of members you set.
- **A budget on every loop.** Findings are `blocking` or `minor`. The loop stops when no blocking findings are left, or at `maxRounds` (default 2), so a review loop can't quietly use up your plan.
- **Swap on limits.** When one agent reports a usage limit, another picks up the baton. If all are out, the run pauses and says when the first limit resets; the app picks it back up by itself then, unless its ticket was closed or has a newer run. The next ticket in that line waits with it.
- **Ride out hiccups.** A dropped connection, a busy server or a CLI that falls over gets two more tries before the run pauses, and nothing is lost. Closing the app mid-run ends the agents' programs and pauses the task, ready to pick up next time.
- **Its own branch.** The building agent works on an `ai-connectors/<run>` branch in a separate git worktree, never in your checkout, and a safety check looks for keys, password files and huge files before anything is kept.
- **One set of instructions.** `AGENTS.md` is the source and `CLAUDE.md` imports it, so the agents stop drifting apart.

Tools like Orca and Emdash run many agents side by side. Making different agents work on **one** task together is still done by hand: you copy the plan from one window to the other, paste review comments back and re-explain decisions every time. Cornerdesk does that relay for you.

## What it needs

- The official [Claude Code](https://code.claude.com/docs) CLI (`claude`), the [Codex](https://developers.openai.com/codex) CLI (`codex`), or both. The app can install them and start their own sign-in: press **Install** or **Connect** on the start page or in Settings, under **Your AIs**. With only one, see [Using only Claude](team.md#using-only-claude).
- git (optional, but needed for the separate worktree and for Keep and Push)
- Node.js 22.12 or newer for the app window. The command line is tested on Node.js 20 and 22.

Windows is the main platform, and every change is tested on Windows as well as Linux. Claude Code and Codex installed with npm work as they are: Cornerdesk reads npm's `claude.cmd` and `codex.cmd` wrappers and runs the program behind them directly, so no shell ever sees your prompt. Native installs (`claude.exe`) work too. If yours lives somewhere unusual, set `AI_CONNECTORS_CLAUDE_BIN` or `AI_CONNECTORS_CODEX_BIN` to the program's path. Prompts go to the agents on standard input, so long ones fit Windows' command-line limit.

Cornerdesk only starts the official CLIs on your machine. It never reads, stores or forwards your login tokens. Check each provider's current terms for how you may use your subscription or API key with automation.

## What each agent may do

| Step | Claude Code | Codex |
| --- | --- | --- |
| Plan, any review | Read, Grep, Glob and read-only `git` commands. Edit and Write are blocked. | `--sandbox read-only` |
| Build, fix | Edits accepted automatically, plus the test command (yours, or the one QA found). Nothing else in the shell. | `--sandbox workspace-write` |

Each agent keeps its own session across the run (`--resume` for Claude, `codex exec resume` for Codex), so it remembers its own earlier steps. The baton is how it learns what the other one did.

## The baton

Every step updates `.ai-connectors/runs/<run>/`:

```
run.json        the run's state, used by status and resume
baton.json      the shared record, checked with zod
baton.md        the same record for people
plan.md         the latest plan
steps/*.json    each step's raw answer
log.jsonl       every event, which the office view reads
```

```json
{
  "goal": "Add rate limiting to the login endpoint",
  "phase": "build", "role": "review", "round": 1, "agent": "claude",
  "decisions": ["Use the existing Redis client", "Limit by IP and by email"],
  "filesChanged": ["src/auth/login.ts", "src/auth/login.test.ts"],
  "tests": { "command": "npm test", "passed": true },
  "openFindings": [{ "severity": "blocking", "file": "src/auth/login.ts", "note": "The limit resets on every deploy" }],
  "next": "Fix the 1 blocking finding below."
}
```

Files changed in a build come from `git`, not only from what the agent says it changed.

## What to know

Version 0.2 is not released yet. Every change is tested on Windows and Linux, including end-to-end runs of the built CLI against stand-in `claude` and `codex` programs; [CHANGELOG.md](../CHANGELOG.md) lists what's new.

- The adapters follow each CLI's documented headless output (`claude -p --output-format stream-json --verbose --json-schema`, and `codex exec --json --output-schema` plus Codex's session log for rate limits). They aren't run against the live CLIs in CI, because that would spend real usage; `ai-connectors doctor --live` is how you check them on your own machine. If a CLI's output changes, `test/fixtures` is where to update the samples.
- Usage limits are spotted from the CLIs' error messages, which is best-effort.
- The usage percentages follow the formats documented for Claude Code's Agent SDK and seen in Codex session logs. Neither CLI promises those formats will stay the same, so a reading can go missing after an update; the tracker then shows no percentage rather than a wrong one.
- Codex reports tokens, not dollars, so the office shows tokens for Codex.
- The desktop app's screens and server are tested and the installers build in the Release workflow, but the Electron window itself has not been opened in CI, and the installers are unsigned.

## Roadmap

1. An MCP server (`connectors_handoff`, `connectors_review`) so either agent can call the other from inside its own session.
2. A Claude Code plugin with `/ai-connectors` commands.
3. A recipe gallery: "second opinion on a PR", "refactor with a reviewer", "write tests first".

# Your team

[All guides](../README.md#guides)

A new project opens with five offices and nobody in them:

| Office | What it does | How it works |
| --- | --- | --- |
| **Software** | Plans, builds and checks your code | Tickets on their own branch |
| **Design** | Screen ideas, wording and style guides | Files in its own folder |
| **Marketing and social media** | Posts, campaigns and content plans | Files in its own folder |
| **Research** | Finds, compares and sums up, with web search | Files in its own folder |
| **Customer support** | Replies, help pages and FAQs | Files in its own folder |

A new project shows a hiring list in the chat and on the Software room: pick which AI does the work, then add a project manager, which is all it needs. Developer and QA are optional, and a designer, DevOps and more developers are offered after. The list says **Needs a project manager**, then **Ready for tickets**. Ask for a change before that and your message stays in the box while the form for the missing job opens; no AI starts. **Or use the ready-made team** hires for you in one press.

Software is the main office: it comes first, and the chat goes there unless you pick another. You can rename any office, remove any but Software, and have up to 8. The other four each have a job of their own (visual designer, social media marketer, researcher and support writer), and one worker is enough there. Their folder isn't part of your git project, and they can't post, email or use design apps. Research can search the web; it reads what a search returns and opens only the documentation sites Claude Code trusts by itself. Each search uses more tokens, so the office's box in the picture's designer has a switch for it, **Can search the web**, which works for the other three too. In a project you made before this, turn it on there. An empty office uses no tokens: a message to it opens the form for the worker it needs, and what you typed stays. On a Pro plan the first worker in a second office shows the token warning first. A project you already have doesn't change; **Add the five offices** on its Team page adds the ones it lacks.

There are no AI agents at the start, only the shared brain (`team: { members: [] }` in `ai-connectors.yaml`). You add each agent yourself, give it its own name, and pick a job for it; sending a task before there's anyone to do it says how to add one instead of failing, while "remember that ..." works from the start. `ai-connectors init --classic` keeps the older start, where Claude and Codex share the work with no team.

**Jobs for a new worker.** `ai-connectors team jobs` (or **Add a worker** on the Team page) lists ready-made jobs: project manager, front-end, back-end, full-stack and mobile developer, UI/UX designer, software architect, code reviewer, QA engineer, security reviewer, DevOps engineer, data engineer, technical writer and helper, and the four jobs of the other offices. Each fills in the roles it plays, a description of how it works, the skills that suit it (ticked when they're on this computer) and a name like Pixel or Atlas; change any of it before you save. `ai-connectors team add "Pixel" --as frontend --cli claude` does the same from the terminal, and `--cli` takes any agent the project adds, like `ds-pro`. A team can be saved while it's still missing someone; a run says which step has nobody (for example "Nobody in the team plans yet, so the plan step can't run").

Instead of one Claude and one Codex, you can set up a team: each member has a name, the CLI that runs it, a model, and one or more roles. For example, one Opus that codes, another Opus that plans, and Astra on Codex planning at the same time:

```bash
ai-connectors team set "Opus coder:claude:opus:code" "Opus planner:claude:opus:plan,review" "Astra:codex:astra:plan,review"
```

That writes this to `ai-connectors.yaml`:

```yaml
team:
  members:
    - { name: Opus coder, cli: claude, model: opus, roles: [code] }
    - { name: Opus planner, cli: claude, model: opus, roles: [plan, review] }
    - { name: Astra, cli: codex, model: astra, roles: [plan, review] }
  leadPlanner: Opus planner   # null: the first planner
  mergePlans: auto            # or pick
  maxAtOnce: 4                # most members on one step at once
  backups:                    # who takes a role when everyone with it runs low
    plan: Astra
    code: Astra
```

How a run uses the team:

- **Plan.** Every planner writes its own plan at the same time. Then the lead planner reads all of them and merges them into one, saying which disagreements it settled. With `mergePlans: pick` the run waits instead, and you choose: `ai-connectors resume <run> --pick 2`, or the plan cards in the app. Leave out `--pick` to have them merged after all. Every planner's own plan is kept with the run.
- **Review.** Everyone with the review role checks the work at the same time, each with a focus, and their findings are merged.
- **Build.** The first coder builds. With two or more coders, the plan is split into parts and each coder builds one, on whichever CLI it runs on, as with [helpers](#more-agents-per-side). The planner names an owner for each part from the coders' job titles, so the frontend developer gets the page and the backend developer the API.
- **Chat.** Questions go to the first member with the answer role, changes to the first coder, and a reviewer checks the change, preferring one on the other CLI. With job titles, the member whose job fits the message takes it first: "fix the button CSS" goes to the frontend developer, "add an API endpoint" to the backend developer, and the reviewer whose job fits (DevOps for a CI change) looks first. `@Name` picks a member.
- **Limits.** A member whose CLI is near or at its limit sits out, and the next member with the role takes over. When everyone with a role is low, the role's backup takes it (for example, if the Opus planner is out, Astra plans). With no backup, anyone in the team with usage left stands in. All of this needs `swapOnLimit` on. Members on one CLI share that account's usage, so a backup helps most on the other CLI; `doctor` says so when it doesn't.

The `team` command: `list`, `jobs`, `set`, `add "<name>" --cli codex --model luna --roles review` (with `--skills a,b` and `--about "..."` if you like), `remove`, `model`, `roles`, `skills "<name>" a,b` (or `none`), `about "<name>" "what it does"`, `title "<name>" "Frontend developer"` (or `none`), `preset software`, `git "<name>"` (or `none`: who writes commit messages), `lead`, `merge auto|pick`, `max <n>`, `backup plan "Astra"` (or `backup plan none`), `from-agents` (turns today's Claude, Codex and helpers into an equal team) and `off`. The app has a Team page with the same choices. `doctor` lists the team and warns about gaps, like nobody reviewing.

### Job titles and the software team preset

A member can have a job title, like "Frontend developer", and extra words for what it works on, like `payments` or `src/admin`. Titles steer the work as above: each title brings its own words (a frontend developer knows CSS, components and pages are its job; a backend developer knows APIs, databases and migrations), and your words add to them. In `ai-connectors.yaml` they're `title:` and `focus:` on a member.

**The software team** on the Team page (or `ai-connectors team preset software`) fills in six members:

| Member | Job title | CLI and model | Roles | Skills it suggests |
| --- | --- | --- | --- | --- |
| PM | Project manager | Claude, Opus, high effort | plans (lead planner), answers | brainstorming, writing-plans; caveman offered |
| Frontend | Frontend developer | Claude, Sonnet, high effort | codes, answers | test-driven-development, systematic-debugging, frontend-design |
| Backend | Backend developer | Codex, Astra, high effort | codes, answers | test-driven-development, systematic-debugging |
| Designer | UI/UX designer | Claude, Opus | plans, reviews | brainstorming, frontend-design |
| QA | QA engineer | Codex, Sol | reviews | verification-before-completion, requesting-code-review, systematic-debugging; caveman offered |
| DevOps | DevOps engineer | Codex, Luna | reviews, handles git | finishing-a-development-branch, using-git-worktrees, caveman |

A skill is ticked only if it's on your computer. The preset also reads the description of every other skill it finds and adds up to three that fit each job, like a design skill under another name for the designer, or a short-answers skill for DevOps. Before anything is saved, the page shows each member's suggestions: ticked, offered, matched by description, or not installed. Untick what you don't want, change anything else, then press **Use this team**, or **Put my team back**.

### Skills and what each one does

Every member (or, without a team, Claude and Codex) can have its own skills and a line, in your words, on what it does and may do. A skill is a folder with a `SKILL.md` file, the same format Claude Code and Codex use. Cornerdesk looks in the project's `.claude/skills`, `.codex/skills` and `.agents/skills`, then in the same folders under your home folder (`~/.claude/skills` and so on), then in the Claude Code plugins you installed (like superpowers) and the skills and plugins synced from your Claude account; a name found in the project wins. A skill too long for the prompt goes in with its first part, and the agent is told to read the whole file first when the work fits it; the Team page marks such a skill **too long**. `ai-connectors skills` lists what it found.

Before each step, a member gets the instructions of the skills you picked for it (up to 6,000 characters each and 16,000 in all; the rest stays in the file, and the prompt says where) and your line on what it does, with a note to stay within it. Skills work the same on either CLI, because they go into the prompt rather than relying on each CLI's own skill loader. The other members don't see them. `Team.md` in the brain lists everyone with their model, roles, skills and what they do, and the office shows the skills and that line on each desk.

Tick **Writes the commit message** for one of them (or set `git: true` in the recipe) and it writes the commit message when you keep a run's changes. Cornerdesk makes the commit itself, under your own git name, and takes out any line that credits an AI. Pushing is never part of a run: it waits for you to press Push in the app or answer yes to `ai-connectors push`.

```yaml
team:
  members:
    - name: Opus planner
      cli: claude
      model: opus
      roles: [plan, review]
      skills: [db-migrations]
      about: Plans the database work. Leaves the payment code alone.
```

Each member is its own session, so a team of five uses your plan limits like five sessions. `ai-connectors status` shows each desk's steps and spend for the run. The office gives every member a desk of its own, up to twelve, labelled with its job title (or its roles) and model. Without a `team`, the settings under [More agents per side](#more-agents-per-side) apply.

## Choosing models

Every desk can run its own model. `model` is the lead's; `helperModels` lists the helpers' in order, and a helper without one uses its lead's. `null` leaves the choice to the CLI.

```yaml
agents:
  claude: { model: opus, helpers: 1, helperModels: [haiku] }
  codex: { model: sol, helpers: 1, helperModels: [luna] }
```

Or from the terminal, which writes the recipe for you:

```bash
ai-connectors agents                            # list each desk and its model
ai-connectors agents add claude --model haiku   # a new Claude helper on Haiku
ai-connectors agents add codex --model luna     # a new Codex helper on Luna
ai-connectors agents model "claude 2" sonnet    # change one desk's model
ai-connectors agents remove codex               # drop the last Codex helper
```

For one run only: `run --claude-model haiku --codex-model luna`, plus `--claude-helpers`, `--codex-helpers`, `--claude-helper-model` and `--codex-helper-model`.

| Side | Names you can use | Passed to |
| --- | --- | --- |
| Claude Code | `opus`, `sonnet`, `haiku`, `fable`, `opusplan`, `default`, or a full name like `claude-opus-5-5` | `claude --model` |
| Codex | `astra`, `sol`, `terra`, `luna`, which become `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra` and `gpt-6-luna`, or any full model id | `codex exec --model` |

**Effort.** Add the effort after a colon: `opus:high`, `claude-opus-5-5:xhigh`, `luna:max`, or `:low` for the CLI's default model at low effort. The levels are `low`, `medium`, `high`, `xhigh` and `max`. Claude Code gets `--effort <level>`; Codex gets `-c model_reasoning_effort=<level>`. A model that can't run a level uses the nearest one it can, as each CLI decides.

In the app, each model is three menus: the family (Haiku, Sonnet, Opus or Fable for Claude; Astra, Sol, Terra or Luna for Codex), the version (like Opus 5.5, or "Latest", which follows new releases by itself), and the effort. **Other…** takes any model name the CLI accepts.

- A model on the wrong side, like `haiku` for Codex or `luna` for Claude, is refused before anything runs.
- Any other name is passed through as written, with a note, because both CLIs add models over time. Claude Code says on the first step if it doesn't know a name; Codex does the same.
- The short Codex names follow Codex's model list as of December 2026. Some models only show for some accounts, and Codex is retiring older ones, so check `codex` itself if a name stops working.
- The usage percentage is whatever the CLI reports for your account. Neither CLI reports a separate number per model, so a cheaper model shows up only as the shared percentage rising more slowly.

## More agents per side

Each side can work as a small team instead of one agent. There are two separate switches, and it's worth knowing which is which.

### `helpers: 0`, `1` or `2`: extra sessions that Cornerdesk runs

Each helper is another `claude -p` or `codex exec` session, started by Cornerdesk at the same time as that side's lead, with its own desk in the office.

- **Reviews.** The lead and its helpers review the same work at once, read-only. Each is asked to look hardest at one thing: the lead at correctness, helper 2 at tests and edge cases, helper 3 at safety and error handling (for a plan: whether it solves the task, missing steps, then risk). Their findings are merged, duplicates dropped, and the baton gets one review.
- **Split builds.** When the builder has helpers, the plan author is asked to split the plan into `parts` that touch different files, or to say it can't be split safely. The lead builds part 1 in the run's worktree while each helper builds its part in its own worktree (`.ai-connectors/worktrees/<run>--part-<n>`). Each helper's changes come back as a patch (kept in `.ai-connectors/runs/<run>/parts/`) and are applied to the run's worktree. A patch that won't apply cleanly, or a part a helper couldn't finish, is left to the lead, which joins everything, runs the tests and writes the one baton entry the reviewer reads. Fixes after review are done by the lead alone.
- **When a helper fails**, the run carries on without it and the feed says so. Helpers sit out once their side is near its limit (`swapAt`) or out of usage.
- **Sessions.** Only leads resume their own session between steps. Helpers start fresh each time and work from the baton.

### `subagents: null`, `true` or `false`: the CLI's own subagents

Both CLIs can start subagents inside a single step on their own. `null` leaves that to the CLI's defaults.

- **Claude Code** runs subagents through its `Agent` tool (called `Task` before 2.1.63). `true` allows that tool in every step, including read-only ones; `false` blocks it with `--disallowedTools Agent`. When Claude uses it, the step's summary says how many subagents it started.
- **Codex** has subagents on by default. `false` turns them off with `-c agents.enabled=false`; there is nothing to turn on. Cornerdesk can't count Codex's subagents.

### What's real and what's limited

- **More agents use your limits faster.** Claude Code's docs say subagent requests count toward the same usage limits as the main conversation, and every helper is a full session on the same account. Plan limits belong to the account, so a side's percentage is shared by its lead and helpers and climbs faster with each one. `status` shows each desk's own share of the cost.
- **Codex subagents in `codex exec`.** Codex's docs describe subagents in the app, CLI and IDE, but don't say whether `codex exec` uses them, or how they count toward plan limits.
- **Split builds depend on the plan.** If parts touch the same files their patches clash, and the lead has to join them by hand. Two helpers is the cap, because more parallel edits mostly mean more clashes.
- **Not run against the real CLIs yet.** Helpers and subagent switches are covered by tests with stand-in agents, like the rest of the project.

## Using only Claude

You don't need both subscriptions. With only a Claude plan, Cornerdesk runs every step, review and chat message with Claude, and Codex doesn't have to be installed:

```sh
ai-connectors agents only claude    # or: Settings > Which AI does the work > Only Claude
```

- **Reviews still happen.** The checker is Claude too, but each review starts its own session, so it hasn't seen the work being written.
- **Teams move over.** Members on Codex move to the closest Claude model at the same effort (Astra and Terra become Sonnet, Sol becomes Opus, Luna becomes Haiku), and the software team presets follow the setting.
- **Limits.** When Claude hits a usage limit, the run pauses until the limit resets, since there's no Codex to hand the work to.
- **Setup notices.** `ai-connectors init` and the app write a Claude-only recipe when Claude Code is the only one on the computer, the first-run check calls Codex optional, and `ai-connectors doctor` skips it. A run that needs a missing Codex stops before it starts and says how to switch.

`ai-connectors agents only both` uses the two together again. Only Codex works the same way.

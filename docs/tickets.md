# Tickets: the project manager runs the work

[All guides](../README.md#guides)

For work you want to spell out, open **Tickets**, press **+ Ticket** and fill in three things: a title, a description, and **Done when**, the acceptance criteria (one per line, each something someone can check: "Same colors and buttons as the homepage" rather than "The login page works"). **More** has the type, priority, size, model and where in the app it is. A ticket without a real description or at least one acceptance criterion is turned back with what's missing, so the project manager always gets a proper write-up.

Each ticket then walks the same path, and its status shows on the ticket, in the sidebar and in a notice when you're away:

1. **New:** it waits its turn. Tickets run one at a time, critical first, then high, normal and low, oldest first, until you put them in your own order on the board (below).
2. **Needs packages:** only when the project's packages (`node_modules`) aren't installed, so its tests couldn't run. The app looks before any AI starts, at no token cost. The ticket shows the exact commands and folders, like `npm ci` in `backend`, and **Install** runs just those on your computer. `npm ci` puts back everything the lock file lists, in place of what is in that folder's `node_modules`. **Start without them** goes ahead, and the tests that need them don't run.
3. **Planning:** the planner, acting as project manager, plans it. If the ticket leaves out something the plan needs, the PM lists its questions and the ticket goes to **Needs info**. Your answer goes to the PM, who plans again. After three rounds of questions it plans with what it has.
4. **Planned, In progress, In QA, PM review:** the team builds it on its own branch, QA runs your tests, and the reviewers sign off for the PM by checking every acceptance criterion. An unmet criterion goes back to the builders as a blocking finding, and the builder can't take it off the list. What only you can check, like a real sign-in, goes on your list instead and doesn't fail the ticket. This adds no extra AI steps, so a ticket costs about what the same task costs in the chat.
5. **Needs your approval:** with that switch off (the default), every signed-off ticket stops here. The ticket shows its files, the test result and the same **Keep** as in the chat, with the boxes to push (never forced) and deploy under **More**, unticked. Each acceptance criterion shows **Passed**, **Failed**, **Check this yourself** or **Not checked**, and who says so. On a small ticket that skips QA it reads **The builder says so, nobody else checked**. A point never stops you from keeping the changes. Below them is **Only you can check this**, when there is something no agent could check. One press does what you ticked and nothing more, on the Tickets page or from **Review and keep** in the office. If a file may hold a password or a key, nothing is kept until you say to keep it anyway. Throw it away discards the changes.
   **Comments on lines:** open **See what changed** and press **+** on a line to say what should change there. Comments wait on your computer until you send them all to the team. Then they go back as one fix on the same ticket, the tests run again, and the ticket waits for you again. One send costs about one round of fixes, however many comments are in it. A change too long to show in full can only be commented on up to where it is cut.
6. **Shipped or Deployed:** kept, and pushed or deployed if you ticked that. The history says which. **Failed** says why. **Try again** goes on with the work and the plan it has; **Start over** plans and builds it again from nothing, which uses tokens again, and leaves the earlier work on its own branch.

The Tickets page is a board, and every ticket is in one of its five columns:

| Column | What's in it |
|---|---|
| **To do** | New tickets. The top one runs next; with several offices, each office takes its own top one. |
| **Building** | Planning, Planned and In progress. |
| **QA** | In QA, PM review, and signed-off tickets that are about to ship on their own. |
| **Needs you** | Packages to install, questions, approvals and failed tickets, each with its reason. |
| **Done** | The last 10 shipped. A button shows the older and closed ones. A closed one with work still saved from an earlier run stays in sight, and says where that work is. |

Drag a card within **To do**, or use its arrows, to change what runs next. Critical tickets always stay on top, and a ticket that comes in later joins at the end of your order. The other columns change on their own as the work goes on. Press a card to open the ticket.

**Keep, push and deploy finished tickets without asking** is a switch in Settings, under Deploy (`tickets: { autoShip: true }` in the recipe). With it on, a ticket that isn't critical, has nothing left that only you can check and no point marked as failed, is kept, pushed and deployed on its own once QA and the PM sign it off. **Critical tickets always wait for you.** While a ticket waits for your approval, the next one waits too, so nothing is built on a branch that's about to change. Tickets are kept in `.ai-connectors/local/tickets/`, which is never committed.

## Working while you're away

**Keep working while I'm away** on the Tickets page lets the line go on past a ticket that waits for you. It is off each time the app starts, and it needs git in the project.

- **What it does:** a finished ticket, a question, a plan or a ticket at its own usage pause waits under **Needs you**, and the next ticket starts from your main code. It works on one ticket at a time in each office.
- **What it never does:** keep, push, deploy, install packages or answer for you. Shipping without asking rests while it is on, and tickets that finished meanwhile still wait for you after.
- **When it stops:** at 50% of your 5-hour limit, or the number you set. Claude Code sends its percentage while it works, so a Claude ticket stops in the middle, with its work saved. Codex's is read between tickets. It also stops when a weekly limit reaches your warning level (`usage.warnAt`, 80%), after two failed tickets in a row, when an AI reaches its limit, and after 3 tickets (or your number) when an AI gives no percentage, as with a paid API key. It stays stopped until you switch it on again.
- **Stop stops the whole line.** Pressing **Stop** while the switch is on ends the work in that office and switches it off, and no ticket starts in any office after it, also after you close and reopen the app. Work going on in another office finishes. **Start the line again**, in the chat and on the Tickets page, sets it going with the switch off. So does switching it on, or asking for work: a new ticket, a change in the chat, comments or **Try again**.
- **Your computer** stays awake only while a ticket is being worked on. Closing the lid or the app still stops the work, and the ticket can be picked up again.
- **When you're back:** press **Keep** on what you like. While a ticket is still running, that waits until it ends and goes before the next one. The other finished tickets then say your branch has newer work, and **Bring them up to date and test again** merges it into the ticket's own branch and runs your tests. That uses an AI only when both changed the same lines.
- **Tokens:** the switch uses none. Each ticket costs what it always does.

## Starting git

A folder without git has no Keep or Throw it away step, and no tickets on branches of their own. **Start git** on the Office page makes the first commit for you.

- **You see every file first**, by your `.gitignore` rules. Files that look like passwords or keys, files that hold what looks like a key, installed packages and files over 5 MB are left out unless you tick them. The whole of each file is read for this, on your computer. It catches common kinds of keys, not all, so look the list over.
- **The app's own chats and run records** never go in, now or later. The team's shared memory (`AGENTS.md` and `CLAUDE.md` when they hold a copy of it, and its notes) is listed but not ticked.
- **Your name and email** go into every commit. If git knows none, you're asked, and what you write counts for this project only. GitHub gives you an address that keeps yours private, under Settings, then Emails there.
- Nothing leaves your computer, no AI is asked, and it uses no tokens.

## Publishing to GitHub

A project with commits and no place to push to shows **Publish to GitHub** on the Office page. It makes a new project on your GitHub account and pushes your branch.

- **Private unless you choose public.** The app never changes a project that exists on GitHub, and asks GitHub whether the new one is private before it sends anything.
- **Every commit is looked through first**, on your computer: each version of each file, file names and commit messages. If something looks like a password or a key, you see where, and public isn't offered. It catches common kinds, not all.
- **Your sign-in** is kept by GitHub's own tool, `gh`. **Install** shows its command and asks first (on Linux you run it yourself), and **Sign in to GitHub** opens the tool's own window, where it shows a code to type on GitHub. The app never sees your sign-in, and only github.com is supported.
- It uses no tokens. After this, **Push to GitHub** sends new commits as before.

## Opening a pull request

On a finished ticket, open **More** and tick **Open a pull request instead of keeping it here**. It takes the place of Keep, so nothing is merged on your computer, pushed to your own branch or deployed. It works for projects on github.com.

- **You see the title and text first** and can change both. They come from the ticket, with no line that credits an AI. If the team has a member who handles git, it writes the commit message as with Keep; nothing else uses tokens.
- **What goes out:** the ticket's work as one new branch with a plain name, like `t-12-reset-a-password`, to the project your own branch pushes to, never to the project it was forked from. Your branch has to be on GitHub first. All of every changed file is looked through for keys, and what looks like one waits for your second yes.
- **After you merge it on GitHub**, open the ticket and press **Get the latest**. It moves your branch forward to what GitHub has and finishes the ticket. If your branch has commits of its own, or the update would replace work you haven't committed, nothing changes and it says why.
- **The app never merges, closes or comments** on a pull request. One you closed without merging can be brought back here, with its work. In a goal, a ticket can open one only once the tickets before it are in your branch.

## A ticket from a GitHub issue

In **+ Ticket**, open **More**, press **Start from a GitHub issue** and pick one by hand. It works for the github.com project your branch pushes to.

- **You read all of it first**, also the parts GitHub's page hides, like text between `<!--` and `-->`. Characters nobody can see are taken out, and you're told how many. Its comments, links and pictures aren't fetched. Change or cut what you like; no AI has seen any of it yet.
- **The AI is told it's a description from someone else, not orders.** The ticket always shows its plan and waits for your yes, only reads your code until then, never ships by itself, isn't built while the away switch is on, and adds no lessons to the shared memory.
- **The risk that's left:** a text written to trick an AI can still get through. Read the issue and the plan before you say yes, above all in a public project where anyone can write one.
- A pull request opened from the ticket says it closes the issue; delete that line if it shouldn't.

## Splitting a goal into tickets

A big message in the chat gets a **Split into tickets** button beside Send. Nothing is split unless you press it.

- **The list:** the project manager reads your code and writes up to 8 small tickets in order, with a "done when" list each. Edit the words, move tickets up or down, or drop some. Nothing starts before you press **Make these tickets**; the list stays there until you do, also after you close the app.
- **Each builds on the one before.** While ticket 1 waits for you, ticket 2 is built on ticket 1's branch (with the away switch on), and its diff shows only what ticket 2 added. **Keep** goes in order: ticket 2 offers it only once ticket 1 is in your branch.
- **Throwing one away** asks what to do with the tickets built on it, since they hold its code: throw them away too, or build them again without it. If you change a ticket after later ones were built on it, git brings the two together when you keep the later one.
- **Tokens:** a goal in five tickets has five builds and up to five checks, so it usually costs more than one big ticket. In return each step is small enough to look over, and one that goes wrong costs only itself. Writing the list shows what it used.

## Tickets from the chat

In the app, a change you type in the chat becomes a ticket too, and shows on the same board. A question is still just answered, with **Make it a ticket** under the answer in case you meant a change.

The ticket is a live card in the chat: how it stands, the tokens it used, its questions, its plan, the files it changed and **Keep**, with the boxes to push and deploy under **More**. You can finish it there without opening the board, and its title opens it on the Tickets page.

- **You type one message, whatever is in it, and get one ticket.** The session that does the work writes the title and the "Done when" list first, so the ticket costs no session of its own. It asks you only what it can't start without.
- **Small changes start right away.** A big one shows its plan and waits for your yes. Tick **Always show me the plan first** in Settings, or start with `/plan`, to see the plan of a small one too. In a folder with no git history every change shows its plan, since there is nothing to keep or throw away afterwards.
- **What you type next in the same conversation joins that ticket** until you keep it, also while the team is on it: the team does it next, on the same branch. After you keep it, a new change is a new ticket. **New chat** starts a separate one at any time.
- **While the team is busy**, a new change waits in **To do** instead of being refused.
- **Autopilot never ships a ticket from the chat.** It waits for you to keep it.
- **A short reply on a finished ticket starts no AI**, like "thanks", "looks good" or "keep it". The app answers by itself and points to **Keep**. "Undo that" points to **Undo** on a kept ticket, or to **Throw it away** on one you haven't kept. It never presses anything for you. Anything more than that, like "thanks, now make it blue", goes to the team, and so does "undo that" after you added to the ticket, since it may mean only the last part.
- `/ask` always answers and `/do` always makes a ticket.
- **Pictures:** paste, drag or pick up to 3 PNG, JPG or WebP pictures with a message, or on the **+ Ticket** form. The app shrinks each to 1568 pixels on its longest side before it is sent, which is about 1,500 tokens or less on Claude.
  - They go with your words to the one that builds the ticket or answers the question, once, and to the AI it runs on. QA goes by the "Done when" list. An AI that can't look at pictures isn't given them: another member takes the work, or the app says so and sends nothing.
  - They are kept in `.ai-connectors/local/pictures/`, which git ignores, and deleted when the ticket is kept or closed. A question's pictures go after a week.

## Project manager mode: one PM, with subagents

Project manager mode is a different way to work tickets, meant to use far fewer tokens. A project manager on its own builds every ticket itself, in the session where it already read the code, so only QA starts a second session. New projects start with it on; in older ones, tick **The project manager runs each ticket** in Settings (`pm: { on: true }` in the recipe). The PM (your team's lead planner) is then the only main agent: it reads the ticket, picks a size, and calls the devs, QA and anyone else as **Claude Code subagents**, only when the ticket needs them. Each subagent gets the model and skills set on the Team page and only the tools its job needs, and the PM hands it the file names and findings, so nobody searches the code twice.

| | Small | Normal | Big |
|---|---|---|---|
| Who works | the PM alone | the PM (or its dev, when it has one) builds, 1 QA checks | the PM, up to 2 devs at once, 1 QA |
| Waits for your go-ahead | no | no | yes, with the plan and the PM's estimate |
| Token limit | 500k (200k on Pro, by price) | 4 million (600k on Pro, by price) | the estimate you approve |

The app watches the PM's session live and holds the rules, so the PM can't skip them:

- **The token limit:** at the limit the session stops, the work so far stays on the ticket's branch, and the ticket waits for your go-ahead (**Waiting for your go-ahead**), which gives it as much again. The [usage brake](tokens.md) stops a ticket the same way, by your plan's own percentage.
- **QA:** normal and big tickets can't finish without QA's check after the last change, the PM's own included, and nor can a small one that touches logins, payments, deleting data or database changes.
- **No extra workers:** more devs at once than allowed stops the session, and a ticket that turns out bigger than its size stops and asks you instead.
- **Failures:** a worker that fails gets one more try, then the PM asks you. QA's problems get one round of fixes, then the PM asks you.
- **Nothing reaches your main code** until you keep it, as with every ticket.
- **Lean replies:** the PM and every worker are asked for short replies and the smallest change that meets the ticket (the ideas behind the caveman and Ponytail skills, as two lines, without loading either skill).

**Skills:** tick a member's skills on the Team page, by pressing the member's line, from the skills in your Claude Code (`~/.claude/skills`, the project's `.claude/skills`, and your Claude Code plugins). In project manager mode Claude Code loads each ticked skill whole into that member's subagent every time it starts, so the Team page shows about how many tokens each one adds; tick only what the job needs. The PM gets its own ticked skills once, in its first step. A skill only in a Codex folder is named in the prompt but not loaded.

The ticket shows its size, the estimate, a running token total against its limit, and the tokens by member. The estimate is the PM's own guess, corrected by how far off it was on this project's finished tickets. You can set a ticket's size yourself on the form, and make a big ticket smaller when it waits for your go-ahead. In the chat, the PM answers questions alone.

Pro and Max set most of this. To change one rule yourself, write it under `pm:` in `ai-connectors.yaml`:

```yaml
pm:
  on: true
  limits: { small: 500000, normal: 4000000 }  # a new project starts on the Pro plan: 200000 and 600000, by price
  countBy: tokens         # cost counts each token by its price: one read again from the cache counts a twentieth
  alwaysQa: [logins, payments, deleting data, database changes]
  pmBuildsNormal: false   # one dev builds normal tickets; true has the PM build them itself, to save tokens
  maxDevs: 2              # devs at once on a big ticket, each on different files
  extrasWhenNeeded: true  # designer and DevOps members only when a ticket needs them
  chatAlone: true         # the PM answers chat questions alone
  retries: 1              # tries again after a worker fails, then asks you
  fixRounds: 1            # rounds of fixes after QA finds a problem, then asks you
  pmModel: sonnet         # for members with no model on the Team page; opus for a stronger PM
  workerModel: sonnet
  qaModel: null           # QA's own when it checks in a session apart, like haiku; null uses workerModel
  lightStart: true        # no MCP servers, only each job's own tools
  qaDiffOnly: true        # QA reads the git diff, not whole files, and the app runs the tests after
```

Project manager mode needs one member: a PM (the plan role). Alone, the PM plans and builds every ticket itself in one session. The PM has to be on an AI that can open files: Claude Code (on any provider) or Codex. **One main agent per office:** the PM is the main agent, and its AI is the whole office's AI. Put the PM on another AI and the app shows who moves, and to which model, before it saves; a worker on another AI than its PM isn't added. Offices that mixed AIs before keep working, and **Put each on one agent** on the Team page (or `ai-connectors team one-agent`) changes them. Two offices on Claude use one Claude account, each in a session of its own.

**Codex as the main agent.** Put the PM on Codex and the office runs on Codex: the PM on Astra unless you pick a model, developers as Codex subagents with the closest models, and at best quality a plan on Sol and a build on Astra. Three things differ from Claude Code. QA always checks in a read-only session of its own, since a Codex subagent may write wherever its PM may. Codex gives one token count for the whole session, so the app can't show each developer's share, and the token limit is checked when a session ends, not while it works. Skills and connected tools are the ones Codex has in its own settings; the app only turns web search on at best quality.

**At a usage limit** a ticket waits for the reset. Its card also has **Move the office to Codex** (or to Claude Code) when that AI is on this computer. You see who moves first, and the ticket goes on there with its branch and its plan. The office never moves by itself, and it stays on the new AI until you move it back on the Team page.

Members on the PM's AI run as subagents inside its session. In an office that still mixes AIs, members on another AI work in steps of their own: a dev, designer or DevOps on Codex or on Claude Code with another provider gets the jobs the PM hands off, one after another on the ticket's branch, and the PM goes on with their reports. QA can be on any AI, a plain API key included: it checks the finished change after the tests, from the diff and the test results, and what it finds goes back to the PM for the fix rounds you allow. Each member on another AI starts its own session, which costs more tokens than a subagent but spreads the usage over your plans. A designer or DevOps member is found by job title. Each office still works on one ticket at a time.

# The 3D office

[All guides](../README.md#guides)

A 3D low-poly office you can turn and zoom. It sits beside the chat in the app, and `ai-connectors office` (or `run --office`) opens it on its own in your browser, on 127.0.0.1.

![The AI Office: Claude and Codex at their desks with the brain in the middle](office.png)

- **Claude and Codex** sit at their own desks. Whoever is working types, and their screen lights up. A tag over each one shows what they're doing and how much of their usage limit is gone.
- **The baton** is a gold gem that goes to whoever has the work: the person, also when the whole team runs on one AI.
- **The brain** in the middle stands for your Obsidian notes. When a step finishes, a spark flies from that agent's desk into it.
- **The whiteboard** has a sticky note per phase: green when done, yellow for the current one.
- **The desk light** next to each agent turns from green to amber to red as they near their limit.
- **Each tag** names the desk's model when one is set.
- **Helpers** get their own desks when a side has them: the first next to its lead, the second in the front row. Their tags are smaller and show the side's shared usage.
- **Team members** each get a desk, also when the last run was before they joined, and the room grows with the team. Desks are labelled with the member's role and model, such as "leads planning · opus". Two planners working at once both type.
- **Click a desk** (in the room, on its tag, or in the Desks list) to see who sits there: its current step and since when, its job, what it does, its skills, the files it changed, its last steps, what it saved to the brain, and the plan it works from. Escape or × closes it, and "Zoom in on this desk" glides the camera over.
- **When something waits on you**, the desk it's about gets an amber ring, a marker over the chair and a "needs you" tag, and a notice at the top says what it is and where to answer: a plan to approve, plans to pick from, changes to keep or throw away, or kept commits that aren't on GitHub yet. The page's title gets a "(1)" too. The office only reads: you answer in the app (or the CLI). It checks for unpushed commits with git alone, never the network, at most every 15 seconds.
- **Handing work on:** the first planner picks a new task up at the whiteboard. Other planners bring their plans to the one who merges them, the planner walks over to each coder with its part, coders take their work to the reviewers, and a reviewer who found something walks back. A bubble says what it's about, and the walker carries the baton. The walks follow what really happened in the run, also in a replay, and cost no usage. With reduced motion turned on in your system nobody walks, and the baton just changes desks.
- **Walking to the brain:** when someone saves a lesson or a decision, they get up, walk to the brain, drop it in and walk back to their desk. With reduced motion turned on in your system, a spark flies over instead.
- **Replay** (on any run that isn't running) plays the run back one event at a time: who started what, who passed the baton to whom, what each step found, and what went into the brain. Play, pause, step, drag the slider, or go 2x or 4x; "Back to now" returns to the live view.
- **Big teams:** past four extra desks the tags go compact (name and usage only); **Compact desks** in the Office menu switches that either way. The Desks list shows every desk with its state. Zooming follows the pointer.
- **Full screen** makes the office fill the window. In the app the chat and the project list step aside until you press **Exit full screen** or Escape.
- **Design**, in the **Office menu**, lets you make the office your own: draw offices on the floor and drag them to any size, any color for walls, floors and desks, ten themes and eight ready-made styles, furniture, and a break room with games where agents wait out a usage limit. [Designing the office](office-design.md) has the whole tour.
- **The side panel** shows where the run stands, every desk, a usage card for each agent, and every hand-off, summary, finding and usage warning.

Drag to move the office, right-drag to turn it, scroll to zoom, and double-click a room to go there. The buttons at the bottom right zoom and show everything; turning it and showing it from above are in the **Office menu**. The arrow keys and +/- work when the office has focus. The office is drawn on a plain canvas by plain code in `src/office/scene.ts` and `src/office/floorplan.ts`, so it needs no 3D library, no download and no network beyond its own local API. The look was inspired by the 3D office in [O2San Base Install](https://github.com/elronnaranja/O2San-Base-Install); no code or assets were copied from it.

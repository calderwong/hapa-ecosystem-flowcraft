# Avatar Forge

**Under Development** · [Launch the public demo](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#forge/soul) · [Quest Keeper board](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html)

A Hapa Avatar can start a task with a short set of relevant records, keep links to the originals and bring in a specialist when the task crosses a boundary. The Forge lets you see what each choice costs and which information survives.

Open [the atlas in this checkout](../Hapa-Constellations/index.html#forge) with its **Blocks** folder beside it and select **Forge**. Use a current browser. GitHub's source viewer displays the file as code. The design branch and the version served from `main` can be different.

[Research and sources](CHAKRA_MEMORY_RESEARCH.md) · [What the experiments found](CHAKRA_EXPERIMENTS.md) · [Owner operation and exact recall](CHAKRA_OWNER.md)

## Three-minute walkthrough

1. Open [Soul](../Hapa-Constellations/index.html#forge/soul), the specialist in memory. Turn the card over and open **Inspect packet**. Look at which sources actually fit beside the assignment. A source left out of the packet can still be opened from the index.
2. Open [the same pair in two orders](../Hapa-Constellations/index.html#forge/trials?replay=limits-pair). Choose **3,584 B** and **Combined choices**. With Mind leading, the pair found both tools for all three questions. With Voice leading it solved one. Switch to **Lead answer** to see why a good handoff matters.
3. Open [a question without an answer key](../Hapa-Constellations/index.html#forge/ask?question=memory). Compare the two answers with their sources before revealing who wrote them. Decide whether a second reader added something useful.

These are recorded runs. The atlas opens them without an account, a model download or access to anyone’s private memory.

## Choose the question before the character

**A Self** is a specialist with a stable identity, a role, a boundary on what it can claim, and pointers to a dated set of sources. **A build** is one configuration of that specialist. Changing its assignment, equipment or reading limit lets you compare alternatives without rewriting memory. **A party** works on one task under a shared limit.

| Start here | Use it to answer | Check before acting |
| --- | --- | --- |
| [Soul · Witness](../Hapa-Constellations/index.html#forge/soul) | Where did this decision come from? | Who said what, when, and whether a newer decision replaced it. |
| [Mind · Architect](../Hapa-Constellations/index.html#forge/mind) | What should make this Avatar recognizable? | Which appearance and behavior belong to the same identity and revision. |
| [Voice · Envoy](../Hapa-Constellations/index.html#forge/voice) | Who should receive this message? | The channel, audience and actual delivery. |
| [Execution · Conductor](../Hapa-Constellations/index.html#forge/execution) | What tool can do the work? | A request to run something and a record of what ran answer different questions. |
| [Self · Wayfarer](../Hapa-Constellations/index.html#forge/self) | What could this character know or choose in this scene? | What this instance witnessed and what the game permits. |
| [Creation · Artisan](../Hapa-Constellations/index.html#forge/creation) | How can this idea become an artifact I can use again? | Inputs, method, output and attribution. |
| [World · Navigator](../Hapa-Constellations/index.html#forge/world) | What changed in the world after a move? | The applicable rule and observed state change. |

**Self** is also the name of one Chakra. The orange, red and other specialists are all Avatar Selves. The Wayfarer is the one that specializes in the character's point of view.

## Follow one decision through the controls

Consider the task of tracing a memory to its source and finding out how it was used. There are two questions. The original tells you what was requested. To say whether it happened, you also need a result.

1. In **Craft**, select **Soul**. Turn over the card to read its responsibilities. Use **Edit** to name the build and set its assignment. **Equip skill** brings in an example of work that can help find evidence. **Pin source** makes a particular record a requirement. Read it before selecting it.
2. Start with **Distill**. Choose the context limit and preview your question. Open **Inspect packet**. Look for the speaker, decision, date and any condition that would change the answer. Follow a source back to the full record. If a required piece is absent, change the strategy or increase the limit.
3. **Save build**. Keep a second version with just one change. A saved build keeps its assignment. The temporary preview question does not replace that assignment.
4. Use **Party** to add **Execution** if you need a result from the tool that carried out the work. The first member leads. A specialist makes sense when it supplies missing evidence and the lead can still use it. Check the shared allowance as well as each member's cap.
5. Pick **Ask** for your own question. Enter the review criteria before running it. Use **Trials** for tasks with a known source or result. **Model lab** shows recorded model calls, including failures. Reading a recording never runs a model.
6. Save the settings or export them for another session. Keep personal assignments, original text and your assessments in your own working directory. Loading a setup grants no access to memory.

## Decide what to give the model

Context is the material the model can read for a particular call. A smaller packet saves work only if the reader can still do the job. **Bytes** describe the encoded evidence. **Tokens** describe how a particular model reads the complete prompt, including its instructions. Output length and generation time matter too.

| What you need | Start with | What to inspect |
| --- | --- | --- |
| Find a single known tool | A short menu in [Trials](../Hapa-Constellations/index.html#forge/trials?replay=limits-solo) | Is the right choice present and can the model choose it? |
| Compare two counts | **Keep counts** in [Context](../Hapa-Constellations/index.html#forge/context?case=initial.self.project) | Are both numbers tied to the right subject and speaker? |
| Decide whether a previous instruction still holds | The [dated decision cases](../Hapa-Constellations/index.html#forge/lab?decision=soul.expired&test=fields) | Is the date or exception that changes the answer still visible? |
| Use two different tools | [Two-source trials](../Hapa-Constellations/index.html#forge/trials?replay=limits-pair) and the [team study](../Hapa-Constellations/index.html#forge/lab?council=new-4096) | Did both specialists find the evidence? Did both pieces reach the lead and survive its answer? |
| Recover original wording | **Use Second Brain** in the authorized owner session | Check the source, the speaker and whether an excerpt missed an important condition. |

The [research review](CHAKRA_MEMORY_RESEARCH.md#how-to-find-the-smallest-useful-context) explains the method. Compare versions on the **same** work, including difficult cases and requests with no answer. Establish an acceptable quality bar first. Reduce the limit. Track which cases change, what comes back on a second read, any new mistakes and the total cost. Confirm the choice on fresh work. A smaller representation that loses a necessary condition fails the test even when the average score improves.

**One measured example.** The constrained reader chose the right tool on all 21 routing questions with a 1,536-byte limit and also with the complete menu. The smaller version used 10,674 total input tokens, compared with 48,693. This is a result for one model, one question type and these choices. It does not set a universal memory size.

## Read a comparison

The regular atlas needs no model. Open [a recorded comparison](../Hapa-Constellations/index.html#forge/ask?question=memory) or the [same builds on another task](../Hapa-Constellations/index.html#forge/ask?question=progress&format=relay). Read the two answers and open their cited evidence before revealing the builds. A matching citation identifies a source, even when an answer draws the wrong conclusion from it. Reviewers can save individual assessments and bring them together in [Comparisons](../Hapa-Constellations/index.html#forge/ask?reviews=1).

The [local desk](CHAKRA_EXPERIMENTS.md#run-inside-the-private-desktop-session) can also run new questions.

- **Use map evidence** gives the model the published records for that task. Supporting members can share selected material with a lead. Completed calls can be reused from the operator's local journal. Keep questions appropriate for local retention.
- **Use Second Brain** requires a configured memory reader. Each specialist checks its own originals and answers separately. The owner alone sees the results together. A party can read the same input twice. **Compare both searches** keeps the first result and tests whether some overlap can be replaced by a different good match. Follow [the owner guide](CHAKRA_OWNER.md#run-a-question-on-local-originals) for the exact scope.
- **Read passages only** allows a person to check sources without running inference. An input may quote another person, a reply can introduce a new idea, and an interpretation is an earlier reading. Check these distinctions before attributing an action.

For a solo against a party, keep the overall limit fixed. In private readings, choose **6 per side** to allow six original selections in total on each side as well. Compare how many distinct records survived packing. The two lineups can still use different numbers of model calls or input tokens.

**Use an exact project.** Keep the full question. In the Second Brain panel choose **Search these original records**. With one lineup, choose **Compare with usual search**. The reveal separates human and reply-only links. See [project lookup](CHAKRA_OWNER.md#find-a-specific-project-or-search-a-topic) for how to interpret them.

**Keep track over several questions.** In a Second Brain reading, mark the criteria before revealing which side was which. Choose **Save measurement** if you want to compare this setup again. Open **Memory scores** to see costs alongside your ratings. Only the latest saved attempt counts for each exact question within a setup. [How scores work](CHAKRA_OWNER.md#keep-a-private-series-of-measurements)

## Use the same evidence from an agent

Use a current Node.js with Web Crypto. The following operations read this checkout and do not open private memory or run an Avatar. The directory needs the data files from the same source edition. Redirect only to fresh, owner-controlled files.

```sh
umask 077
set -C
work=$(mktemp -d)
node tools/selves.cjs catalog
node tools/selves.cjs self soul
node tools/selves.cjs build soul > "$work/build.json"
node tools/selves.cjs pack "$work/build.json" "Where is an Avatar memory recorded?"
node tools/selves.cjs lookup soul skill:knowledge.research
node tools/selves.cjs cases
node tools/selves.cjs draft "Find a memory and check what a tool did" 8192
```

Pick a record by ID, never by row number. With its original revision, use `node tools/selves.cjs resolve soul ID REVISION`. A stale or out-of-scope request must fail. See [the owner reader](CHAKRA_OWNER.md) to continue past published material. Never treat a namespace in the plan as proof that this installation has a living registration.

A page client can prepare both sides without sending anything. With the atlas open in a browser, use the following JavaScript. The final call returns the memory allocation only.

```js
const f = window.hapaForge
const a = await f.build('soul', {budget: 16384})
const b = await f.build('execution', {budget: 8192})
const solo = await f.team([a], 16384)
const pair = await f.team([a, b], 16384)
const task = 'Which requests connected an Avatar to Second Brain memory?'
const question = await f.question(task, [solo, pair])
await f.memoryPlan(question, {limit: 'six'})
```

To test evidence delivery use `f.cases()`, select a workload and export it from **Trials**. The APIs `f.run(spec)`, `f.diagnose(spec, 0)` and `f.sweep(spec)` work on the same exported trial. The corresponding CLI commands are `node tools/selves.cjs trial trial.json` and `node tools/selves.cjs sweep trial.json`. For an actual inference run, follow the [local runner procedure](CHAKRA_EXPERIMENTS.md#from-the-workbench-to-a-real-run). Keep a reused observation separate from an independent call.

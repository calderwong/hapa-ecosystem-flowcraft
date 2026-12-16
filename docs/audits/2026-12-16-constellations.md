# Hapa Constellations review · December 16, 2026

[Open the map](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky) · [Current design guidance](../ILLUMINATED.md) · [Character sheet](../SKILL_TREE.md) · [Previous review](2026-12-15-constellations.md)

The figure, flowers, portrait dial and Tarot transitions give the collection a recognizable shape. Protect those. The most important changes are to let people select a tool reliably, understand the evidence for a skill and see what actually moves between tools.

## Scope and method

Codex inspected the public edition in Chromium at 1440 × 900 and 390 × 844, including a separate touch-emulation pass. The [first pass](https://github.com/calderwong/hapa-ecosystem-flowcraft/tree/c1f91ae223939861b525fd1158ba93dab96eb5a2) and the [updated counting notes](https://github.com/calderwong/hapa-ecosystem-flowcraft/tree/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5) are distinct. The latter is the reference for the numbers, touch check and contributor record below. Scope included the sky, Soul journey, tool cards, learning loop, guide, protocol, directories, skill sheet and agent handoff. This review used public aggregates. It did not reclassify conversations, verify account access, test a physical handset or measure comprehension with first-time visitors.

## Design Guild assessment

The reviewer used Neoblade 1.4. A covers identity, B components, C motion, D interaction and E the meaning of the evidence. Each score indicates missing (0), partial (1) or met (2) within this inspection. The task order reflects consequences for a visitor. A high visual score cannot offset a wrong destination.

| Surface | A | B | C | D | E | Total | Grade | Follow-up |
| --- | --: | --: | --: | --: | --: | --: | --- | --- |
| Sky and entry | 2 | 2 | 2 | 0 | 1 | 7 | B | 01, 04, 06 |
| Soul and Tarot detail | 2 | 2 | 1 | 2 | 1 | 8 | B | 05, 07 |
| Contributor record | 2 | 1 | 2 | 1 | 2 | 8 | B | 03 |
| Skills and activity | 2 | 2 | 2 | 1 | 1 | 8 | B | 02 |
| Learning loop | 2 | 2 | 1 | 1 | 1 | 7 | B | 05 |
| Two directories | 2 | 1 | 2 | 1 | 2 | 8 | B | 08 |
| Agent handoff | 2 | 1 | 2 | 1 | 2 | 8 | B | 09 |

## Work in priority order

These are findings and proposed acceptance checks. The product behavior described under each proposed change is still to be built. The IDs refer to the Design Guild backlog.

### 01 · Make every star select the intended tool

**P0** · Interaction · `hce-ux-261216-targets` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky)

On the 390 × 844 touch layout, 12 of 154 markers had another element over their center. A tap at the center of Lance (105, 348) opened Second Brain. All 154 markers were in the Tab order. The smallest marker measured 9.7 CSS pixels across.

A visitor can get a convincing explanation of the wrong tool. Making every invisible hit area larger would increase the overlap.

**Proposed change** — Keep the star field. Give each Chakra a focusable entrance and a short, labeled list at close range. Resolve crowded taps by opening that group. Keep labels from stealing the taps meant for nearby lights. Let arrow keys move within the group and Escape return to the same spot.

**Verify** — At 390 and 1440 pixels, each visible target opens its own record or an explicit chooser. Test Lance and Qwen Writer by coordinates, then traverse the seven groups with a keyboard. All 138 tools and 16 annotations remain findable.

[Hapa-Constellations/index.html:81](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L81) · [Hapa-Constellations/index.html:3571](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L3571)

### 02 · Show what each skill count actually demonstrates

**P1** · Representation · `hce-ux-261216-roles` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/tree?activity=research)

“Skills 668” counts distinct action and subject pairs. Of these, 427 contain only requests and 217 have at least one input classified as demonstrated. The other 24 have reports or a mixture of reports and requests, with no demonstration. For Research, 5,097 inputs break down into 5,007 asked, 72 demonstrated and 18 reported.

A request can be evidence of curiosity or direction. People reading a character sheet can easily mistake that evidence for a measured proficiency. The useful distinction already exists in the data. On the phone the role controls started 1,219 pixels down a 754-pixel frame.

**Proposed change** — Give the wheel a persistent choice between all activity and demonstrated actions. Place the unit and the current role beside the number. Carry that choice into the subject, project, equipped skills and agent brief. Show a named project or documented decision where one is linked.

**Verify** — Research across subjects still gives 5,097 inputs or 72 demonstrated. Interface design × Decide gives 62 demonstrated of 88. Identity design × Research keeps all 96 requests discoverable. Each filter has a shareable URL and an equivalent agent result.

[tools/journeys/skill-sheet.js:77](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/skill-sheet.js#L77) · [tools/journeys/skill-activity.js:31](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/skill-activity.js#L31) · [docs/SKILL_TREE.md:13](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/docs/SKILL_TREE.md#L13)

### 03 · Put Second Brain figures beside their meanings

**P1** · Layout · `hce-ux-261216-record` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins)

The latest résumé inserts a long explanation of the counts before the figures. On the phone the totals started about 1,199 pixels into the 754-pixel record pane. On desktop the first screen also ended in definitions.

Visitors need to see the scale of the work before they can decide which definition to inspect. The new notes answer important questions in the wrong order.

**Proposed change** — Keep the portrait. Bring the dated numbers directly under it, with a plain unit and a short qualifier per figure. Put the complete count definitions, historical reconciliation and source links beside the relevant number in expandable detail.

**Verify** — A new visitor sees a real total, its unit and the edition date before scrolling. In one action they can distinguish human inputs from replies and mapped tools from registry entries. Retain every definition in the reading and agent views.

[tools/journeys/founding.js:259](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/founding.js#L259) · [tools/journeys/founding.js:277](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/founding.js#L277)

### 04 · Explain Hapa before teaching the map legend

**P1** · Comprehension · `hce-ux-261216-intro` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky)

The phone shows “Seven constellations”, two kinds of symbols and two reading links before it says what Hapa is. “Tools for shared work” begins at the bottom edge. The field guide and Protocol already have a clearer introduction.

The artwork earns attention immediately. A first-time reader still has to translate an unfamiliar vocabulary before choosing a useful path.

**Proposed change** — Use one sentence beside the figure. “Hapa connects tools people and AI agents use to build things together and remember what they learned.” Make “Trace a memory” and “Find a tool” the first two actions. Keep the key, tour length, agent reader and counts available without a second menu of equal choices.

**Verify** — Before scrolling, a visitor can say what Hapa is, who uses it and what selecting a star will show. The same first action works by touch and keyboard. Preserve the seated figure and all seven flowers.

[tools/journeys/atlas.js:79](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/atlas.js#L79) · [tools/journeys/primer.js:46](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/primer.js#L46)

### 05 · Follow one record through the learning loop

**P1** · Narrative · `hce-ux-261216-flow` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#loop/avatar/0)

The learning loop has eight numbered stops. On a phone the waveform and step buttons fit, while the illustrated story and its status start farther down. The Second Brain card then offers many neighbors with short relationship labels.

The concepts become useful when people can follow one object, see who changes it and understand which part has actually been observed.

**Proposed change** — Keep a named step, the object and its change in view. Animate one Card between the two responsible tools. Show what each one receives and returns. Use the existing memory example and its source. Keep illustration, recorded UI, documented exchange and proposed connection distinct. On return, show which later choice the record can inform.

**Verify** — Follow one example from event through review to reuse. A visitor can name who keeps the original, what changed, and which step is illustrative. The same facts are available with audio and motion off and in the agent trail.

[Hapa-Constellations/index.html:3820](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L3820) · [tools/journeys/pathways.js:7](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/pathways.js#L7) · [tools/journeys/pathways.js:15](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/pathways.js#L15)

### 06 · Load the map before its soundtrack and recordings

**P1** · Performance · `hce-ux-261216-load` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky)

One uncached navigation received 16,614,130 encoded bytes for the HTML alone, or 24,206,253 decoded. The page contains the music, video data and résumé preview before a visitor has chosen a route.

Someone following a link to a single tool pays much of the cost of the entire collection. The hosted and offline readers both need the complete edition.

**Proposed change** — Measure the first usable action. Deliver shared lightweight markup and a route index first. Load sound, previews and the record when relevant. Keep the same entry HTML in the offline folder and on Pages, using local resource files with a file-compatible loader and a clear fallback.

**Verify** — Set a proposed budget of 3 MB encoded for opening the sky before optional media. Test slow and offline starts, direct links, corrupted assets, stable playback, muted browsing and matching source editions. Retain the downloadable experience.

[Hapa-Constellations/index.html:3115](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L3115) · [Hapa-Constellations/index.html:3523](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L3523) · [Hapa-Constellations/index.html:4061](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L4061) · [Hapa-Constellations/index.html:7600](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L7600)

### 07 · Give an intentional journey and a quick return different timing

**P2** · Motion · `hce-ux-261216-motion` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#cluster/7)

The Soul entrance beautifully concentrates the sky into one flower and reveals the Card. The authored timings are 4.26 seconds in and 2.02 seconds out. Skip, reduced motion and several direct routes already bypass the longer flight.

An intentional introduction earns that time. When comparing neighboring tools, the visitor needs to remember where they were and what changed.

**Proposed change** — Keep the full scored entrance on an intentional visit and replay. On repeat navigation carry one ray into the selected card in a short movement. Return to the exact star, record and focus position. Keep sound independent of motion.

**Verify** — Compare first visit, replay, a second visit, interruption, Back and motion off. Aim for a working control within 500 ms on repeat navigation. Avoid a flash, a restarted clip or a lost selection.

[tools/journeys/journeys.js:17](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/journeys.js#L17) · [tools/journeys/journeys.js:529](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/journeys.js#L529)

### 08 · Separate tools you can explore from the project history

**P2** · Wayfinding · `hce-ux-261216-directory` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#index)

Two screens say “Project directory”. One covers 138 tools. The other covers 212 projects, including historical work and eight outside Hapa. The map snapshot lists 44 public repository links, 83 private ones and 11 tools without a repository link.

The wider portfolio already explains its size. A signed-out visitor still needs to know which list to choose and what they can inspect from a given row.

**Proposed change** — Use “Explore tools” and “Project history”. Preserve search when switching. Prioritize a working demo, recorded action or local explanation. Give private repositories a visible access label on the action itself. Retain roles, extras and historical entries in their respective views.

**Verify** — From a signed-out phone, find one tool with public source, one with restricted source and one with no repository link. Each offers an understandable next step. The agent reader returns the same IDs, access states and population labels.

[Hapa-Constellations/index.html:3672](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/Hapa-Constellations/index.html#L3672) · [tools/journeys/origins.js:491](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/origins.js#L491)

### 09 · Make a focused brief the easiest thing to take away

**P2** · Agent handoff · `hce-ux-261216-brief` · [Open this view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/agents)

“Save complete context” gets the brightest button before the visitor makes a selection. “Give a character a memory” already narrows the work to five selections and nine direct connections. The action to inspect them is at the bottom of the panel.

A visitor with a specific question needs a small, inspectable piece of context and a way to bring it to an agent that knows their project.

**Proposed change** — Lead with a goal, preview the included tools, exchanges and unresolved questions, then offer the matching human and JSON brief. Show the download size of each option. Keep the full context and script-free index one action away.

**Verify** — Use the memory path with a clean agent context. The agent can name the record owner, distinguish proposals from observations, cite a source and identify the next project-specific question. Confirm the same selection in the CLI, public reader and saved brief.

[tools/journeys/origins.js:777](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/origins.js#L777) · [tools/journeys/pathways.js:151](https://github.com/calderwong/hapa-ecosystem-flowcraft/blob/8452df4ba99d5fbe5f5c499db54b5a195b9de1f5/tools/journeys/pathways.js#L151)

## Reproducing the key observations

- In a fresh touch-enabled Chromium context at 390 × 844, open the sky and let the layout settle. For each visible `.speck`, compare the element under the center of its bounding rectangle with the anchor and its children. Tap Lance at the measured center. Separate overlaps from actual wrong activations. Twelve centers were covered in the touch sample. The Lance tap opened `#star/second-brain-node`. Counts can vary with font and animation state.
- In the embedded record use the frame's own viewport to measure `.cr-totals` on the overview and `.sa-role[data-role=all]` on Research. Check the initial positions before scrolling to or focusing a control.
- On a cold sky navigation compare `encodedBodySize` and `decodedBodySize` on the navigation entry. These numbers cover the HTML response only. Repeat on representative connections before adopting a speed target.
- In [the published activity data](../../Hapa-Constellations/Skill-Activity.json), group `skills` by stable key. Count `roles.q == inputs`, `roles.d > 0` and the remaining keys separately. Count Research across subjects directly from `actions.research`. Adding up subject rows would double-count inputs. Preserve the source date and all roles.
- For the agent path, compare the five selected objects in the browser with `python3 -B tools/atlas.py origins --trail avatar-builder role-npc harness second-brain-node dreamer`. Check the direction and status of each exchange. Agent utility and human comprehension need separate evaluation.

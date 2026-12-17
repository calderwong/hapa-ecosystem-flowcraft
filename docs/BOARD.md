# Constellations editorial board

**[Avatar Forge · Public Quest Keeper board](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html)** · [Read-only data](../Hapa-Constellations/Forge-Quests.json)

The Forge status opens a dated view of two groups of research and development tasks. Read [how to propose a contribution](FORGE_QUESTS.md), including a [worked example](FORGE_QUESTS.md#worked-example). Each quest has a link you can share. The full project links below require member access.

## Public quest writing review

Review of 17 December 2026 for Avatar Forge. Quest Keeper reads task status from Overwatch, the project’s event log. The public Forge edition is a selected, dated reading view. It cannot change assignments or accept work.

| What the protocol covers | What a new contributor still needs | How Forge handles it |
| --- | --- | --- |
| Board Keeper checks project registration, coverage and continuity. The Hapa board sync standard protects the owner record and tracks the source revision. | A title and a working board link leave the reader guessing who benefits and where to begin. | Keep the original ID and title. Lead with the outcome, the reason and one public entry point. |
| Overwatch work tracks record acceptance, the next action, blockers, verification and prerequisites. | A completed predecessor may only settle a research question. Access and approval can still be outstanding. | Show direct prerequisites, their purpose for planned work and what each quest enables. Distinguish a proposed contribution from a task assignment or approval to run a model. |
| Quest Keeper’s separate Quest Journal describes goals, acceptance criteria, sources, evidence on submission and a reason for review decisions. | A person outside the project needs an example of an acceptable submission and a way to propose a small part. | Use the [writing template](FORGE_QUESTS.md#writing-the-next-quest) and a prefilled GitHub issue. Keep feedback, attribution and the exact reviewed result together. No parallel journal entry is required. |

The source tasks already carried descriptions, acceptance and next actions. The earlier public view selected only IDs, titles, states and dependencies. The richer edition adds an editorial brief for each task without copying private task bodies. The checks below apply to this project. They do not change Quest Keeper’s shared schema.

**Maintainer review.** Check for an existing issue and canonical quest first. Confirm the proposed scope, attribution, assignee, reviewer and intended outcome. Link the proposal to the existing task through the authorized editor. At review, record what passed, what failed or was unavailable, the exact public artifact or test, the decision and why. If only part was delivered, retain the remaining action on the quest. A successful feasibility study can establish a limit without qualifying the feature.

**Refresh the public edition**

1. Check the project binding, cutoff time, event count and full selected ID set. Match each original title, priority, state and ordered dependency list. Check for reopened work, external blockers, approvals and requirements for specific verified outcomes. This edition computes only whether listed predecessors are done. Where stronger conditions matter, explain them before suggesting work. Preserve old links and source history.
2. Edit [Forge-Quests.json](../Hapa-Constellations/Forge-Quests.json). Write the public brief and review it separately from the source facts. Include a first step and a reason for each dependency in the same order for unfinished work. For completed work, describe the scope and how to inspect it. Link a verified public commit or source references. Keep comments, unpublished evidence, owner data, local addresses and unrelated tasks out.
3. Run `python3 -B tools/forge_board.py --write`, `python3 -B tools/test_pages.py` and `python3 -B tools/atlas.py check`. The [renderer](../tools/forge_board.py) and [page template](../tools/forge_board.html) read the reviewed edition only. Check the actual text against the source, including the public links. Structure checks cannot judge whether an answer is useful.
4. Open a direct quest link on a phone and desktop. Follow a prerequisite and its return link, search an ID, inspect the issue draft without submitting and compare the published HTML and JSON with the reviewed revision.

Review sources include the Hapa board sync standard, Board Keeper protocol reference, Quest Keeper’s `docs/QUEST_JOURNAL.md` and `docs/PROTOCOL_AUDIT.md`, and Overwatch’s `docs/OVERWATCH_KANBAN_PROTOCOL.md`, `docs/WORK_TRACKS.md` and `docs/REPOSITORY_BOARDS.md`.

## Full editorial project

**[Read the GitHub board](https://github.com/calderwong/hapa-tech-inbox/blob/main/boards/hapa-constellations-editorial.md)** · [Machine-readable state](https://github.com/calderwong/hapa-tech-inbox/blob/main/boards/hapa-constellations-editorial.json) · [Scope and pinned hashes](../.hapa/board.json)

In Quest Keeper or Overwatch, open **Hapa Constellations · First visit**. Match project `hapa-constellations-editorial` and the app root `Hapa-Constellations`. The [reviewed mirror](https://github.com/calderwong/hapa-tech-inbox/blob/f456ebaefebfb975096ed021c72170cad8d79305/boards/hapa-constellations-editorial.md) and local project agreed on 370 tasks, 236 done and 134 backlog at review. The repository and the board mirror have separate access controls. Absence of access does not imply an empty board.

| If you need… | Use… |
| --- | --- |
| Current assignments, a decision or a new task | The existing Overwatch project through its authorized editor. Check its latest event first. |
| To read remotely | The GitHub board and state above. Compare source revision and freshness before relying on a status. |
| The original explanation review | The [first-visit list](../Hapa-Constellations-Quests.html). It documents the earlier cohort. |
| The current edition's selected clips, tours or reasons to defer | The [demo list](../Hapa-Constellations-Demos.html). Open it beside the app locally. A film ID is a lookup key. It is not proof of an assigned task. |

## Handoff for a change

Search by exact ID and earlier names before adding work. Use the existing task when the action is the same. If this is a genuinely new tool, record one scoped editorial task. A capture is a separate decision. Use a named branch on the canonical repo. Keep earlier tasks and append the result.

```text
Subject and stable ID / source manifest / repository ID if verified
What a newcomer will understand or see change
Owner and exact source revision / nearest match and distinction
Target Chakra, route, next stop and relevant film ID
Evidence scope / prior and proposed selection hashes / fixture or live
Branch, base, reviewed commit and remote readback
Rendered result / review outcome / specific remaining action
```

The GitHub mirror is read-only. A static page has no task mutation authority. This repository enables no board publisher and holds no raw owner event log. A matching total does not establish every task, every event or the current state of the reader.

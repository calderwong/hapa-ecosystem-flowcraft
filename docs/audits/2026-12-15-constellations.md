# Hapa design audit — Constellations, December 15, 2026

Codex reviewed the interactive atlas against Hapa Design System 1.3, revision `6f6ca90`. The editorial task is `hce-constellations-design`. The design review is `hce-neoblade-20261215`. Dates use the owner's local day. [Design guide](../ILLUMINATED.md) · [Visitor guide](../../Hapa-Constellations/README.md)

## What changed for a visitor

Previously the atlas dropped the reader into a separate visual system when they opened the contributor record. It also highlighted Directory. Now a person can choose Mind on the map, watch a character demonstration, see requests that mention Avatar Builder, open the actual project and carry the sources into a reading brief. The controls and the source of each count stay recognizable through that trip.

## Scorecard

A measures identity and tokens, B components and provenance, C motion, D operator controls and E the visible data and source boundaries. Each column is 0 for missing, 1 for partial or 2 for met in the inspected experience. These are the editor's interface ratings. Human acceptance and node conformance have separate evidence requirements.

| Surface | A | B | C | D | E | Total | Grade | Evidence |
| --- | --: | --: | --: | --: | --: | --: | --- | --- |
| Integrated record before this change | 1 | 1 | 1 | 1 | 2 | 6 | C | `39c3303`, `tools/journeys/founding.js:119` and `origins.js:795` |
| Integrated record and history dial | 2 | 2 | 2 | 1 | 2 | 9 | A | [Opening](../illuminated/record.jpg), [history](../illuminated/activity.jpg), [phone](../illuminated/phone-activity.jpg) |
| Map, search, Chakra journeys and star detail | 2 | 2 | 2 | 1 | 2 | 9 | A | [Sky](../constellations.jpg), `compass.js:74`, `journeys.js:494`, `sonic.js:346` |
| Reading map, agent brief and evidence | 2 | 2 | 2 | 1 | 2 | 9 | A | [Reading map](../illuminated/reading-map.jpg), `selection.js:29`, `pathways.js:51` |
| Protocol reader and Cards | 2 | 2 | 2 | 1 | 2 | 9 | A | [Proposed set](../illuminated/cards.jpg), `reference.css:179`, `plates.js:19` |
| Directory, field guide and recordings | 2 | 2 | 2 | 1 | 2 | 9 | A | [Phone](../illuminated/phone-guide.jpg), `atlas.js:107`, `atlas.js:204` |
| Learning loop, music and reference diagrams | 2 | 2 | 2 | 1 | 2 | 9 | A | `atlas.js:154`, `reference.css:292`, `sonic.js:422` |
| Source reader, design stories and related views | 2 | 2 | 2 | 1 | 2 | 9 | A | `journal.css:10`, `journal.js:38`, `origins.js:807` |
| Historical demo and copy review indexes | 2 | 1 | 2 | 1 | 2 | 8 | B | `tools/companion.py:49` and `tools/check-reading.cjs:39` |

Source filenames without a directory refer to [tools/journeys](../../tools/journeys). The two historical indexes are archival tables. Keep them compact and dated. They preserve earlier row identities rather than promoting each item to a current Card. The separately operated Flowcraft editor, standalone Living Résumé and linked projects retain their own designs.

## Findings and decisions

- **P1 resolved in the branch.** Shared palette, portrait ring, count hierarchy and a dedicated Living résumé destination connect the record to the map. `character.css:51`, `character.css:91` and `origins.js:807`.
- **P2 resolved in the branch.** Deep links, header alignment and stacked controls needed separate phone treatment. A selected flower keeps focus while the dial folds. The same explanation moves beside the arrows when a reading selection stacks. `exhibits.js:37`, `selection.js:99`, `tools/check-framing.cjs:25`.
- **Scope of the operator score.** Compact map marks, per-month chart bars and individual archival links can be smaller than the standard's 38 px target. The directory, named list, keyboard controls and exact figures provide alternative access. The compact dial is tested at 42 px or larger. Full assistive technology and physical device acceptance remain open. `selection.css:26`, `exhibits.css:78`, `compass.js:74`.
- **Motion and audio.** Decorative light follows the existing 9.6-second breath. Deliberate choices receive short cues. The requested looping recordings are bounded to active app surfaces. The introduction follows a single musical performance and returns to the sky. Motion can be paused, sound muted and music controlled independently. `palette.css:26` and `sonic.js:422`.
- **Evidence.** The independent capability, role and inventory totals stay separate. Only actual recorded connections appear in a brief. The original statement remains readable, and a mismatched statement retires its editorial explanation. `pathways.js:7`, `tools/test_illuminated.py`.

## What was observed

Offline Chromium exercised the seven example recordings and all 138 mapped node histories. Six reading paths matched the downloaded JSON, including the two supplementary references. All 136 current exchanges have a bound explanation. The full introduction at `d86cb2d` ran for 194.99 seconds across 14 Cards with no frame gap over 350 ms. That observation concerns media timing on one test machine. The later adjustments covered narrow-screen navigation and the two dials. Listening on a particular device, sign-off by the owner and publication remain separate.

[Reproduction steps](../ILLUMINATED.md#render-and-check) · [Scope of repository checks](../HAPA_NODE.md)

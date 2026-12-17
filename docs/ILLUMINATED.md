# Constellations design guide

**Hapa Neoblade × the seven Chakras** · [Open the atlas](../Hapa-Constellations/index.html#sky) · [Visitor guide](../Hapa-Constellations/README.md) · [Work with the data](ORIGINS.md) · [Sound](SOUND.md)

A newcomer should be able to point to a tool, explain its job, see a real result and trace the claim. The same path should give an agent the names, sources and limits needed to relate that tool to someone else's work.

![Seven groups of stars around one seated figure, with the entry points for people and agents](constellations.jpg)

[December 16 review and work order](audits/2026-12-16-constellations.md) · [December 15 review](audits/2026-12-15-constellations.md)

## Keep the current visual language

Check the current owner direction, canonical branch, work branch and [served experience](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky) before changing a presentation or rebuilding an edition. Record which versions you compared. Look at the actual screen and the interaction that reaches it. A still image cannot show a transition, keyboard focus or return behavior.

The latest accepted design for each surface governs its typography, art, composition and motion. Neoblade 1.4 describes how the seven Chakras, the figure and portrait, gilded Tarot previews, serif titles, light and sound work with shared operator controls. Keep the established controls for accessibility, selection, evidence and data integrity. Earlier palette versions below describe lineage. If versions disagree, preserve newer approved work and identify what still needs verification.

Compare the same view before and after on desktop and phone. Start at the sky, enter Soul, open a Card and return. In the record, select a skill and follow it to a project. Repeat changed paths with keyboard, motion off and muted sound. Preserve the selection, legible result, source and return route. If a new design is accepted, update the relevant guide and dated review so the next change starts there.

## Start with the question on the screen

| A visitor wants to know | A good first view | What they should leave with |
| --- | --- | --- |
| What is Hapa? | **Star map** → **Watch seven tools at work** | Each star has a job. The seven groups show how those jobs fit together. |
| Where does a character get a memory? | **For your agent** → **Give a character a memory** → **Map this selection** | Which tool holds the record, who uses it and which exchanges are documented. |
| How did Calder and AI work together? | **Living résumé** → **Skill tree** → **Work** | Which requests named the project, what only appeared in replies, and what the recorded tool does. |
| Which skills meet in a project? | **Skill tree** → **Skill paths** or **Loadout** | An actual combination, its projects and an example they can open. |
| What can travel between apps? | **Cards** → the four illustrations | A record of an exchange, a repeatable method, a tool's capability or a shared rule. |
| How can I adapt this? | **Explore** → search for a tool → add it to a brief | A small reusable selection with source links. The visitor supplies their own context where they choose. |

## Two ways of seeing the same work

**The sky shows relationships.** Keep the figure and seven flower centers stable. Each constellation extends from a center to its stars. Let the landscape disappear behind the text. Reserve brighter lines for a chosen route. Show a destination, direction and evidence status in words whenever a line carries meaning. A gold diamond is a role or concept. A node is an independently evidenced capability. A video, an individual character and a board remain attached material.

**The record shows scale.** Step through the same landscape into a reading room. The engraved ring around the contributor's portrait echoes the sky. A level baseline, left aligned words, tabular digits and hairline divisions make the record easy to compare. Put requests, replies and their dates before professional history. Keep unknown dates visible. Make the original text and sources reachable even when a short explanation fits.

![The integrated contributor record, with personal turns, sent and returned words, reading, Cards, skills and nodes](illuminated/record.jpg)

**Move between them with one familiar object.** At the seven-part dial in the field guide, a visitor sees a short demonstration. At the dial in the record, the same flower leads to project mentions over time. Keep order, emblem, hue and name stable. Change the evidence alongside the dial to fit the question. A demo shows what the tool did in a recording. Its mention count measures how often it appears in the supplied record.

![The ring as a way to explore contribution dates and open the corresponding project](illuminated/activity.jpg)

On phones and small tablets, selecting a flower can fold the ring into seven touch targets. The same button keeps focus. **Full dial** restores the circle. Keep the title and output visible with the active button. Both views below show Wiki Viewer with Soul selected.

| A change to shared knowledge | Where that tool appears in the record |
| --- | --- |
| ![Wiki Viewer in the guide with the Soul control selected](illuminated/phone-guide.jpg) | ![Wiki Viewer in the contribution record, showing requests by month](illuminated/phone-activity.jpg) |

### The character sheet

![Chakra skills, a highlighted action, a portrait dial and three empty slots](illuminated/skill-tree.jpg)

The figure in the star map represents the whole system. The portrait places an individual at the center of a particular record. Use the flower positions to carry meaning across both scenes. In **Skills**, a mark on the inner ring is one action paired with a subject. Brighter marks recur across conversations. In **Growth**, the same ring follows the month the visitor selects. In **Work**, a group counts its mapped tools.

**Give every role-playing gesture a practical consequence.** Choosing a discipline filters the subjects. Choosing an action brings up its counts and dates. Following a branch opens the actual project where two skills appear. Equipping a skill previews what the next choice would change. A swap always names what leaves and what takes its place.

**Use the two sides of the card to change scale.** The portrait face compares exchanges and conversations across the record. Turn it over to see requests in one project. A teal line or a longer bar must have a readable value and a named unit. Never turn a mention count into XP, a level or a statement of competence.

Keep the engraved silhouette and quiet space around the portrait. Use short responses to deliberate choices, light on the selected path and the same motion and sound controls as the sky. The still view must show the selected state, project name and numbers without a transition. Every card has a text equivalent. [Worked example and agent contract](SKILL_TREE.md) · [Visual review](audits/2026-12-15-character-sheet.md)

### A practical palette

The [shared tokens](../tools/journeys/palette.css) derive from Hapa Design System 1.3 at `6f6ca90`. They are embedded in the offline edition. Neoblade supplies the control surfaces, measured spacing, light and state changes. The sky supplies the figure, lotus geometry, gold leaf, serif titles and spatial order.

| Element | Treatment | Preserve |
| --- | --- | --- |
| Ground | `#02040a` to `#09111f`, translucent navy panels | A quiet center for data and a readable margin for labels. |
| Words | Ivory `#fff5dc`, frost `#e4f2ff`, mist `#b8c8db` | Short Georgia titles, system sans for reading and mono for a small amount of metadata. Keep labels as text. |
| Emphasis | Gilt `#f6cf8d` and a cut corner | Reserve the brightest fill for the next useful action. Use brass lines at the edge of an object. |
| Input | Aqua `#85ebef` | Pair highlights with an outline, explicit label and selected state. Aim for 38 px controls or larger. Use the list as a second way to reach dense star marks. |
| Cards | The family color and title identify a Hapa Card. A Chakra flower identifies the job. | Preserve the original illustration's own palette and aspect ratio. Give the art room to read at thumbnail size. |
| Figures | Print totals and units next to the mark. Preserve source dates and coverage. | No meaning should depend on glow, movement or pitch alone. A group count is a label, never a score. |

| Chakra | Purpose | Color | First note | In the field guide |
| --- | --- | --- | --- | --- |
| Soul | Remember | `#CA9BFF` | G4 | Check a change to shared knowledge in Wiki Viewer. |
| Mind | Understand | `#9DA7FF` | E4 | See what guides a character's replies in Avatar Builder. |
| Voice | Express | `#61D4FF` | D4 | Join a shared table in Roomlet. |
| Execution | Coordinate | `#6CE5B4` | B3 | Find a tool that stopped reporting in Telemetry. |
| Self | Choose | `#FFD36B` | A3 | Change scene order in Catalog. |
| Creation | Make | `#FFA56B` | G3 | Find the backing vocals in Audio Atlas. |
| World | Experience | `#FF7F8D` | E3 | Find a path after sunset in Papa's Island. |

Use the center records in [the atlas data](../Hapa-Constellations/ecosystem.json) for rendering. An older ID such as `role-audio-atlas` still identifies a real tool. Look up its current record to decide how to draw it.

## Motion, light and sound

Give every transition a departure, a destination and a way back.

1. **At rest**, light travels upward over 9.6 seconds and spreads through the constellation. A star's hit area stays put. Long rotations can live behind a portrait. Keep numbers still.
2. **At a choice**, respond to hover or keyboard focus in about 180 ms. Hold the layout fixed. After an enabling gesture the star can play the group's note. Leave scrolling silent.
3. **At selection**, use about 240 ms to indicate the chosen object. A Card can turn with a paper sound. In a reading selection highlight just one recorded exchange, show the two endpoints and let the visitor advance. Use a dashed line and explicit status for a proposal.
4. **At a page change**, give the new title about 550 ms to settle. A short resolving interval marks deliberate navigation. Keep long reading passages stable. Never make the user wait through the choreography to follow a link.
5. **For a full journey**, the chosen flower leads into the constellation, then the Tarot window takes over. Keep the return to the original view, skip, replay, independent music controls and the existing song clock. See [directing a shot](../README.md#directing-a-shot).
6. **When comparing tools**, preserve the last selection in each Chakra for the life of the tab. A return uses a 330 ms stroke with the controls ready from the start. Back restores the reader’s position. Replay always runs the whole entrance. Check the first entrance and the second visit separately with `node tools/check-revisit.cjs .`.
7. **For stillness**, honor reduced motion, the in-app motion control and hidden tabs. Keep the chosen state, the transcript or explanation and play controls legible. Do not turn on music to indicate selection. The [sound score](SOUND.md) describes the mix.

![The four illustrated proposals from Avatar Builder in their reading position](illuminated/cards.jpg)

### Which images belong here?

- Choose one small, legible action and its visible consequence. Use the current build of the actual tool. Label a fixture or illustration accurately. Watch two loops at card size before selecting a replacement. [Demo process](DEMO_UPDATES.md)
- The observatory, valley, archive and study are original illustrated backdrops made for this edition with OpenAI image generation. The [four WebP plates](../tools/journeys/art) are for atmosphere. Keep a clear reading margin and add typography, state and controls in the app.
- The four small JPEGs come from Hapa Avatar Builder's [Codex Build Week set](https://github.com/calderwong/hapa-avatar-builder/blob/c7e16f4ddba3d2278f257fc76fab98d726a78e82/config/codex-build-week-set.json), credited to Hapa.ai / CJ. Match the art key in [plates.json](../tools/journeys/plates.json) to `public-static/demo/wisdom-set/codex-build-week-<art>.png` at that revision. These Krea2 illustrations belong to a curated set derived from July 13–20, 2026. The illustrated proposals are T-03 The Language Garden, S-03 Four-Count Scene Reading, C-01 Novel-Scale Wisdom and P-04 Raw Turn, Derived Card. The short explanations are editorial. Preserve the source titles, status, original link, alt text and corresponding star.
- The portrait, reading records and prior footage travel with their existing edition and attribution. The integrated presentation belongs here. The contributor's standalone site has its own owner and release process.

## Read a selection as a human or an agent

![A five-item reading selection with one directed exchange highlighted and its evidence status in the side panel](illuminated/reading-map.jpg)

A **reading brief** pairs a printable page with a JSON file for an agent. Both cover the same one to seven tools or roles. Choose **For your agent** on the map. Start from a question, add or remove stars, then choose **Map this selection**. Highlight each recorded exchange using the arrows. Expand **Source wording** to compare the short explanation with the original. Selecting a star opens its own detail. **Edit brief** returns to the selection. A visitor can download the brief and give it to their own agent with whatever context they choose.

The **Give a character a memory** path connects five choices. Two exchanges are documented and seven are proposed in this edition. The numbered order suggests what to read first. Arrows describe which way information is documented or expected to move. They can point back to an earlier choice. A proposed connection still needs implementation evidence. No edge means the atlas has no exchange to show.

Open these fragments after `Hapa-Constellations/index.html`. Only map IDs belong in the link.

- `#origins/agents?stars=avatar-builder,role-npc,harness,second-brain-node,dreamer`
- `#sky/brief?stars=avatar-builder,role-npc,harness,second-brain-node,dreamer`

From a checkout or an agent environment with the repository available, read the same selection directly.

```sh
python3 -B tools/atlas.py origins --trail avatar-builder role-npc harness second-brain-node dreamer
python3 -B tools/atlas.py origins --card-examples
```

The CLI returns the document under `data`. Its `handoff` gives the next project question, the check to make and the record owner when known. Use `hapaOrigins.readingPage(ids)` for the matching printable page. Browser code can use `window.hapaOrigins.trail(['avatar-builder','role-npc','harness','second-brain-node','dreamer'])`. `hapaOrigins.examples()` gives the seven demonstrations and their hashes. `hapaOrigins.cardExamples()` returns the four illustrations with their original source. The complete record remains available through the [origin reader](ORIGINS.md#read-the-same-records-without-a-browser).

For an agent preparing advice, keep the visitor's own material in their environment. Begin with their goal and an actual constraint. Pick the smallest set of useful tools. Follow `members` to the original entries. Read `connections` alongside `connectionNotes` and the status of each exchange. `readingReferences` can include a handbook outside the group of stars. Recover the exact documents behind any pivotal claim. Describe what could help, what would have to change and what it would cost the person in time or effort if known. Point back to a demo, an implementation or a relevant recorded decision. Label inference and missing evidence. A reading brief never authorizes access to a tool or to another person's records.

## Change the design safely

| A change to make | Editable source | Check in the app |
| --- | --- | --- |
| A common color, type scale or control | [palette.css](../tools/journeys/palette.css), [sky.css](../tools/journeys/sky.css), [compass.js](../tools/journeys/compass.js) | The whole map, a focused star, a narrow screen and keyboard search. |
| The shared figure or motion | [breath.js](../tools/journeys/breath.js), [journeys.js](../tools/journeys/journeys.js), [sonic.js](../tools/journeys/sonic.js) | A full breath, an interrupted flight, stillness and the return. |
| The embedded résumé | [founding.js](../tools/journeys/founding.js), [character.css](../tools/journeys/character.css), [journal.js](../tools/journeys/journal.js) | The original portrait, counts, search, print, section links, dates and downloadable records. |
| The dial or an example | [exhibits.js](../tools/journeys/exhibits.js), [plates.json](../tools/journeys/plates.json) | All seven choices, the matching star, original recording, status and keyboard controls. |
| A reading path or source explanation | [pathways.js](../tools/journeys/pathways.js), [connections.json](../tools/journeys/connections.json), [selection.js](../tools/journeys/selection.js), [origins.py](../tools/origins.py) | Selection, arrow direction, evidence, source wording, exported document and CLI parity. |
| A new star, scope or demo | [Contributor guide](CONTRIBUTING.md), [recordings](DEMO_UPDATES.md), [source revisions](ORIGINS.md#refresh-either-source) | Preserve IDs, the earlier edition, counts, custody and contribution links. |

### When a connection changes

Each row of `connections.json` binds one short `meaning` to an exact combination of `source`, `target`, `status`, `reference`, `layer`, `label` and `what`. Start from the current edge in `ecosystem.json`. Read the source before writing the short sentence. State what moves, who handles it and what a person can do with it. Keep plans conditional. Do not fill a gap by inventing a dialogue.

Changing any bound field retires the explanation. Duplicate matches also fail closed. The app keeps the source wording available. Reconcile the new row in both the browser and the CLI. Check the changed connection in a two-star selection. Keep the original decision in source history.

### Render and check

From the repository root, update the existing pages after reviewing changes in `tools/journeys/`.

```sh
python3 -B tools/engrave.py --write
python3 -B tools/engrave.py
python3 -B tools/atlas.py check
python3 -B tools/test_illuminated.py
node tools/check-illuminated.cjs .
node tools/check-selection.cjs .
node tools/check-brief.cjs .
node tools/check-revisit.cjs .
node tools/check-directory.cjs .
node tools/check-framing.cjs .
node tools/check-exhibits.cjs .
node tools/check-reading.cjs .
node tools/test-skill-tree.cjs
node tools/check-skill-sheet.cjs .
node tools/check-skill-sheet.cjs . finder
node tools/check-skill-sheet.cjs . equip
node tools/check-skill-sheet.cjs . paths
node tools/check-skill-sheet.cjs . cards
node tools/check-journeys.cjs .atlas-work/tour local .
```

The first command writes the local presentation. It checks the map data, protocol, reading archive and embedded Flowcraft shell, and caps the individual entry page at 25 MiB. Keep new artwork small. Each plate has a 240 KiB limit. The second command detects missing regeneration. Browser checks use an existing `playwright-core` and Chromium, with `NODE_PATH` and `CHROME_BIN` as needed. Pick checks that cover the change. See [agent instructions](../AGENTS.md) for the data, sound and journey checks.

Before sharing, read a real answer on a phone and a laptop. Can a visitor name the tool, identify its source, see the result and explain what is still uncertain? Can an agent recover that same answer without relying on position or color? Leave the revision and any remaining limits with the [editorial project](BOARD.md). The [Pages deployment](HAPA_NODE.md#github-pages) follows `main`. A design branch is a preview.

### Avatar Forge

The design branch adds `#forge` to this same map. Start at any Chakra, turn its card for the remit and boundary, or bring a star or an active skill directly to a build. Keep the public index, the visitor’s settings and the owner’s memory separate. A source link opens the record before it can change a build.

The two 4-up WebP plates `tools/journeys/art/court-{upper,lower}.webp` are original illustrations generated for this workshop with OpenAI ImageGen. The upper row runs from Soul through Execution. The lower row depicts Self, Creation, World and a gathering for the lab. They illustrate functions. They do not portray the owner, record a trial or establish anyone’s identity. Preserve the name, Chakra and task in text. The moving seal, glint, card turn and handoff use the existing motion and audio preferences.

Keep challenge answers out of the search query. Give each result its own scope. A source reaching the lead is an evidence check. A scored model answer belongs in a separately labeled result with its model, input set and cost. Run `node tools/check-forge.cjs .` against the engraved app for changes to this flow.

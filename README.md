# Hapa Constellations

**[Open the live demo](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky)** · [Play the seven journeys](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#intro) · [Browse the directory](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#index) · [Explore the projects](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/projects)

Hapa is a collection of tools that people and AI agents use to make things together. This interactive map shows what each tool does, what it shares and where the work goes next.

[![Open the interactive Hapa star map. Seven constellations group the apps by what they do.](docs/constellations.jpg)](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky)

## Avatar Forge · Under Development

**[Open Avatar Forge](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#forge/soul)** · [Quest Keeper board](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html)

Choose one of seven Chakra specialists, decide which memories and skills it starts with, then compare its answers with a team. The demo includes recorded trials you can explore without installing a model. For offline use, open [the downloaded atlas](Hapa-Constellations/index.html#forge).

**Contribute to the Forge.** [Write one test question](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html#hce-self-261217-cases) or [see a worked example](docs/FORGE_QUESTS.md#worked-example). Each planned quest explains what to deliver, how to check it and how to propose your part on GitHub.

[Three-minute walkthrough](docs/CHAKRA_FORGE.md) · [Research baseline](docs/CHAKRA_MEMORY_RESEARCH.md) · [Measurements](docs/CHAKRA_EXPERIMENTS.md) · [Using your own Second Brain](docs/CHAKRA_OWNER.md)

## Explore the character sheet

[Open the skill tree](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/tree) to explore Calder’s work by Chakra. [Compare learning and building](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/tree?activity=research) to see which questions led into later work in the same conversation.

- **Watch seven tools at work** pairs each Chakra with a real recorded action. **Explore** or `/` jumps to a tool, a concept or another part of the atlas.
- **Activity** counts distinct human inputs across subjects. Separate what Calder asked for, demonstrated and reported. The [agent guide](docs/SKILL_TREE.md#go-from-a-count-to-an-original-exchange) explains how the owner can retrieve exact exchanges.
- **Living résumé** → **Skill tree** shows how Calder’s work with AI combines different skills. Pick a Chakra, choose a subject and action, then equip up to three skills to find projects that use them together. Turn a character card over to see the requests behind a project.
- **Work** follows tool mentions, **Growth** shows first appearances and **Loadout** compares combinations. [Tour the character sheet and read the numbers](docs/SKILL_TREE.md).
- **For your agent** → **Give a character a memory** → **Map this selection** traces the recorded exchanges. Download that brief or assemble a different one from up to seven stars.

[Design guide and examples](docs/ILLUMINATED.md) · [Selection and evidence format](docs/ORIGINS.md#bring-a-question-to-the-map)

## Start with a question

- **Where does a memory come from?** Open [Soul](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#cluster/7) and follow Second Brain back to the source of a memory.
- **What does a tool actually do?** Choose a star to open its Tarot Card. Enlarge a looping preview, then follow a connection to a related tool. Gold diamonds explain concepts such as [Hapa Cards](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#cards).
- **How does Hapa learn?** Follow [the learning loop](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#loop/avatar/0) to music, then open [the diagram](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#flow/13/0) in Flowcraft to inspect each step.
- **What work led here?** [Calder Wong’s Living Résumé](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins) brings together exchanges with AI, skills, reading, Hapa Cards and project history. Follow [a build](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/resume/builds) to the decisions and evidence behind it, or [look up a node](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/nodes).

The demo runs in your browser without a Hapa account. Choose **Enable sound** for map cues. Music has its own playback controls. **Motion off** keeps the map still. The GitHub icon in the upper right brings you back here.

[Visitor guide](Hapa-Constellations/README.md) · [Text directory](Hapa-Constellations/Directory.md) · [Human and agent guide to the evidence](docs/ORIGINS.md)

**One entry point for agents**

Open [For your agent](Hapa-Constellations/index.html#origins/agents). Pick a goal or select up to seven tools and roles. Save the reading brief as a printable HTML page or give your agent the matching JSON. Each explains which connections have evidence and what your project still needs to establish. See [how to read a brief](docs/ORIGINS.md#bring-a-question-to-the-map) for the command line and browser interface.

For current activity counts, read [Skill-Activity.json](Hapa-Constellations/Skill-Activity.json) or run `node tools/skill-tree.cjs --activity research`. For the earlier résumé snapshot, use `python3 -B tools/atlas.py origins --document contributions.json --pointer /conversations/totals`. Search with `python3 -B tools/atlas.py origins --query "second brain"` or take the entire map, protocol and published résumé with `python3 -B tools/atlas.py origins --full`. The [map and source index](Hapa-Constellations/ecosystem.json) points into the [complete reading edition](Hapa-Constellations/Living-Resume.json). This is the same reading edition available from [the agent view](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#origins/agents). Links to separately managed projects may require access.

[Hapa Protocol](Hapa-Constellations/README.md#hapa-protocol-and-hapa-cards) is a set of working agreements for people and AI agents. It describes how to choose what to do next, preserve the reasons behind decisions and share results between apps. A Hapa Card is a portable record that apps can display and act on. Choose **Protocol** or **Cards** in the map to read the seven principles.

**For agents** — read the [structured edition](tools/journeys/primer.json) or use `python3 -B tools/atlas.py primer nodes` for just one chapter and its sources. [Reading routes and maintenance](docs/TEACHING.md)

## Open the map offline

[Download the ZIP](https://github.com/calderwong/hapa-ecosystem-flowcraft/archive/refs/heads/main.zip) and extract it, or clone the repository. Open `Hapa-Constellations/index.html` directly in a browser. Keep its folder and the two neighboring HTML files together for the demos and review history. The map, [sounds](docs/SOUND.md), Tarot previews and embedded résumé work offline. Links to other sites need a connection.

```sh
git clone https://github.com/calderwong/hapa-ecosystem-flowcraft.git
cd hapa-ecosystem-flowcraft
```

The atlas contains a dated selection of examples. A star identifies a tool. A gold diamond explains a role or concept. The diagrams below are an earlier, separate view of who owns which records.

## Maintain the star map

GitHub Pages serves the files on `main` from the repository root. [The entry page](index.html) forwards the query and fragment to [the app](Hapa-Constellations/index.html). The demo and the offline edition share the same player, recordings and data. Use the [publication checks](docs/HAPA_NODE.md#github-pages) before merging changes to the site.

| I want to… | Start here |
| --- | --- |
| Change the look, transitions or navigation | [Design guide and examples](docs/ILLUMINATED.md) |
| Read or refresh the published work history | [Living Résumé and source updates](docs/ORIGINS.md) |
| Add an app, service, role or concept | [Try a fictional star and a gold diamond in a separate preview](docs/CONTRIBUTING.md) |
| Replace a looping Tarot preview | [Record and check one meaningful action](docs/DEMO_UPDATES.md) |
| Pick up an assigned task | [Agents](AGENTS.md) · [Editorial board](docs/BOARD.md) |
| See which Hapa requirements this edition covers | [Protocol review and recovery](docs/HAPA_NODE.md) · [Draft standard](docs/standards/base-hapa-node/0.1.0-draft.1/STANDARD.md) |

From this checkout with Python 3.9 or newer, run `python3 -B tools/atlas.py check`. Try `python3 -B tools/atlas.py preview docs/examples/first-contribution.json`. Open the returned `data.open` path to explore the practice Cards without changing the original. The editor works offline. For an optional live comparison of the bundled résumé with public GitHub, run `python3 -B tools/atlas.py compare-origin --github`. [Check the local checkout and deployed files too](docs/ORIGINS.md#refresh-either-source).

## Flowcraft ownership charts

**Start here:** [Visual overview](overview.svg) · [Offline editable overview](overview.flowcraft.html) · [All 29 native charts](docs/chart-index.md) · [Evidence and boundaries](docs/EVIDENCE.md)

![Core ownership and exchange routes](overview.svg)

The main question this atlas answers is **who owns the record, and what moves between owners?** It also shows where the answer is still unverified. Use the overview first, then open a domain or route for the detail.

| If you want to see… | Open in Flowcraft |
| --- | --- |
| The complete inventory and mapped links | [Full network](diagrams/full-network.flowcraft.json) |
| Onboarding, canon and discovery | [Orientation](diagrams/domain-orientation.flowcraft.json) |
| Boards, evidence, and coordination | [Operations](diagrams/domain-operations.flowcraft.json) · [Overwatch → GitHub](diagrams/route-overwatch-nexus-github.flowcraft.json) |
| How Cards move, and what owns history | [Cards and storage](diagrams/domain-data.flowcraft.json) · [Card Plane replication](diagrams/route-universal-hapa-card-plane-replication.flowcraft.json) |
| Avatars, apps and agent work | [Authoring and work surfaces](diagrams/domain-apps.flowcraft.json) · [Overcard control](diagrams/route-universal-overcard-cross-node-control.flowcraft.json) |
| Generation, music, asset flow | [Media](diagrams/domain-media.flowcraft.json) · [Aholo splat display](diagrams/route-hapa-aholo-viewer-splat-display.flowcraft.json) |
| Games and world projections | [Worlds and simulations](diagrams/domain-world.flowcraft.json) · [Repo-to-ship route](diagrams/route-black-horizon-repo-to-ship-world-loop.flowcraft.json) |

## How it fits

1. **Discover and choose an owner.** Node Space, the wiki and Hapa Awesome orient users and agents, but catalog entries and board status do not prove a service is live.
2. **Work in the owning node.** Operators, Avatars and agents work through the app's own APIs and controls. Overwatch stores work decisions and evidence; Quest Keeper is a projection. The private GitHub mirror catches up to current status, not to every intermediate event.
3. **Keep ownership and serving separate.** Second Brain owns native memory evidence; the wiki owns approved canon. For admitted Card events only, Overwind Postgres owns subscriber history; Redis, Elasticsearch and Lance are serving or retrieval projections with different responsibilities.
4. **Keep runtimes distinct.** Avatar Builder owns Avatar authoring; Mesh Avatar renders a performance. Media Hub routes jobs but does not turn generation into publication. Local game and collaboration checks are not two-home acceptance.

## Open, inspect, edit

- Download the HTML file and open it locally for an editable overview. Or open Flowcraft and import one of the `.flowcraft.json` files. Each file is a separate chart; they do not require a shared workspace or a live service.
- Click a shape for its role, maturity and source key. Edge labels name transport and evidence class. Solid green is directly observed within its stated boundary; solid blue reflects bounded test or release evidence. Dashed arrows are documented, configured, offline-only or planned, and are not live end-to-end claims.
- Versioned sources: [inventory](data/inventory.json), [relationship ledger](data/relationships.tsv), [protocol route inputs](data/protocol-routes.json), [board registry snapshot](data/board-register.json), and [chart manifest](data/chart-manifest.json). The board snapshot contains no card data or avatar board identifiers.
- The HTML embeds Flowcraft's local editor, not a hosted service. For a GitHub-native alternative, use the [Mermaid overview](docs/overview-mermaid.md).

## Coverage and updates

Snapshot dated **2026-11-30 UTC**: 96 inventoried nodes, stores and actors; 77 curated directional relationships; 19 transcribed protocol routes, plus one separately verified mirror route. Of the 96 entries, 32 are inventory-only: this atlas has not established their links. The board cross-reference covers 128 project board records plus a count of 75 avatar boards. A board can be a program, a workstream, or an archive rather than a running node. Unmatched board IDs are kept visible, never turned into invented runtime edges. Of the 62 unmatched project-board records, 52 are active; the other 10 are Aholo archives.

Rebuild from the committed data with `node tools/build.mjs <Flowcraft checkout>`. Use the Flowcraft revision in the manifest to reproduce the renderer. `python3 tools/collect.py <Hapa front-door checkout>` refreshes the inventory and protocol inputs from that checkout and the local Overwatch registry; inspect the diff and review edge evidence before publishing. No schedule or automatic graph refresh is installed.



## Maintainer checks

See the [agent guide](AGENTS.md) for verification steps and data boundaries. The [manifest](hapa-node.json) identifies this project. A checkout alone does not start a service.

## Seven Chakra journeys in Constellations

The [visitor guide](tools/journeys/visit.md) accompanies the installed map. The existing sky is frame zero. Click a flower or its name, follow the stars into a Tarot Card, and choose another star to see a different example. The card and detail page share one player. The seven chapters of `#intro` use the same geometry, Cards and soundtrack as the atlas. The examples illustrate a learning cycle through several apps. They make no claim of an end-to-end runtime connection.

### Directing a shot

On the opening map the figure takes one breath every 9.6 seconds. The visitor’s **Motion off** control and reduced motion keep the sky still. To frame a silent shot with motion enabled, open `#sky`, call `window.hapaJourney.sky.sample(4)` to hold the fourth second and `window.hapaJourney.sky.resume()` to continue. The [light and movement](tools/journeys/breath.js) follow the illustrated contours and the existing paths. The learning loop follows its own musical clock.

Open `#cluster/7` for Soul or use any Chakra number from 1 to 7. Wait for `window.hapaJourney.shot` to match. Pass the animation a phase from 0 (sky) to 1 (deck). Hold time advances the light field. Clip and score time are independent absolute seconds. A reverse shot samples descending phases with the caption suppressed. Reuse the same viewport, fonts and motion settings when matching shots.

```js
const scene = window.hapaJourney
await scene.renderFrame({phase: 0.49, scoreTime: 8})
await scene.renderFrame({phase: 1, hold: 2, clipTime: 2, scoreTime: 12})
await scene.renderFrame({phase: 0.35, reverse: true, scoreTime: 14})
scene.resume()
```

Change [chapter examples](tools/journeys/chapters.js), [procedural light](tools/journeys/light.js), [Card staging](tools/journeys/journeys.js) and the [introduction edit](tools/journeys/introduction.js) at their source. Every featured ID must be an existing member of that group. Keep demo, tour, illustration and role labels intact.

### Review a design change in a normal checkout

Run `python3 -B tools/engrave.py --write` after changing the visual sources. Open `Hapa-Constellations/index.html`. With Playwright and Chromium available, run `node tools/check-journeys.cjs .atlas-work/tour local .` to exercise the current file. The local report records its digest and the route checks in `.atlas-work/tour/local.json`. It cannot serve as an installation or deployment receipt. See [illustrations, motion and data checks](docs/ILLUMINATED.md#render-and-check).

### Owner installation with a previous delivery ledger

This is an optional installation workflow for the original editor. A contributor with just this checkout should use [the standalone guide](docs/CONTRIBUTING.md) above.

Use the existing private staging root outside Git. Set `previous` to the last installed edition with its original ledger and `next` to a fresh sibling on the same volume. The parent must retain the screening directory. Reuse the reviewed media in place. Set `NODE_PATH` and `CHROME_BIN` as below. The tests use one headless Chromium tab offline. Run them sequentially.

```sh
umask 077
python3 -B tools/test_journeys.py
python3 -B tools/journeys.py "$previous" "$next"
node tools/check-journeys.cjs "$next" verify
node tools/check-breath.cjs "$next/staged" "$next/breathing-proof"
node tools/check-journeys.cjs "$next" watch
```

`verify` checks every star and seven return trips. `watch` plays the entire scored introduction and records media progression. Review the picture and the receipts. For an optional motion study set `ATLAS_VOLUME` to the mounted external store and `FFMPEG_BIN` to the absolute encoder path. Run `node tools/render-journey-preview.cjs "$next" --probe` before using `--preview`. The preview streams frames, creates no frame directory and refuses to replace a finished film.

To export one silent breath from the opening sky, add `--sky` after both `--probe` and `--preview`. The shot captures the map without the sidebar at 30 frames per second. It omits the repeated end frame so it can loop.

For a local cutover only, `python3 -B tools/install_map.py "$next"` checks the old ledger and the new browser receipt, verifies every member of the offline ZIP, then switches the entry last. Use `node tools/check-journeys.cjs "$next" readback "$outputs"` with the directory containing the installed Hapa-Constellations folder. To undo that cutover before any further changes use `python3 -B tools/install_map.py "$next" --restore`. Keep both ledgers. The reviewed distributable, including playback assets, belongs in this repository. Keep original takes, machine settings, working ledgers and scratch reports outside Git.

## Interface coverage

| Capability | UI | API | CLI | Data source | Authorization | Verification | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Review the editable Hapa ownership diagrams | Flowcraft overview | Static files | `node tools/build.mjs` with the pinned checkout | Committed chart data | Authorized project inputs | [Scoped check](AGENTS.md#verification) | Derived atlas |
| Trace a build through the Living Résumé | Contribution record, node history, Proof Map and evidence | `window.hapaOrigins` | `python3 -B tools/atlas.py origins` | Published résumé revision and current map | Public reading edition | `tools/check-origins.cjs` | Pages, offline records and optional original site |
| Compare skills and projects | Character sheet, skill tree, project paths and two-sided cards | `hapaOrigins.skillTree()`, `loadout(ids)`, `characterCard(ids,key)` | `node tools/skill-tree.cjs` | [Published record and editorial groups](docs/SKILL_TREE.md#what-the-numbers-mean) | Local selection, no account required | `tools/test-skill-tree.cjs`, `tools/check-skill-sheet.cjs` | Pages and offline |
| Explore seven Chakras and loop Tarot Cards | Star map and introduction | `window.hapaJourney` | `python3 -B tools/journeys.py` | Reviewed map edition | Public reading | `tools/check-journeys.cjs` | Pages and offline |

## Historical reconstruction with owner inputs

**For earlier editions only.** The procedures below describe the source collection and original reconciliation. They require an existing editor workspace. The early recorder assumed a fixed order of 179 entries. Do not use these commands as the starting point for adding stars or updating a clip on the current map.

Use Python 3.9+, authenticated GitHub CLI, the existing Second Brain database and both running board services. The original Flowcraft chart collector remains a historical chart tool. Run the following in this repository for the private Constellations directory and demo queue.

```sh
umask 077
python3 -B tools/test_constellations.py
python3 -B tools/constellations.py "$private/inputs.json"
node tools/check-constellations.cjs "$private/current"
```

Set private to a mode 0700 directory outside Git. Use an owner-only JSON object with absolute paths. Supply db (Second Brain SQLite), kanban (Overwatch checkout), roots (array of source workspace directories), launch (telemetry launcher registry), instances (saved service observations), generator (Chakra generator root containing screening/board.json), outputs (parent of the original atlas and demo HTML), game (workspace parent for the three game workstreams), mimi (Living Atlas source), and language (source checkout with the WikiDict catalog). Use the installed playwright-core through NODE_PATH and its matching headless shell through CHROME_BIN for readback. PREVIEW_DIR optionally selects a private screenshot directory.

Read status.json first. PARTIAL means the candidate is unavailable or stale. A failed input leaves current pointing to the prior generation. A successful build atomically switches current after checking hashes and coverage. Re-run the browser check for that generation before adoption. Open current/Hapa-Constellations/index.html#index and current/Hapa-Constellations-Demos.html. Keep the folder private and on this machine. Linked clips and owner sources remain in place. The candidate is a projection, never an instruction to overwrite a working edition.

crosswalk.json records scope, pagination, revisions, stable mappings and source observations. queue.json preserves film IDs and proofs. exceptions.json names row-level reviews. The original sky retains the editorial placements. Staging is searchable and separate from permission to record. Missing board links, unconfirmed aliases and non-node boards remain explicit. Snapshot observations cannot establish current service health. The workspace boundary and excluded cache and media trees are in the source receipt. Include deep source roots explicitly. Branch failures affect status independently of existence.

The single foreground collector owns one sequential GitHub client at a time, no worker retries, no database writes and no service launches. Budget a minute for a typical two-page account and local catalogs, with a 210-second collection ceiling. It holds an exclusive lock and reserves a 128 MiB directory cap for aggregate private candidates and control files. A failed generation can be rerun after the source is repaired. Keep the previous usable generation for rollback. Review retained generations before admitting more writes at the cap. No media copies, automated cleanup or recurring refresh.

### Editor pickup

The original editor used stellar.mjs, screening/quests.mjs and screening/snapshot.py. They read and write the earlier ecosystem.json and screening/board.json. Those files belong to a separate owner workspace. Never run a writer through the private editor link.

The reconciliation also reads editorial/render.json, screening/catalog.json and screening/list-check.json. Compare status.json inputs.edition.ownerChecks with the active files. An advanced board can still support a private preview when every finished film agrees. The select command requires all three checks and the same edition bytes. Owners.json documents local exceptions with native source links and observed hashes. No GitHub identity is inherited.

After the browser readback, set expected to unset on first use, original after restore, or the exact previous candidate ID. Substitute preview for select for a private working review. Both commands change only the private editor link. Readers opt in by using editor/Hapa-Constellations/index.html#index and editor/Hapa-Constellations-Demos.html together.

```sh
version=$(readlink "$private/current")
python3 -B tools/editor.py "$private/inputs.json" check --expected "$expected" --candidate "$version"
python3 -B tools/editor.py "$private/inputs.json" select --expected "$expected" --candidate "$version"
# Return both reading links to the original pair, even during a collection outage
python3 -B tools/editor.py "$private/inputs.json" restore --expected "$version"
```

The generator and its ZIP keep their fixed editorial inputs. The projection adds no quests, recording jobs or footage. A selector switch affects only readers using these paired links. If sources advance, rerun reconciliation after the next completed shot list and review the new candidate.

### Procedural demo review

The targets in tools/procedural.py are pinned to the private Demo Library brief. Review a new brief and its exact action IDs before updating the pin. The Worldweaver revision is a separate integration checkpoint. An unavailable or moved branch leaves the original star and a review item. The proposed actions live in targets on the crosswalk, sky and queue. They carry their own source revision and recording status. Only the upstream screening evidence determines a film's completion. Before selecting, the reader verifies every completed film and poster, including embedded previews.

### Capability identity and counts

The inventory includes registration records, projects, media, profiles, roles, old builds and repositories. Never use its row count, registration count, legacy star count or filming eligibility as a node count. Only reviewed independent capabilities may enter the node layer. Keep roles and workstreams visibly separate and retain all earlier IDs, film evidence and repository history.

Supply an owner-private review object keyed by inventory UID. Bind each decision to star, kind, declared ID (null when absent), sorted repos and manifestHashes (the sorted distinct hashes of its local manifest and registration records). Give it a category, a stable family shared by equivalent implementations, a reason, source evidence and optional parent for children or aliases. Classify as capability, role, workstream, child, alias, reference, inventory or hold. A new or changed binding needs review. Decide equivalence from the owned action and output. A distinct repository ID or label cannot establish that distinction. A review remains a human assertion. The checker cannot infer undocumented equivalences.

```sh
umask 077
python3 -B tools/identity.py "$private/current/crosswalk.json" "$review" > "$private/report.json"
python3 -B tools/identity.py "$private/current/crosswalk.json" "$review" --selection "$proposed" > "$private/checked.json"
```

Use a proposed JSON array of UIDs for the entire capability layer. Require successful exit before consuming selection.placements and its capabilityNodes count. The selection rejects missing, unreviewed, duplicate, conflicting, persona, media and role records. Omitting selection produces an audit only. Optionally supply the review path as identityReview in private collection inputs to include identity.json and counts.identity. The reviewer changes neither a live map nor a film assignment. Capture and board histories remain with the editor.

## License

[CC BY-SA 4.0](LICENSE): free to use, change and sell. Name who made it with one link back, and share what you change under the same terms. What was taken from here under CC BY 4.0 before December 30, 2026 stays CC BY. The programs are under [MIT](LICENSES/MIT.txt). Who made it, what is in it from others and what is not given: [NOTICE.md](NOTICE.md). Why this license: [Licenses and credit](https://github.com/calderwong/hapa/blob/main/docs/LICENSING.md).

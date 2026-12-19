# Hapa Constellations · protocol review

**Scope** — the interactive app inside [Hapa Ecosystem Flowcraft Atlas](../README.md), repository ID `1477367327`, node `hapa-ecosystem-flowcraft`. Reviewed 13 December 2026 UTC, against the [playable source checkpoint](https://github.com/calderwong/hapa-ecosystem-flowcraft/tree/ea17f10e46369214f41d49d2d1389a617a721b0e) and the contributor tools in this checkout. [Agents](../AGENTS.md) · [Board](BOARD.md)

**Design branch update, December 17, 2026 UTC.** [Avatar Forge](CHAKRA_FORGE.md) extends the atlas with seven builds and party trials. It shares source records with the map and character sheet. The optional [local desk](CHAKRA_OWNER.md) can verify owner-authorized originals and read the model's measurements. The original review below predates this work. Neither a new node nor a Pages deployment is required to open the offline demo.

**Conclusion.** The offline edition is useful for learning and can be maintained from Git. It targets the draft standard. Full node conformance remains **unassessed**. Treat the seven Chakras as a teaching model. The seven protocol requirements below concern operation and evidence.

## Purpose and boundaries

The [seven ideas in the reader](TEACHING.md) explain Hapa’s philosophy. The [seven Chakras](../Hapa-Constellations/README.md#seven-chakra-journeys) group the tools on the map. The seven pillars below are the separate engineering standard. The new reading operation is available in the page, through its read-only JavaScript interface and through the local CLI. The Catalog example describes another node’s documented interfaces.

A newcomer can choose a Chakra, see what a tool does and follow a relationship to its neighbor. A maintainer can add a reviewed capability or role, or replace an ordinary action recording without rediscovering the entire fleet. The map owns its explanation and selected examples. It cannot start a represented app, write an Avatar memory, certify an event, approve rights or establish that a service is live. The older diagram dataset is a separate dated view.

The [manifest](../hapa-node.json) keeps the host identity. This edition adds no second registration for the map. Second Brain owns source-linked memory, the Wiki owns curated canon and Overwatch owns work events. Quest Keeper reads board state. Links and example handoffs convey no access.

The [Living Résumé](ORIGINS.md) opens the complete pinned profile offline. It leads with Calder’s measured exchanges, words, skills, cards and projects. The per-node view connects that record to specific app behavior and sources. The résumé also retains its professional history, character sheet and learning catalog. The source owner controls corrections to those records. This atlas owns the explanations and reviewed links. Their versions can advance independently. Keep the full context export within the audience of the map.

## Standard pin

The [adoption sidecar](../hapa-standard.json) targets [Base Hapa Node 0.1.0-draft.1](standards/base-hapa-node/0.1.0-draft.1/STANDARD.md). The [release manifest](standards/base-hapa-node/0.1.0-draft.1/release.json) and its 18 listed members were copied byte-for-byte from the owner front door and checked by size, SHA-256 and the sorted aggregate hash. The custodian is Second Brain. The release is a bootstrap draft with no adopted pin. The [action capture draft](DEMO_UPDATES.md#evidence-and-rechecks) informs demonstration review. A passing playback test cannot validate rights, freshness or runtime integration.

## Seven-pillar mapping

| Requirement | What works here | Open evidence or next action |
| --- | --- | --- |
| Authoritative persistence | Git preserves the checked-in app and source. Embedded and readable JSON must agree. Replacement records pair previous and new hashes. | No proof of an append-only peer-transferable owner log for the entire map. Preserve historical decisions with their owners and prove replay across instances before claiming this. |
| Work and Quest Keeper | A [scoped board binding](../.hapa/board.json) points to the existing Overwatch project and GitHub reader. The recorded totals matched at review. | Check a current owner watermark and the same task states in Quest Keeper and the mirror. This is an editorial scope, not proof of a repo-wide binding. |
| Capability surfaces | Offline browser, a scene API and a local contributor CLI cover different jobs. | No complete UI, CLI, service API and desktop wrapper parity. Agree the supported operations and authority boundaries, then test each. |
| Documentation | [Visitor guide](../Hapa-Constellations/README.md), [walkthrough](CONTRIBUTING.md), [demo updates](DEMO_UPDATES.md), [agent guide](../AGENTS.md), pin and this review ship together. | Keep each example and its tests in the same change as the workflow. Formal acceptance still needs a scoped build and case report. |
| Telemetry | Local checks report counts, duration and failures. The player works offline. | No runtime Telemetry registration, receipt or delivery check was demonstrated. Resolve the host's registered owner before proposing reporting. |
| Second Brain and Wiki | Source locators, earlier IDs, chapter sources and recorded decisions support handoff. | No verified ingestion or accepted Wiki article for this release. Check the existing owner records and versioned acknowledgements before claiming registration. |
| I/O Bar | Cards explain examples, origins and limitations. | A visitor explanation is different from an operational I/O Bar. No standardized runtime status, transfer controls or receipt flow is claimed. |

For any adoption claim, use the [conformance guide](standards/base-hapa-node/0.1.0-draft.1/CONFORMANCE.md) at the exact source, packaged build, platform, profile and release. Keep untested requirements distinct from demonstrated failures.

## Capability parity

| Job | Browser | Programmatic path | Authority and check |
| --- | --- | --- | --- |
| Find a tool or concept | `#sky`, `#star/ID`, `#index/roles` | `tools/atlas.py show ID` reads the snapshot | Local read. Check the canonical ID and role before interpreting it. |
| Read the work behind Hapa | `#origins`, `#origins/nodes`, `#origins/proof` and `#origins/agents` | `window.hapaOrigins` and `tools/atlas.py origins` | Dated public source records and a public reading edition. Check document, pointer, revision and claim scope. |
| Map a reading selection | **For your agent** → **Map this selection** | `hapaOrigins.trail(ids)` and `tools/atlas.py origins --trail ID …` | One to seven mapped IDs, the corresponding connections, status and source notes. No visitor records are imported. |
| Study an illustrated example | **Cards** or **Field guide** | `hapaOrigins.cardExamples()`, `origins --card-examples` and `hapaOrigins.examples()` for recordings | [Design sources and scope](ILLUMINATED.md). Retain proposal, fixture and recording labels. |
| Check public and local revisions | Source dates and history links on the agent page | `tools/atlas.py compare-origin` | Local by default. `--github` reads the public main commit. `--pages` compares deployed text against its verified checkout. No uploads or branch changes. |
| Refresh the reading edition | Review the generated preview | `tools/atlas.py refresh-origin` | Compares a clean published checkout and the source index. Apply requires a matching reviewed digest. |
| Follow a journey | `#cluster/7`, `#intro`, `#loop` | `window.hapaJourney` in the local page | Presentation only. Check return to sky and muted replay. |
| Propose or update a Card | Inspect the separate preview | `plan`, `preview`, `apply` | Local filesystem and contributor branch. Exact edition, content checks and human review are separate. |
| Change a source app or task | Follow an authorized owner link | No source-app or task writer in this CLI | Use the respective owner. The demo list is a projection. |

## Persistence and recovery

- The complete distributable is [Hapa-Constellations](../Hapa-Constellations/) and the two adjacent HTML review pages. `ecosystem.json` matches `sky` in `index.html`. The opening page carries the map, controls, timing and thumbnail fallbacks. Movies and posters use `Clips/`. Keep the complete `Blocks/` directory for the soundtrack, résumé records and profile previews. The JSON alone cannot rebuild it.
- [The editor](../tools/atlas.py) consumes that checked-in edition. The [journey renderer](../tools/journeys.py) owns the inline scene layer. The [map generator](../tools/map_view.py) and older collectors use separate, owner-supplied inputs. An upstream regeneration can erase later edits unless you reconcile `editorialChanges` and prior IDs first. The legacy recording tool assumed a fixed 179-row order. It is unsuitable for the current edition.
- `check` validates paired data, identities, routes, chapter pins, counters, selected owners, poster and video hashes, score, demo list, directory and the agreement between the embedded résumé and its companion file. Its base covers the entry page, visitor guide, directory and demo queue. It is not a checksum of every file in the repository. The initial playable checkpoint contained 138 files. This edition adds `Living-Resume.json` for direct access to the same source records. Count capabilities from the map, independently of the number of files.
- `.atlas-work` is disposable local scratch. A preview has one 76 MiB cap. The source in Git, original media, owner proofs and any board events have separate custody. Keep raw recordings on owner storage. Never place original evidence only in a preview.
- Start from a clean named branch. `apply` stages files before moving them individually and writes the entry last. It is **not a multi-file transaction**. On interruption, stop the writer, compare `git status` and the preview file list, keep any unrelated changes and recover only those paths from the last good commit or the complete reviewed preview. Verify hashes and rerun `check` before opening or shipping. For an already committed bad change use a scoped revert, preserving both decisions.
- A missing private repository or local evidence link limits drill-down. It should not break playback. Some older source links belong to the original installation. Test offline before depending on them. In the public app an owner-only reference displays the source label in place of a device link.

## What opens on demand

The same entry supports a downloaded checkout and Pages. Opening the sky has a 3,000,000 byte gzip budget. The soundtrack loads when requested. The résumé layout, preview media, title catalog and original source library have independent blocks. Opening the current sheet requires only the layout and preview media. The source library opens on an explicit evidence request. Each block contains numbered data strings for a temporary hidden element. This allows double-click use without a local web server. The browser checks the payload digest before use and also checks stylesheet integrity on HTTP. Movies keep their original MP4 bytes, with hashes checked at build and review.

[Delivery](../tools/delivery.py) reassembles the historical format in memory for the existing editors, checks the round trip and writes content-addressed members before the entry. Run `python3 -B tools/engrave.py` and `python3 -B tools/atlas.py check`. Use `node tools/check-delivery.cjs .` for a local file and a temporary loopback check at a simulated 4 Mbps. It opens the star list, plays a linked clip, decodes sound, checks the full sheet and recovers from a corrupt record. A local timing sample describes that run only.

## GitHub Pages

The [live map](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#sky) and the offline app share one entry file. GitHub Pages serves `main` at `/` with `.nojekyll`. The root [index](../index.html) forwards the query and route to the app without adding a second browser history entry. The [header](../tools/journeys/sonic.js) includes the GitHub mark from [Primer Octicons](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg) with its MIT notice.

Before merging, run `python3 -B tools/test_pages.py` and `python3 -B tools/atlas.py check`. Keep generated HTML, the readable map and the demo list in sync. [Portable references](../tools/portable.py) preserve labels and board IDs, link matched published files and leave owner-only references as text. A contributor should never need an operator’s machine to open the map. The [board mirror](BOARD.md) retains its own audience and update process.

After deploying, compare the Pages build commit with the intended `main` revision. Check the public README, the top-right GitHub link, a phone-sized Chakra journey, a looping clip, the project directory and the Flowcraft editor from a signed-out session. A successful Git push alone cannot establish that a visitor can use the site.

## History from 0 to 1

The first Flowcraft charts documented ownership. The atlas added learning paths and used Tarot Cards to show an example at the point of explanation. Raw repository and board counts then overstated the number of usable tools. The editor separated unique capabilities from roles, aliases and review records. [Owner routing](https://github.com/calderwong/hapa-ecosystem-flowcraft/commit/2d4aea1) kept a demo associated with its real app even when a role presented it. [Seven transitions](https://github.com/calderwong/hapa-ecosystem-flowcraft/commit/88318c6) and [continuous playback](https://github.com/calderwong/hapa-ecosystem-flowcraft/commit/97252ac) made the original sky the opening and return frame. The playable checkpoint then put the actual browser files in the same repository as the generators.

The reference edition has 138 verified nodes, 16 role annotations, 303 other records and 136 connections of varying evidence strength. It retains 45 action demos, nine tours and three supporting clips. Additional embedded lesson assets are not extra completed demos. Run `check` for the checkout you hold.

## Updates and retirement

Change the Card when its promise changes. Renew the recording when the demonstrated operation changes. Preserve the former app ID and the evidence behind a rename. If a tool retires, review the old links, update its disposition and review active demo ownership before moving it out of the visible layer. Update the board with the decision, source revision, replacement and known gaps. No scheduler, background capture or live publisher is installed.

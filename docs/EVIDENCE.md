# Evidence ledger and boundaries

This is an architecture snapshot, not a certification or an exhaustive live dependency scan. The route sidecars describe protocol intent; their Flowcraft diagrams explicitly mark the sequence as documentary. **Source access:** the exact front-door revision was verified in the Nexus checkout, but it does not resolve in the calderwong/hapa GitHub copy checked for this atlas. Use the frozen sanitized [inventory](../data/inventory.json), [relationship ledger](../data/relationships.tsv) and [route inputs](../data/protocol-routes.json) from here. They are derived records, not copies of original source files. [Local file witnesses](../data/front-door-doc-witnesses.json) identify the exact source bytes for a reviewer on Nexus.

Transport labels are directional descriptions of what moves. `REF` is an orientation or distinction, never an integration. An arrow annotated "documented" is not proof a service is active today.

| Key | Source | Boundary |
| --- | --- | --- |
| NODE | Nexus-only exact front-door `docs/NODE_MAP.md`; local Git commit `abf19e724c694077f42915849a2b0ecff89437ee`; exact file hash and line in [inventory](../data/inventory.json). | Owner descriptions and local maturity labels; claims not independently rerun. |
| ARCH | Nexus front-door `docs/ECOSYSTEM_ARCHITECTURE.md`, byte-verified at the local commit. | Architecture and ownership model. The architecture document is a draft, not a deployment manifest. |
| FLOW | Nexus `docs/FLOWCHART.md` at the local commit. [Public main copy for orientation](https://github.com/calderwong/hapa/blob/main/docs/FLOWCHART.md), not the pinned input. | Documentary links; directional exchanges in graph use the owner's terminology, not runtime trace data. |
| CARD | Nexus `docs/UNIVERSAL_HAPA_CARD_PLANE.md`, byte-verified at the local commit, plus [derived route](../diagrams/route-universal-hapa-card-plane-replication.flowcraft.json). | Distinguishes native custody, publication intent, admission, immutable subscriber truth and rebuildable views. |
| MIRROR | [Private board mirror and runbook](https://github.com/calderwong/hapa-tech-inbox/blob/main/docs/quest-keeper.md) and a fresh read of the local Overwatch registry during collection. | Overwatch owns writes; Quest Keeper is project-only; GitHub covers the wider registry. No two-way sync. Local status vs GitHub freshness is not the same thing. |
| INBOX | [Handoff contract](https://github.com/calderwong/hapa-tech-inbox/blob/main/docs/handoff-contract.md) and owner-configured watcher. | Research workflow configured; no real post-configuration incoming event proven by this atlas. |
| AHOLO | Nexus `docs/HAPA_AHOLO_VIEWER.md`, byte-verified at the local commit, [derived route](../diagrams/route-hapa-aholo-viewer-splat-display.flowcraft.json), local viewer README and [canonical board](https://github.com/calderwong/hapa-tech-inbox/blob/main/boards/hapa-app-hapa-aholo-viewer.md). | Local source says preview supports .splat and ASCII .ply. Other recognized formats and individual host embeddings are not promoted to verified. Ten old workstreams are archives. |
| FLOWCRAFT | [Flowcraft collaboration report](https://github.com/calderwong/hapa-flowcraft/blob/main/docs/reviews/2026-11-28-implementation-report-03.md) and tracked editor revision in [chart manifest](../data/chart-manifest.json). | Bounded local release evidence; not two-home acceptance. Renderer snapshot included only to open the map offline. |
| VERSUS | [VerseUs handoff](https://github.com/calderwong/hapa-verseUs-prototype/blob/f39fc01ec69bad98a8725a2cab48c583e759a4b7/docs/player/two-home-test-handoff.md) plus distinct owner evidence for local avatar and model-assisted previews. | Friend release vs newer local avatar preview are separate. Replay proof is not strength gain or two-home acceptance. |
| AUDIO | Hapa Music Viz protocol route and Song Registry / Audio Atlas owner context. | Capture and analysis are references, not blanket end-to-end lyric or mix quality. The audio edges are documentary or explicitly bounded. |
| ASSET | Local AssetFurnace rig and Avatar Builder workflows. | Bounded asset and rig generation does not establish acceptance or in-game import. |
| ATLAS | This delivery, plus explicitly labeled orientation notes and open Hapa prototype routes. | Publisher of the chart, not independent source truth. Planned and reference-only edges are not runtime connections. |

Each of the 19 documentary route inputs records the relative source and raw SHA-256. All 19 original hashes were reproduced from Nexus files: five matched tracked blobs at the local commit; fourteen were generated files outside that Git tree. The `source_version` field records the distinction. The continuous-defense route is shown only as authorization, defensive review, remediation and evidence custody. The registry list deliberately excludes task text, room/identity identifiers for avatar boards, live credentials, and private filesystem paths.

## Confidence categories

- **Observed:** inspected at the named boundary, not extrapolated to the whole stack.
- **Bounded:** source-backed local/CI/release evidence for a specific scope only.
- **Documented:** owner doc or generated protocol says the route is intended or implemented, but no live end-to-end check for this atlas.
- **Offline:** interoperable artifacts without an established live connection.
- **Configured:** setup exists, but an authentic delivery/receipt has not yet been verified here.
- **Planned:** candidate or deliberately missing route; not production.


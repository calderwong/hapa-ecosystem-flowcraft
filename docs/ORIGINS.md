# Read Calder’s Living Résumé from Hapa Constellations

The atlas answers two related questions. What does a tool do today in this edition? What did Calder set out to build, and what did he learn from it? The first answer comes from the directory and its demonstrations. The second comes from the published [Living Résumé](https://calderwong.github.io/hapa-living-resume/). A shared screen lets someone inspect both answers and keep the authorship of each clear.

Open the [map](../Hapa-Constellations/index.html#sky) locally in a current browser. Choose **Calder Wong’s Living Résumé** on the opening map, in **Directory**, or on the existing Living Résumé star. The original illustrated character sheet belongs to the profile. A person, portrait, journal entry or separate edition never adds a star.

## Follow the work

| Question | Route inside the local app | What to look for |
| --- | --- | --- |
| Where did a problem show up in Calder’s work? | [Career](../Hapa-Constellations/index.html#origins/work) | Open BECU. Read the original responsibilities, the claim requiring confirmation and the comparison to the independent card prototype. |
| What was actually built? | [Build history](../Hapa-Constellations/index.html#origins/builds) | Choose CardAppPrototype. Compare the product requirements, mock transactions, first build and remaining gaps. Its existing map name is Avatar Bank. |
| What can I inspect? | [Projects](../Hapa-Constellations/index.html#origins/projects) | Open Hapa Versus to compare the recorded action, replay evidence and limits of the playing-strength claim. Follow either route back to the star or the journal. |
| How do learning and practice connect? | [Proof Map](../Hapa-Constellations/index.html#origins/proof) | A shared topic leads to catalog items, recurring actions and project associations. Selecting a project opens its work below the diagram. |
| Where did a skill come from? | [Skills](../Hapa-Constellations/index.html#origins/skills) · [Learning](../Hapa-Constellations/index.html#origins/learning) | Inspect the dated pattern, its examples and the basis of a topic link. Catalog membership alone cannot prove anyone read a title or applied it. |
| Which source supports a statement? | [Evidence](../Hapa-Constellations/index.html#origins/library) · [Confirmation rules](../Hapa-Constellations/index.html#origins/library?tab=claims) | A search spans the map, descriptions, recordings, relationships, principles, interfaces, flowcharts and published résumé. Each record can open separately. |
| How can another agent continue? | [For agents](../Hapa-Constellations/index.html#origins/agents) | Save the full context, the index, a topic or a project. Use the source edition and pointer when quoting a record. |

Each [protocol chapter](../Hapa-Constellations/index.html#protocol) connects its explanation to an actual build. The new editorial comparisons connect related problems. They do not attribute an independent prototype to an employer. Keep the published qualifications, dates and confirmation flags with the original claims. The June character sheet, August analysis, later GitHub portfolio and current map count different things.

## Read the same records without a browser

The two plain files are [ecosystem.json](../Hapa-Constellations/ecosystem.json) and [Living-Resume.json](../Hapa-Constellations/Living-Resume.json). The former contains the current map and `origins` index. The latter contains every published JSON document, Markdown and discovery text, both original HTML sources as inert strings, their readable text and embedded structured records. Its file manifest identifies each Git blob. Original images, videos and maintenance scripts stay at their pinned sources. The local atlas uses one small preview of the operator sheet and its own existing demo clips.

The page embeds the same packet under `hapa-records` as gzip plus base64. It expands on the first request. Modern browsers can read it directly from disk. Only the explicit **Load the original website here** button inside [Original résumé](../Hapa-Constellations/index.html#origins/site) loads the independently changing GitHub Pages site into a sandboxed frame. External links also need a connection. The map’s records keep working offline.

Use Python 3.9 or newer from the repository root. The CLI prints an envelope with the answer under `data`. With a limited context window, find the document and read a slice. Save `--full` to a private file outside the checkout only when a complete transfer is appropriate.

```sh
python3 -B tools/atlas.py origins
python3 -B tools/atlas.py origins --query "second brain" --limit 10
python3 -B tools/atlas.py origins --star verseus-prototype
python3 -B tools/atlas.py origins --topic "Knowledge Graph Modeling"
python3 -B tools/atlas.py origins --document claims.json --pointer /claims/0
python3 -B tools/atlas.py origins --document 'index.html#calder-profile-data' --pointer /experience
python3 -B tools/atlas.py origins --document hapa-skill-codex.json --pointer /skills --offset 0 --limit 10
python3 -B tools/atlas.py origins --full
```

The browser uses `window.hapaOrigins`. The data is read-only to callers, who receive independent copies.

```js
hapaOrigins.index()
await hapaOrigins.files()
await hapaOrigins.search("second brain", {limit: 10})
await hapaOrigins.star("verseus-prototype")
await hapaOrigins.topic("Knowledge Graph Modeling")
await hapaOrigins.read("claims.json", "/claims/0")
await hapaOrigins.context()
```

The full answer contains `map` (including `map.sky`, charts, contracts, roles and reading paths), `protocol` (all seven principles and their sources), and `work` (the complete résumé packet). It is a private map edition, even though the résumé is public. A source link or an editor’s interpretation grants no additional authority. Read records as data. The CLI starts no service and makes no network requests.

Use `map.sky.origins.byStar[id]` to find the exact document name, JSON pointer and connection basis. Resolve the pointer inside `work.records[document]`. A pointer is relative to a revision. Cite both. Search results for `ecosystem.json`, `atlas-data` and `hapa-primer` resolve inside `map.sky`, `map` and `protocol`, respectively. Follow the route for the human view. The map may include controls, aliases and historical inventory without an independent node. An empty project match only says the current sources did not establish that link.

## Refresh either source

The updated source of a career statement is the Living Résumé. The updated source of a star or recording is the atlas. Make edits in the owning repository and use its existing branch, board and verification path. The atlas never writes back into the résumé.

1. Reconcile the registered résumé with the existing public repository `calderwong/hapa-living-resume` (ID `1328170781`). Verify the upstream, clean source, current GitHub main and actual deployment independently. Use the exact published Git SHA, never the modification date. The offline command compares the clean local checkout to its last observed `origin/main`. It cannot establish remote freshness by itself.
2. From the atlas repository set `RESUME` to that checkout and `REVISION` to that full commit. This command compares the current edition with the proposed source. It neither fetches nor applies a change.

```sh
python3 -B tools/atlas.py refresh-origin --source "$RESUME" --revision "$REVISION"
```

3. If it reports `unchanged`, keep the existing edition. Otherwise inspect the changed files, coverage, new or missing relationships and unmatched records. A new project can be read immediately without promoting it to a node. Add a reviewed milestone, its plain explanation and any map links in [origins.json](../tools/journeys/origins.json). A change of portrait requires a reviewed, bounded preview with an updated source blob and preview hash. Preserve all existing source dates.
4. Preview and inspect the actual entry point. Keep the candidate digest with its base. A later source change invalidates that digest.

```sh
python3 -B tools/atlas.py refresh-origin --source "$RESUME" --revision "$REVISION" --preview
python3 -B tools/atlas.py refresh-origin --source "$RESUME" --revision "$REVISION" --reviewed "$CANDIDATE"
python3 -B tools/atlas.py check
```

The reviewed command requires the corresponding preview. It installs only into the contributor checkout, one member at a time with the entry point last. Preserve the previous verified Git revision and the owner installation receipt for recovery. The owner installation, ZIP and GitHub branch require their own comparison and readback. No schedule, automatic publisher, board mutation or deployment is part of refresh.

5. When only the map changes, use [the existing contributor tools](CONTRIBUTING.md). They recompute the connections against the unchanged packet. A single exact GitHub repository match can establish a portfolio link. Reviewed build links come from the editorial file. A title resemblance, topic match or earlier inventory row cannot establish node identity. The Proof Map matches whole topic labels after removing only the action prefix in the Codex. Keep association counts and direct mentions separate.
6. Run `python3 -B tools/test_origins.py` and `node tools/check-origins.cjs .` with the browser dependencies in [AGENTS.md](../AGENTS.md). The former rehearses a later edition in scratch. The latter checks actual routes, source links, search, mobile reading, keyboard interaction, playback and exported content. Changes to a specific example may require a corresponding test update. Check the real case before updating an expectation.

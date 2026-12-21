# Read Calder’s Living Résumé from Hapa Constellations

Start with [Calder and Hapa](../Hapa-Constellations/index.html#origins). The first screen shows how much Calder exchanged with AI, what he studied and what the work produced. It uses the reviewed [Living Résumé](https://calderwong.github.io/hapa-living-resume/) layout with the current Constellations figures. Its character sheet, professional background, source links, art and learning catalog remain available below the founding record.

Open the [map](../Hapa-Constellations/index.html#sky) locally in a current browser. Choose **Calder Wong’s Living Résumé** on the opening map, in **Directory**, or on the existing Living Résumé star. The original illustrated character sheet belongs to the profile. A person, portrait, journal entry or separate edition never adds a star.

## Which directory do I need?

[Explore tools](../Hapa-Constellations/index.html#index) lists the 138 apps and services on the map. A recording or on-page explanation works even if a source repository requires access. The 16 roles and 303 inventory records have their own lists. [Project history](../Hapa-Constellations/index.html#origins/projects) lists 212 projects, including earlier versions and eight projects outside Hapa. Switch lists to repeat the same search. Each list has its own filters and scope.

Use `await hapaOrigins.directory('tools')` or `await hapaOrigins.directory('projects')` in the browser. The command line returns the same records in `data`.

```sh
python3 -B tools/atlas.py origins --directory tools
python3 -B tools/atlas.py origins --directory projects
node tools/check-directory.cjs .
```

The tool ID selects a map star. The project key selects an entry in the portfolio. Use the cited project mapping to cross between them. The dated map has 44 public and 83 private repository links and 11 entries without a link. In project history, 62 entries have public source, 109 have private source and 41 are local. This includes the map’s own published repository, which became public after the portfolio snapshot. An access label describes the source at its last check. It says nothing about today’s credentials or clearance for a future release.

## Which counts apply today?

When map, activity or daily metrics change, run `python3 -B tools/public_state.py --write` from the repository root and include the changed source and generated agent page in the **same commit**. Release checks (`python3 -B tools/atlas.py check`) reject a mismatched snapshot. The public page is a deterministic projection, not a new data source. Never publish a missing input or substitute baseline figures; retain the last good bundle and its dates until the source is restored.

Start with [Public evidence and data](../Hapa-Constellations/agent-data.html) from a text-only client. Run `python3 -B tools/atlas.py public-state` in a matching checkout for the same definitions, cutoffs and source hashes. Constellations is the primary maintained résumé. The standalone résumé preserves the December 13, 2026 provenance edition and fetches its current-counts panel directly from the same public evidence page. It does not publish a second current dataset. The preserved profile is not the current Constellations activity edition.

The [human activity layer](../Hapa-Constellations/Skill-Activity.json) supplies the current conversation counts for this branch. Look up `snapshot` for the source cutoff and `through` for the last dated input. The [skill guide](SKILL_TREE.md) explains how to trace the same selection from the map into the owner's reader. An agent can use `python3 -B tools/atlas.py origins`. The current figures are in `data.contribution`. The preserved profile has a separate `data.archivedContribution`.

A human input can exist without a recorded answer. A response can contain several messages. Each text input contributes once, regardless of how many replies or prior analyses it has. The reply word total includes only the visible responses linked to those text inputs. A later automated run in the same session can add words without answering a new human question. Source boundaries keep that work separate. The original portfolio, decisions, books, videos and Cards retain their own cutoffs.

## Bring a question to the map

**Which skills appear together in actual work?** Open the [skill tree](../Hapa-Constellations/index.html#origins/tree). A skill is a recorded pair of an action and a subject. Equip one to three and compare their shared projects in **Loadout**. The [character sheet guide](SKILL_TREE.md) explains the matching rules, partial matches, dates, downloadable cards and the equivalent agent commands.

The [design guide](ILLUMINATED.md) explains how to follow the seven Chakra emblems from a tool to its activity. In **Living résumé**, choose **Skill tree** → **Work**, then choose a group and a tool. Each bar counts the requests mentioning the tool in a given month. Undated requests and matches found only in replies have different meanings. A single request can name several tools, so adding the bars across all projects overcounts turns. **Project history** opens the sources for one tool.

In [For your agent](../Hapa-Constellations/index.html#origins/agents), choose a goal or select one to seven tools and roles. Choose **Give a character a memory** to see who keeps the original event. Second Brain owns the record. The five selections have two documented exchanges and seven proposed ones in this edition. **Inspect 9 exchanges and sources** gives the supporting references. **Map this selection** shows direction and source wording. A reference outside the map remains a reading link.

**Save reading brief** creates a printable HTML document that opens offline with scripts disabled. **Save agent brief** gives an agent the same selection in JSON, including the original exchange records. Both controls report the size of the saved file. Copy the link to reopen this selection in the map. Share your own context directly with your agent. For this example, decide which event matters, who witnessed it and who may approve a memory.

```sh
python3 -B tools/atlas.py origins --trail avatar-builder role-npc harness second-brain-node dreamer
python3 -B tools/atlas.py origins --card-examples
node tools/check-brief.cjs .
```

Use the CLI result's `data` or pass the same ordered IDs to `hapaOrigins.trail(ids)` for JSON and `hapaOrigins.readingPage(ids)` for HTML. Read `handoff` for the record owner when known, a question for the visitor, the next check and the evidence counts. A custom choice can have no identified owner. A zero here counts only direct exchanges recorded inside the selection. Current activity on each member cites its own edition and project pointer in `Skill-Activity.json`. The résumé pin dates the preserved evidence.

The `hapa.constellations.trail/1` brief includes the edition, ordered members, relevant reading references, all exchanges inside the selection, their source pointers and a short introduction to the protocols. Each note belongs to the corresponding exchange by position. `meaning` can be null after a change. Follow the original wording, status and locator in `connections`. A status belongs to that specific exchange. It cannot certify another connection or a running installation.

The [complete record](../Hapa-Constellations/Living-Resume.json) is available for deeper research. The app does not ask for a visitor's projects or message history. The visitor can ask their own agent to compare the brief with that context.

## Follow the work

| Question | Route inside the local app | What to look for |
| --- | --- | --- |
| How much did Calder exchange with AI? | [Turns](../Hapa-Constellations/index.html#origins) | Pick turns, supplied words or returned words. The month chart changes with the measure. Open a year or a source to see the totals and how many messages had no reliable date. |
| What did the work become? | [All nodes](../Hapa-Constellations/index.html#origins/nodes) | Open [Second Brain](../Hapa-Constellations/index.html#origins/project/second-brain-node). Compare dated requests, recurring skills, the source revision and the tool’s behavior. The node record also links back into the full portfolio. |
| What changed beyond the original stories? | [Project history](../Hapa-Constellations/index.html#origins/resume/builds) | Filter by source availability, purpose or evidence. Open [the one-page index](../Hapa-Constellations/index.html#origins/resume/directory) to scan every project in the same order. |
| Where did a problem show up in Calder’s work? | [Career](../Hapa-Constellations/index.html#origins/work) | Open BECU. Read the original responsibilities, Calder’s account of Financial Data Exchange participation and the comparison to the independent card prototype. |
| What was actually built? | [Design stories](../Hapa-Constellations/index.html#origins/builds) | Choose CardAppPrototype. Compare the product requirements, mock transactions, first build and remaining gaps. Its existing map name is Avatar Bank. |
| What can I inspect? | [Projects](../Hapa-Constellations/index.html#origins/projects) | Open Hapa Versus to compare the recorded action, replay evidence and limits of the playing-strength claim. Follow either route back to the star or the journal. |
| How do learning and practice connect? | [Proof Map](../Hapa-Constellations/index.html#origins/proof) | A shared topic leads to catalog items, recurring actions and project associations. Selecting a project opens its work below the diagram. |
| Where did a skill come from? | [Skills](../Hapa-Constellations/index.html#origins/skills) · [Learning](../Hapa-Constellations/index.html#origins/learning) | Inspect the dated pattern, its examples and the basis of a topic link. Catalog membership alone cannot prove anyone read a title or applied it. |
| Which source supports a statement? | [Evidence](../Hapa-Constellations/index.html#origins/library) · [Statements and sources](../Hapa-Constellations/index.html#origins/library?tab=claims) | A search spans the map, descriptions, recordings, relationships, principles, interfaces, flowcharts and published résumé. Each record can open separately. |
| How can another agent continue? | [For agents](../Hapa-Constellations/index.html#origins/agents) | Save the full context, the index, a topic or a project. Use the source edition and pointer when quoting a record. |

Each [protocol chapter](../Hapa-Constellations/index.html#protocol) connects its explanation to an actual build. A comparison to a problem Calder saw at work does not attribute an independent prototype to an employer. Cite the author, date and linked source alongside a claim.

## Refresh the human activity counts

1. Use Second Brain's [human turn procedure](https://github.com/calderwong/hapa-second-brain-node/blob/ff467986496470485b56c9db5ed2ad98222e8851/docs/HUMAN_TURN_SKILLS.md) to reconcile the eight inputs, earlier interpretations and any owner corrections. Keep original message IDs, actor evidence and source digests private. A copy of a conversation does not count as another human experience.
2. Check `coverage`, then `build` and `verify-links`. Confirm that all inputs are accounted for, including messages with no reply, attachments and inputs without reliable timestamps. Test a real selection through the private reader. The reply count can change when a previously missing answer is found.
3. Use `export` to prepare the text-free aggregate. Only this aggregate goes to `Hapa-Constellations/Skill-Activity.json`. The reader, its postings, configuration and retrieved messages stay outside the repository. Keep the earlier `Living-Resume.json` intact unless making a separate profile refresh.
4. Run `python3 -B tools/engrave.py --write`, `python3 -B tools/atlas.py check`, `python3 -B tools/test_skill_activity.py` and `node --test tools/test-skill-activity.cjs tools/test-skill-tree.cjs`. Run the [reader checks](SKILL_TREE.md#maintaining-the-sheet) for the current edition. Match a filter's edition and count back to the owner. Refresh the worked example in the skill guide after any change to its numbers. The project and subject vocabulary must agree before embedding.

### Review an owner edition offline

For a local evidence refresh, leave the published files in place. Keep the skill owner, validated daily aggregate and output in owner-only directories outside Git. The preview command uses the current project catalog, exact skill edition, project-role counts and daily source dates. It checks both the archived résumé and the sky against their original bytes. On an APFS volume, unchanged display assets share storage with the reviewed checkout while remaining independent files.

```sh
python3 -B tools/owner_activity_preview.py --owner "$OWNER" --metrics "$DAILY" --out "$PREVIEW"
python3 -B tools/atlas.py --read-edition "$PREVIEW" check
python3 -B tools/atlas.py --read-edition "$PREVIEW" public-state
python3 -B tools/atlas.py --read-edition "$PREVIEW" origins
```

Open `Hapa-Constellations/index.html#origins` inside that edition. The preview has no publish step. Inspect skill filters with the matching private owner reader. A different edition cannot resolve them safely. Keep the most recent public edition available until its own release review.

## The December 13, 2026 baseline

Calder identifies this as the period in which he was Hapa’s only human contributor. Keep this edition available for comparison when more people contribute. The [counting guide](https://github.com/calderwong/hapa-living-resume/blob/b711f665ad212d7a717c8488324484846e5b8bca/docs/COUNTS.md) describes the source cutoffs.

- **9,609 personal turns in 935 conversations** span eight sources. They contain **1,661,117 words supplied** and **9,287,350 returned**. A pasted document counts as input. A reply can include code and progress. Reading time and comprehension cannot be measured this way. 8,142 exchanges have reliable dates from April 2023 to December 2026. Another 1,467 count only toward the undated total. The separate 1,172 inputs without a visible paired answer carry 128,136 words.
- **424 skill patterns** occur in personal exchanges. The broader archive has 450, including automated and agent activity. **15,692 Turn Cards** index that broader archive. **11,220 Hapa Cards** are present in the curated wiki. They answer different questions. Keep these measures separate.
- **138 distinct capabilities** are visible in this map. 82 appear by name in Calder’s requests, another 55 only in replies, and one has project evidence alone. This is an association by reviewed names. A first mention is different from a first build. The 16 role annotations and 303 review records stay separate.
- **212 projects** include 204 Hapa projects and 8 other projects. Of the 212, 61 have public source, 110 have repositories awaiting publication and 41 are local work. All 138 nodes are included. The 22 design stories link to 25 projects.
- **180 owner repositories** reconcile to 171 project entries, 8 upstream references and one reserved name. Only 58 projects were in the dated public Hapa registry. This smaller source remains useful for release evidence.
- **105 projects** appear in Calder’s requests, 97 more appear only in responses and 10 are documented through project records alone. A single request can mention several projects. A mention cannot establish who implemented a change.
- **54,367,896 transcript words** belong to 9,798 watched titles. Only recorded activity enters this metric. The broader 25,809-entry August catalog remains available separately and includes saved material. Transcript words, duration-based estimates and the text returned by AI overlap or measure different kinds of exposure. Never add them into one consumption figure.

## Find a project before its code is public

[Projects](../Hapa-Constellations/index.html#origins/projects) and the [Living Résumé](https://calderwong.github.io/hapa-living-resume/#directory) share one directory. A project can be a design, a build, an earlier edition or a workflow in another application. Its source availability can change without changing what it does.

Try the links for [Papa’s Island](../Hapa-Constellations/index.html#origins/resume/record-papas-island). The local world project has separate records for its playable [Godot edition](../Hapa-Constellations/index.html#origins/project/papas-island-godot) and [progress viewer](../Hapa-Constellations/index.html#origins/project/papas-island-progress-viewer). The map also has [Hapa Cards](../Hapa-Constellations/index.html#origins/project/role-cards) as a shared concept. Only independent tools and services receive stars.

Match `github-portfolio.json → projects[]` to `hapa-app-turn-skill-layer.json → entries[]` by `projectKey`. Resolve a directory entry with `#origins/resume/record-<projectKey>`. This also works for [Game Convergence](../Hapa-Constellations/index.html#origins/resume/record-game-convergence) and the seven other local projects outside map inventory. Numeric repository IDs are absent for local projects. Comparing two missing IDs or relying on a name can attach one project's history to another.

In this edition `origins.byStar` links 138 stars, 8 role annotations and 58 inventory entries to project records. `origins.directoryOnly` lists the other eight keys. `supportingSources` holds the upstream references and reserved name. Neither a new project nor a change in repository access adds a star. Check the [contributor guide](CONTRIBUTING.md) for a separate map change.

## Read the same records without a browser

The two plain files are [ecosystem.json](../Hapa-Constellations/ecosystem.json) and [Living-Resume.json](../Hapa-Constellations/Living-Resume.json). The former contains the current map and `origins` index. The latter contains every published JSON document, Markdown and discovery text, both original HTML sources as inert strings, their readable text and embedded structured records. Its file manifest identifies each Git blob. The app has local display copies of the character art, three portraits, a skill card image and four videos. Full media and utility files remain at the source.

The current sheet reads the public figures in `agent-data.html` on the web. The [build](../tools/sheet_projection.py) checks the approved HTML digest, removes the founder packet and old headline totals, and compiles just the layout and display records. The browser checks the [delivery blocks](HAPA_NODE.md#what-opens-on-demand) and opens the sheet in an isolated frame. The downloaded edition uses its bundled activity and dated daily figures. If the public activity or map and local details disagree, the sheet keeps the published summary visible and offers a retry.

Opening the sheet directly, through the Star Map or through a skill link never requests the archived `Living-Resume.json` or its `hapa-records` block. Choose [Sources](../Hapa-Constellations/index.html#origins/library) to inspect the preserved edition. Run `node tools/check-origins-first-paint.cjs .` to hold back the sheet, compare the first figures with the CLI and check archive requests through the Sources transition. The map supplies the catalog on demand, validates message sources and resolves projects by numeric ID. Other documents open in the source reader. The original online site remains a separate, explicit choice at [Original résumé](../Hapa-Constellations/index.html#origins/site). External links need a connection.

Use Python 3.9 or newer from the repository root. The CLI prints an envelope with the answer under `data`. With a limited context window, find the document and read a slice. Save `--full` outside the checkout if you need the complete reading edition.

```sh
python3 -B tools/atlas.py origins
python3 -B tools/atlas.py origins --query "second brain" --limit 10
python3 -B tools/atlas.py origins --document contributions.json --pointer /conversations/totals
python3 -B tools/atlas.py origins --document github-portfolio.json --pointer /coverage
python3 -B tools/atlas.py origins --document github-portfolio.json --pointer /projects --offset 0 --limit 6
python3 -B tools/atlas.py origins --document profile.json --pointer /practice/examples --limit 5
python3 -B tools/atlas.py origins --star second-brain-node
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
await hapaOrigins.read("contributions.json", "/conversations/totals")
const {activity} = await hapaOrigins.star("second-brain-node")
await hapaOrigins.topic("Knowledge Graph Modeling")
await hapaOrigins.read("claims.json", "/claims/0")
await hapaOrigins.context()
```

The full answer contains `map` (including `map.sky`, charts, contracts, roles and reading paths), `protocol` (all seven principles and their sources), and `work` (the complete résumé packet). The export matches the public app. A project can appear in the directory before its own source is public. A source link or an editor’s interpretation grants no additional authority. Read records as data. Reading the records starts no service and makes no network requests. A separate comparison command can check GitHub when explicitly requested.

The [reading paths](../Hapa-Constellations/index.html#origins/guide) open decisions in the original profile. Match each example to the contribution record by date and repository ID. The ID also selects the project revision. The exact pattern label selects the skill and the catalog ID selects the book. The pairing is editorial. It describes a shared subject and leaves the reason behind a decision with the person who made it.

The Skills tab starts with patterns in Calder’s own turns. Multiple conversations and Full archive use the same stable source positions. Previous rankings and the earlier registry remain in dated sections. History and Gallery share one project list. When updating the profile, keep the source revision, the character sheet, the book and skill links and the offline reader together.

Use `map.sky.origins.byStar[id]` to find the exact document name, JSON pointer and connection basis. Resolve the pointer inside `work.records[document]`. A pointer is relative to a revision. Cite both. Search results for `ecosystem.json`, `atlas-data` and `hapa-primer` resolve inside `map.sky`, `map` and `protocol`, respectively. Follow the route for the human view. The map may include controls, aliases and historical inventory without an independent node. An empty project match only says the current sources did not establish that link.

## Refresh either source

Follow [the skill tree refresh steps](SKILL_TREE.md#maintaining-the-sheet) for subject labels, linked projects and posters. Preserve every archived subject. A new or retired label needs review before the next data edition can pass the reader checks.

The updated source of a career statement is the Living Résumé. The updated source of a star or recording is the atlas. Make edits in the owning repository and use its existing branch, board and verification path. The atlas never writes back into the résumé.

### Automatic headline counts

The Constellations Living Résumé and its Learning tab read [Resume-Metrics.json](../Hapa-Constellations/Resume-Metrics.json) on this site. The file has only allowlisted integers and source dates. It is produced by tools/resume_metrics.py using the registered Second Brain reader in one read-only SQLite transaction, and tools/publish_resume_metrics.py updates exactly that GitHub file with a blob-SHA precondition and read-back. The wiki file total uses the registered wiki Card directory; indexed Cards are a separate Second Brain count.

YouTube uses unique video IDs from actual watch events, not saved lists. Transcribed is the intersection with nonblank transcript text held in Second Brain, one version per video (greatest word count). Transcript words describe the stored text, not words consumed. Sync date and watch-history import date are separate. A failed sync leaves the last verified file; the browser labels old figures and uses the pinned edition offline.

Published evidence and charts remain revision-bound. Project totals come from the reviewed project directory, and atlas entries from the map edition; neither is relabeled as a Second Brain live registry total. Skill headline figures count distinct skill IDs linked to accepted personal turns, rather than cached cluster totals.

### When the counts or contributors change

1. Start from the registered Second Brain and use its [ingestion, mining and counting procedure](https://github.com/calderwong/hapa-second-brain-node/blob/31262e1675ea4e93cfa9e764bfc27f98c24f225d/docs/CONTRIBUTION_REFRESH.md). Keep the reviewed contributor boundary and each source’s last available date. Preserve previously indexed history when an export is missing. Do not infer a new contributor from a new tool or Git author.
2. Set `BATCH` to a new owner-only directory (mode `0700`) outside Git. Keep the linked turns, name list, local paths, account inventory, board records, receipts and registrations in private storage. The map editor reads them locally. It never needs a transcript in Git.
3. Set `BRAIN` to the reviewed Second Brain source checkout at commit `MINER`. Use the database authorized for this person and the same identity crosswalk used by the atlas. The reader uses the owner’s Python modules. Verify the checkout **before** loading it. Set `DAY` to the local date and `RESUME` to the approved profile checkout.
4. Finish the owner ingestion and derivation first. Save the final six-stage receipt as `derived.receipt.json`. From the map repo run the following for new measurements. Use the owner’s name list with unambiguous phrases for each stable key and the approved topic list. The two output files must describe the same measurement.

```sh
python3 -B "$BRAIN/contribution_metrics.py" --db "$DB" --detail \
  --names "$BATCH/matchers.private.json" --topics "$BATCH/topics.json" \
  --join-refs "$BATCH/linked.private.json" --output "$BATCH/refreshed.private.json"
```

5. Refresh the other inputs for this edition. `IDENTITY` points to the reviewed crosswalk with `rows[].star` and `rows[].declared`. It distinguishes registrations from their roles and references. The projection reads these other files inside `BATCH`.

| Input | Required evidence |
| --- | --- |
| `registered-public.json` | The public directory used by the map, including the audit date, publication total, and the repository, URL and family of each entry. |
| `github.private.json` | Dated owner repository metadata with numeric database IDs, names, visibility, creation time and observed default branch heads. Collect every page. |
| `releases.private.json` | Release metadata by numeric ID. Each record carries the exact `head` observed and its `releases` array. No artifact downloads. |
| `anchors.private.json` | An ordered array of reviewed directions with the node `id`, `date`, `title`, `detail` and private `evidence`. Review the wording against the original. Only the dated description and public repository ID can travel. |

6. Review the [project list](../tools/project-scope.json) against every page of the repository inventory, registered identities, design records and local builds. Retain earlier IDs. Each entry needs an explicit scope, ID, description or registered source, and a reviewed classification. Use a numeric `repoId` for a repository, a local key for work elsewhere and `mapId` only for its actual matching record. An independent local project can have both `mapId` and `repoId` unset. Include its evidence in `basis`. A `related` link names an existing mapped project, never an inferred duplicate. Check additions, changed source status, reuse of a name and any reassignment before rebuilding. New local work that later acquires a repository needs a reviewed key migration preserving its earlier links.

7. Supply the approved phrases for each new project in the primary matcher list or the project list’s `terms`. The projection checks for collisions and derives supplemental counts with the same pinned Second Brain transaction. A replay binds supplemental names to the source pin, date and exact matcher digest. The primary node population stays separate from the wider project population.

8. Run the [projection](../tools/contribution_projection.py) locally. Its owner read uses one read-only transaction. It checks the turn and registration fingerprint, personal totals and matching evidence before counting distinct requests across all mapped names. Each input contributes once even if it names several tools. The single word Hapa is counted separately. Repeated builds preserve existing project positions by numeric ID. Skill counts always come from examples. Previous order breaks exact frequency ties only.

```sh
PYTHONPATH="$BRAIN" python3 -B tools/contribution_projection.py \
  --batch "$BATCH" --map Hapa-Constellations --resume "$RESUME" \
  --date "$DAY" --miner "$MINER" --owner-db "$DB" --identity "$IDENTITY"
```

For verification append `--check` to compare the six profile files and the map links byte for byte without writing any output. For an earlier snapshot that already has reviewed `baseline.private.json` and `directory-measures.private.json` files, omit both `--owner-db` and `--identity` to replay the frozen inputs without opening Second Brain. The owner read writes both aggregate inputs in the private run folder. If supplemental measurements are stored elsewhere, pass `--directory-measures` on the frozen replay only. A changed pin, missing measurement or changed set of supplemental names requires a new measurement. Run `python3 -B tools/test_contribution_projection.py` for identity, counting and replay tests on invented inputs.

Review the six proposed public data files in `$BATCH/projection`. Review `contribution-links.json` for the map separately. Its node IDs, counts and SHA-256 bind the public record to the map. Never sync the directory wholesale. Follow the résumé's `docs/COUNTS.md` to assemble and check the page in its own repository. After the authorized source update, place the reviewed map index at `tools/journeys/contribution-links.json`. The reader rejects a changed measurement time, count, digest or repository binding. A new star without a measured record stays identifiable as added later until it is included in the next measurement.

### When the source revision changes

1. Choose the check that answers your question. From the atlas repository, set `RESUME` to the registered Living Résumé checkout. The first command only needs the map repository and internet access. The second stays offline. The third compares the public source, local checkout and deployed text.

```sh
python3 -B tools/atlas.py compare-origin --github
python3 -B tools/atlas.py compare-origin --source "$RESUME"
python3 -B tools/atlas.py compare-origin --source "$RESUME" --pages
```

Read `data.mapResume`, `data.checkout` and `data.githubMain` separately. The command envelope reports whether the check ran. `data.sourceAgreement` requires a clean checkout, matching local HEAD, main, cached origin/main, the observed public main commit and the map’s résumé revision. `data.pages.verified` separately compares the published files to the current clean GitHub tree. A null value means unchecked or unavailable. Look at `next` and any `stoppedAt` path. A correct Git commit can still be waiting for a deployment.

Only `--github` and `--pages` request data online. They read the fixed public repository `calderwong/hapa-living-resume` (ID `1328170781`) and its main reference. `--pages` additionally checks the published text and data one file at a time, after confirming the local source matches GitHub. The check skips media and scripts, sends no local content or credentials, follows no redirects, and never fetches Git objects or edits a checkout. It uses one connection at a time, no retries and a 75-second request budget.

If the versions differ, preserve local changes, refresh the tracked refs on the authorized owner lane, and compare the two histories. When both have unique work, reconcile them on a named branch in the existing repository. Verify the published source again before importing. Keep the last confirmed edition if access fails. Never replace a source based on its modification date.

2. Set `REVISION` to the full verified public SHA. Inspect changes to the source HTML, embedded scripts and media before changing the `presentation` pins in [origins.json](../tools/journeys/origins.json). Use the SHA-256 of the exact new `index.html` bytes for `html`. When the preview sources change, run `python3 -B tools/pack_resume_previews.py "$RESUME" "$REVISION"` with FFmpeg installed, inspect the bounded display copies, and record the reviewed pack SHA-256 as `previews`. Existing preview bytes are reused for an unchanged recipe and Git blob. The operator portrait has its own source blob and preview digest. Confirm the approved data and crosswalk still agree. The next command compares the current edition with the proposed source offline.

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

5. When only the map changes, use [the existing contributor tools](CONTRIBUTING.md). They recompute the connections against the unchanged packet. Use the numeric GitHub ID for projects with repositories. Connect local projects through their reviewed keys. Older source citations without IDs need one exact owner and repository URL. A reused name with a different ID must be reviewed. Reviewed build links come from the editorial file. A title resemblance, topic match or earlier inventory row cannot establish node identity. The Proof Map matches whole topic labels after removing only the action prefix in the Codex. Keep association counts and direct mentions separate.
6. Run `python3 -B tools/test_origins.py` and `node tools/check-origins.cjs .` with the browser dependencies in [AGENTS.md](../AGENTS.md). The former rehearses a later edition in scratch. The latter checks actual routes, source links, search, mobile reading, keyboard interaction, playback and exported content. Changes to a specific example may require a corresponding test update. Check the real case before updating an expectation.

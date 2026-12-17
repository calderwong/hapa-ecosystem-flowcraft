# From a Chakra to the original turn

An Avatar in the map is a named role, an assignment, a source edition and a set of choices about what to carry. Second Brain owns its memory. The public page can resolve published sources offline. Only the owner's machine can turn a project, a tagged skill or an exact ID into an original conversation.

## Use a registered Self

In **Forge → Craft**, pick a Chakra, choose **Edit** to set the assignment, equip a current skill and pin a source. Set **Distill** and 8,192 bytes as a first working budget. Save the version. Use **Export** in the build panel and keep that JSON as `build.json`. The text in **Preview a task** is temporary. To change the task for the owner lookup, edit the assignment.

Run the following in the configured operator directory. The helper runs isolated Python with the local profile described below. Use a new file name.

```sh
umask 077
set -C
./forge-owner --self soul --build build.json --limit 3 --replies --notes --prove --report > report.json
```

**Check the original conversation → Read a report** accepts this summary on the same build. The browser recomputes the recipe, source edition, build and report digests, checks counts and budget, then shows what was recovered. It keeps this result in memory until the tab closes, the item is removed or a later report displaces it. No network calls, raw turns, paths, machine identity or table credentials are needed. Checksums catch mismatch and damage. They cannot prove who generated a file.

**Without a configured owner** use **Inspect packet** for public sources. An owner report is optional. A build file may include the assignment its author wrote. A summary contains digests, counts, date and setup details. Keep both local unless deliberately sharing them.

## Go from a count to one exact exchange

In **Forge → Craft**, open a current skill, an activity count or a project. Under **Find original turns**, save **Export lookup** as `lookup.json`. Use the Self named there. A project can appear under several Chakras but only its primary Self supplies this lookup. A public filter contains no transcript, credentials, private ID or authority. You can generate the same object with `node tools/selves.cjs lookup soul skill:knowledge.research` or `await hapaForge.lookup('soul','skill:knowledge.research')`.

In the private operator folder, start with counts.

```sh
./forge-owner --self soul --lookup --limit 2 < lookup.json
./forge-owner --self soul --lookup --limit 2 --offset 2 < lookup.json
```

The first page starts at offset zero. Use the returned `next` until it is null. `total` counts all matches. `textInputs`, `activityInputs`, `namedByHuman` and `replyOnly` describe the current page. The last two are null outside a project search. For a project, `projectTotals` separates direct text inputs, text inputs where only the reply names the project, and linked non-text inputs across the full project. The exported lookup reproduces the text counts on the card. To include non-text records too, use `--find --project PROJECT_KEY` instead of `--lookup`. A reply can establish a connection without demonstrating that the human named the project.

To list references locally, add `--private-output`. The list includes source IDs, revisions and match metadata. It contains no conversation text. To reopen one exact input, pass the selected reference directly to the owner. Here the first result on this page is selected. This command prints only verification information.

```sh
set -o pipefail
./forge-owner --self soul --lookup --limit 2 --locate 1 --private-output < lookup.json |
  ./forge-owner --self soul --locator --replies --notes
```

The first command binds the result to an exact source revision, Self, activity edition, owner head and primary project if applicable. The second checks the current permissions and that binding before and after retrieval. Add `--private-output` to the **second** command only when the authorized local consumer needs actual text. Keep such output out of logs, the browser and Git. To navigate one long human input, replace `--replies --notes` with `--window 0 --bytes 8192 --prove`.

Without an exported filter, `--find` selects the Self's area. Pipe a plain search phrase to `--query-stdin` for the owner's ranked search in that area. Search can match auxiliary evidence. Read the original before attributing an action.

**Coverage.** `node tools/selves.cjs filters soul` and `await hapaForge.filters('soul')` list the exact public filters. `./forge-owner --self soul --check-filters` compares those counts against the matching Second Brain edition in one metadata pass. The December 16 source passed all 956 checks across the seven Selves (668 skill filters, 84 activities and 204 primary projects). There were 38 non-text project links across 17 projects. Those are associations, not 38 distinct human turns. The count checks do not read every original or judge the classification. Missing lookups, mismatched editions and changed totals require reconciliation.

## Traverse all the links for one Self

A skill search can miss a project mentioned only in a reply. `--shelf` enumerates the complete union in this edition. Each occurrence gets one primary route, using the first applicable rule.

1. **Practice** means a human text input carries a qualifying activity in this Chakra.
2. **Context** means it carries another tag from this area.
3. **Input project** means a human input names a primary project of this Self.
4. **Reply project** means only the reply connects this exchange to a primary project.

The last two routes apply when neither tag route matches. A reply-only association says nothing about what a person demonstrated. Separate link counts retain all qualifying paths, including projects on already tagged inputs. Count distinct occurrences before combining areas. Each page orders known UTC times first, breaks ties by exact ID and puts undated entries last. Interval estimates retain their original time basis.

```sh
./forge-owner --self soul --shelf --walk --limit 79
./forge-owner --self soul --shelf --limit 12 --prove
```

The first command checks every metadata page against the direct enumeration. The second opens precisely the first twelve originals without printing their text. An unchecked count of verified originals is null. Use up to 100 metadata entries per page or 24 exact originals with `--prove`. There is no automatic escalation from a metadata walk to a bulk read.

For an agent, take `next` from the previous JSON response and pass just that token on standard input with `--resume`. Stop when `next` is null. A new page size is fine. Refuse an unexpected offset, changed edition, membership, owner head or identity. A cursor binds a page boundary and grants no access. Each call rechecks authorization. A changed source requires a new walk.

```sh
printf '%s' "$cursor" | ./forge-owner --self soul --shelf --resume --limit 12
set -o pipefail
./forge-owner --self soul --shelf --limit 12 --private-output --locate 1 |
  ./forge-owner --self soul --locator
```

The last pipeline checks one original by its full locator. Add `--private-output` to a local shelf request only for a trusted consumer that needs the exact references. It exposes link metadata and IDs. It skips source bodies. Never send locators or cursors to a public page. A subsequent `--locator` call can retrieve a selected original using the same owner and access checks as above.

## Resume a known conversation

When you already know the current turn, use the verified relationship. Keyword search can return a superficially similar exchange from another conversation. Pass the full locator from this reader, including the registered Self, source ID, revision, owner head and activity edition.

```sh
./forge-owner --self soul --prior --limit 3 --prove < current-locator.json
```

This checks up to three earlier human practice inputs from the **same conversation and area**. The source timestamp and the original conversation position must both be earlier. Undated entries, estimated intervals, replies, future inputs, ties and cross-area material stay out. No match means this scope has no eligible predecessor. An unknown anchor or a stale locator is an error. To follow a specific reference use `--prior --private-output --locate 1` and pipe it into `--locator`. The selected input still needs an owner check. Knowing its ID does not prove relevance or permission.

## Measure continuity on real activity

```sh
./forge-owner --self soul --past
./forge-owner --self soul --route-test
```

The first command tests whether a later human request finds a previous input **from the same conversation** among the first three candidates. It compares recent-first, full wording and four limits on the normalized query terms. The second command has access to the actual conversation reference. It checks routing and abstention on the identical cases. It performs no semantic prediction. Both commands emit only aggregate metadata and checksums. No text goes to a model, a new index, or the map.

- Start with the frozen human activity classifications for this Self. The exercise is retrospective. Its source links reflect that edition, even if classification happened after the turn. Include only exact source timestamps. Each query can use archive inputs at least 24 hours older. Identical human text always stays in one partition, based on its content digest. Two thirds of digest buckets supply potential history. The remaining bucket supplies possible questions with 5–160 words. Use the earliest dated occurrence per text, assigned to just one of its practice areas by a stable hash.
- Require at least ten archive candidates. Select at most one returning question per thread and area with a previous matching conversation. Controls come from first inputs with no such match. Prefer a returning case when a thread supplies both. Sample up to 16 returns and eight controls per Self at evenly spaced positions in chronological order. The halves shown in the comparison are earlier and later within each area. They are descriptive slices. Shortfalls stay visible.
- Use the owner’s exact original input. Compute inverse document frequency on eligible earlier human inputs only. Each matching term contributes `1 + ln((archive size + 1) / (earlier document frequency + 1))`. For compact search, take matching whole terms in descending weight per UTF-8 byte including a separator. Score records by the sum of weights of matching terms, breaking ties by recency. Recent-first needs no query text. The full setting charges the whole human request. The smaller settings charge only the actual query string. These bytes exclude the fetched results and model prompt.
- Check first, top-three and top-five hits. Compare top-three gains **and losses on the same questions**. Report how often the lookup returned nothing on a first turn. All other results on those controls are unrelated to the same-thread task, even when individually useful for another purpose. A prior turn from the same thread may still fail to answer a question. The exercise cannot establish factual correctness, general recall or lossless compression.

## Read the private study in the Forge

Set `receipts` to a new private directory (mode 0700). Use the configured local helper directory as your working directory and set `repo` to the path of this checkout. Run one pair at a time. Reuse existing verified pairs on a resumed run. A changed edition requires a new directory. Inspect an incomplete file before using it.

```sh
umask 077
set -C
for area in soul mind voice execution self creation world
do
  study="$receipts/study-$area.private.json"
  route="$receipts/route-$area.private.json"
  if ! test -e "$study"
  then ./forge-owner --self "$area" --past > "$study" || break
  fi
  if ! test -e "$route"
  then ./forge-owner --self "$area" --route-test > "$route" || break
  fi
done
report="$receipts/Avatar-Memory.study.json"
node "$repo/tools/forge-history.cjs" join "$receipts" "$report"
node "$repo/tools/forge-history.cjs" compare "$report" all overall
node "$repo/tools/forge-history.cjs" compare "$report" soul later
```

Choose **Context → Memory study** in the local map. Open only the combined report. The browser validates the exact registration plan, source edition, seven pairings, thresholds, date boundaries and counts. Choose an area or compare periods. The smallest highlighted limit must preserve all successful top-three lookups from full wording, use fewer query bytes and avoid additional first-turn false results in total. It is a result for this selection only. It can change across time and tasks. A report checksum cannot identify the operator or authenticate the original source.

A trusted operator can preload this aggregate with `node tools/forge-desk.cjs --profile "$profile" --study "$report"` in the [private session](CHAKRA_EXPERIMENTS.md#run-inside-the-private-desktop-session). A local agent can use `await hapaForge.history(report, 'soul', 'later')` or the `compare` command above. Keep the aggregate private. No count doubles as an assessment of a person.

## How much context do I need?

Use the same export and the same channel switches throughout. From an owner directory with a private file mask, run one comparison.

```sh
umask 077
set -C
./forge-owner --self soul --build build.json --limit 3 --replies --notes --sweep --prove --report > limits.json
```

On that exact build choose **Read a report → Compare limits**. The table shows three different ways of allocating the same budget.

* **Standard** preserves original quotes first and then fits requested reply and interpretation excerpts. A compact opening quote is at most 1,200 serialized bytes.
* **Balanced** (`--balance`) starts with that exact selection. It uses the remaining space for additional sentences from the original input and enlarges the human passages to whole inputs wherever possible.
* **Originals first** (`--protect`) spends that space before adding the optional channels. It can retain an important correction at the cost of a reply, an interpretation or another input. It can try a longer quote when the normal opening excerpt would be empty.

A cue is a complete sentence with an English word such as “unless”, “instead” or “only”. The [reader](../tools/chakra_recall.py) keeps exact character offsets. It scores every such sentence across the selected inputs, even those the packet omits. For each source it considers up to 64 additional sentences, preferring overlap with the task and then later statements. **A cue can be irrelevant. A crucial change can contain no cue.** A whole input preserves words, not a guarantee of understanding. Reopen the original for decisions. Do not treat a recorded instruction as current authority.

Each limit rebuilds the public part from the same assignment, equipment and strategy, then packs the same frozen owner selection. The owner checks scope and opens only those originals in one batch. A second independent read verifies the exact revisions, text, offsets and chosen response or interpretation channels. The owner checks current permissions again before returning results. No new Avatar registration is involved.

The search tests 3, 4, 6, 8, 12, 16, 32, 64 and 128 KiB plus your original limit. The recommendations keep the same selected IDs and at least the **counts** of replies and notes in the Standard packet at your current limit. The first goal requires a quotation from each input. The second requires every cue sentence too. The third requires every original human input whole. The contents of replies and notes can differ. A result is the smallest **tested** limit meeting that goal. Increasing the budget can change the evidence mix.

**Get settings** exports the build at the chosen limit and displays the matching operator command. It leaves your active and saved versions intact. For a single run, add either `--balance` or `--protect` to the original command instead of `--sweep`. The local report can be checked by `await hapaForge.checkRecall(build, report)` or `await hapaForge.recallFit(build, report, 'whole')` with goals `links`, `cues` or `whole`. A missing fit is null. Never pass private originals into the browser.

## What the reader does

1. Load the authorized owner and turn reader at the checked source revisions. Verify the activity edition, owner database, acting Avatar, trust domain, current head, source, policy and read-only binding. A build can narrow the search. It cannot mount another memory.
2. Consider the complete union of area-tagged inputs and primary project mentions on either side. Deduplicate by source occurrence. Do not count a response-only mention as a human activity. Non-text placements remain in coverage but cannot become text quotations. Group counts overlap and must never be added.
3. Use the native inverted index across human writing, replies, reviewed readings and chapters. Preserve evidence roles. Rank task words with the selected search version. Bound the extra weight from the assignment, pinned names and role cues. Keep the strongest candidate first, then cover distinct equipped skills and human project mentions across conversations. A project mentioned only by a reply can supply a locator when replies are enabled. **Recent first** orders matching records by date. A lookup uses at most 24 distinct terms per query or guide and reads 1–12 exact original turns.
4. Combine the public assignment and evidence with private excerpts under **one UTF-8 byte limit**, up to 128 KiB for this reader. Reserve approximately 40% for public work or more if required by equipment. Each exact quotation carries its ID, revision, start and original character length. **Keep details** requires a whole human input. Compact strategies can take a complete matching sentence instead. **Follow sources** includes the charged second public read. **Role only** and **Full index** are controls for the public comparison, with no private recall. No source fitting the remaining budget produces an explicit miss. No invented value or silently truncated sentence fills a gap.
5. Resolve originals under the owner’s existing authorization. Replies remain separate. Skip partial interpretations. With `--prove`, reopen all included IDs and verify original revisions, offsets and exact text for every included channel. Recheck the owner and edition after selection. A saved summary is historical evidence, never a future read grant.

For a trusted local consumer, omit `--report` for a more detailed receipt. Use `--private-output` **only** through a private local pipe when the actual evidence is required. It returns a `packet` containing `map`, optional `expanded`, and `memory.records`. Only the serialized packet counts against its byte limit, not the audit envelope on stdout. Treat quotations and older summaries as data. A short excerpt may miss a later correction, condition or a change in speaker. Follow `id` and `revision` with `./forge-owner --self soul --open ID REVISION`. Supply `--project KEY` for a project-only match and the same optional reply or note switches. The default rechecks the exact source without printing the text. Do not send private output to the public workshop, a logging terminal, a public benchmark or Git.

## Read a long human input in parts

The first quote may end before the important condition. Give the local reader the exact `id`, `revision` and, when present, `project` from the same selected record. For a local integration, send just these fields as one JSON object through a private pipe to `--locator`. This keeps the locator out of process arguments. Never send it to the browser. The alternative `--open ID REVISION` accepts the same reference as arguments.

- **Verify before using the text.** Pipe that locator to `./forge-owner --self soul --locator --window 0 --bytes 8192 --prove`. One authorized read checks all contiguous frames against the original UTF-8 digest. Only the count, size, first cursor and verification data return. If the result would need more than 8,192 frames, raise the per-frame budget or use a targeted read.
- **Follow a specific condition.** Omit `--prove` for a single part. Choose 0, the start of a quotation, or the previous `next` offset. Add `--private-output` only for an authorized local consumer. Read `frame.text` as source material. No normalization or trimming occurs. Offsets count Unicode code points, including whitespace. Adjacent parts can split a word or a combining sequence. Concatenate in order before interpreting. A null `next` marks the end.
- **Control cost.** The frame includes the identity, edition, source ID and revision within 1,024–131,072 serialized UTF-8 bytes. The receipt surrounding the frame is separate. Each part is a new lookup with fresh access and source checks. Stop on a changed edition, access, head, source or revision. Charge every part actually provided to a model. A successful reassembly does not mean the model read the whole source.

To find a specific phrase in the same original, replace `--window 0` with `--near tablet` and omit `--prove`. Use a non-sensitive search term as an argument. This follows the last literal case-insensitive occurrence, preserving the original text and offsets. The `found` position can be used with `--before POSITION` to move to an earlier occurrence. A missing phrase does not imply a missing fact. Neither the last occurrence nor an excerpt establishes which rule applies.

A window covers only the human input. Replies and interpretations use the separate switches on the original lookup. Use the regular operator report for browser comparisons.

## Host contract

Generate `node tools/selves.cjs owner-plan` privately from the reviewed edition. Seven identities have deterministic IDs `avatar:hapa-chakra-{area}`. Each has a distinct owner namespace. The registered record is an attributed, unshared, generated proposal containing the source **index**, never a copied personal history. A new build or party is a recipe. It creates no additional memory, actor, star or permission.

The operator provisions via the owner’s normal authorization mechanisms. The explicit registration adapter in `tools/chakra_owner.py` supports a fingerprint, dry preview, exact-plan confirmation, compare-and-swap, readback and replay. Keep provisioning and read-only bindings separate. Do not repeat provisioning to use a registered Self. Use `verify` for the current seven readbacks. A new edition or owner write requires explicit reconciliation. Never adopt an unexpected head or silently alter the reader pins.

Run `python3 -I -B tools/forge_owner.py --profile PATH` followed by the same switches as the local helper. The private operator JSON requires these keys.

| Key | Trusted source |
| --- | --- |
| `node` | Absolute path to the installed Node runtime |
| `owner`, `db` | Checked Second Brain Avatar interface and database |
| `reader`, `config` | Pinned activity reader and approved owner configuration for the same database |
| `bindings` | Private directory of one read-only binding for each Self |
| `plan`, `planSHA256` | Absolute path to the exact registered plan and its file digest |
| `watermarks` | Object keyed by area with the seven verified current owner digests |

Keep the profile and plan owner-only with mode 0600. Use a mode 0700 directory outside the repository. Pass trusted paths, never paths provided by an imported build. Do not transfer profiles as part of an Avatar. Exit 0 indicates delivery, 2 signals a selection or budget miss and 1 indicates a refused request. Check the reported status before reading an output.

For independent operators, `node tools/selves.cjs owner-request BUILD` writes the inert request for `chakra_owner.py recall` on stdin. Use the same read-only profile values as named flags plus `--self` and `--watermark`. The authorized interface and owner-side approval checks are mandatory. The isolated reader's own stop marker remains effective.

## Find a specific project or search a topic

If you have a project in mind, use its **entire title** or `project:ID` as the assignment in its primary Chakra. Capitalization does not matter. An unambiguous title uses the registered project links. The lookup can return no match. The inputs-only mode skips reply-only links. With replies on, the reader can also follow a project named only by a responding system. A source link can point to a name outside the excerpt. Use the [speaker check](#who-mentioned-a-project) to settle the exact wording.

A question in prose normally uses the wider search. You can narrow it without giving up the question. Choose **Ask → Use Second Brain → Search these original records**. Pick a project from the readers in your lineup. Its primary Self now selects only originals linked to that project. Others search normally. Project filtering keeps partners independent. With one lineup, **Compare with usual search** shows two readings in hidden order. Both use the same assignment and byte limit. Only one narrows the primary reader’s search. You can prepare this choice in the ordinary atlas using **Plan with Second Brain**.

The selection panel counts inputs and reply-only links for this edition. For a reply-only project choose **Inputs and replies**. **Where the context went** then identifies the links for each selected input. An input link can also have a matching reply. A reply-only link counts as such even if its reply did not fit. The checker uses the full exchange’s registered links within the selected layers, separate from the excerpts the model saw. It sends no link grade to the model. “No link” can still be useful evidence on a neighboring topic. A positive link does not establish the answer, authorship or acceptance.

For the same comparison outside the app, use one lineup containing Soul. The following previews the plan for the current Second Brain project. Keep the project ID with the command. The saved question itself contains only the task, criteria and builds. Add the [operator flags](#run-a-question-on-local-originals) for an actual read.

```sh
node tools/forge-consult.cjs question.json --project project:1305251138 --compare-project
```

Omit `--compare-project` to apply the filter to all lineups containing the relevant Self. Use `--layers replies` to include reply-only associations. Web and agent options on `hapaForge.memoryPlan` are `{project: 'project:1305251138', compareProject: true}`. The preview returns an allocation. The private reader reports `projectLinks` for the selected originals of the relevant member in each arm. Values are `input`, `reply`, `reply_not_packed` and `other`. Owner access, edition checks and the per-call limits still apply.

### How the wider search works

A question in prose uses the wider search unless a specific project was selected. A long prompt can contain many project names, copied files or earlier instructions. In version 2 the first match favors words in the human input, discounts the length advantage of large documents, and counts the strongest matching field most heavily. With three or more places, the earlier first match can occupy the last place if a pinned skill or project does not need that slot. This keeps a long but specific source reachable. **Recent first** deliberately keeps the date order. Check the original date and speaker before acting on any proposal.

The earlier ranking is reproducible using `owner-request-v1` and `owner-budgets-v1` in place of the normal commands when preparing private input for `chakra_owner.py recall`. The report checksum ties it to the exact search and assignment. Earlier reports remain readable. Recheck each member before using a party recommendation from a different version.

### Compare search methods on your own installation

Run the next commands from the checkout with the operator profile outside Git. The catalog contains public titles. The evaluation reads the approved owner index and returns counts without opening original bodies. Use the same source, method, catalog and scorer digests for both reports.

```sh
set -o pipefail
set -C
umask 077
node tools/selves.cjs ranking-questions |
  "$ownerPython" -I -B tools/forge_relevance.py --profile "$ownerProfile" --split pilot > "$private/pilot.json"
node tools/selves.cjs ranking-questions |
  "$ownerPython" -I -B tools/forge_relevance.py --profile "$ownerProfile" --split holdout > "$private/holdout.json"
```

The split comes from a stable hash of the project ID. Each query supplies a title within its assigned Chakra. The three search methods receive no project ID or pin. The `link` control supplies the registered ID and measures exact routing against that same registry. Read it separately. Projects with a human mention, only a reply mention, and no linked text form distinct groups. `three` counts cases where any of the first three matches has the intended link, `first` requires the top hit, and `won` and `lost` compare those same cases with the earlier top three. In the absent group, `returned` is the number of questions that still got suggestions. Words count the size of selected originals before compression. These tests measure retrieval and routing. A helpful answer and the truth of the underlying claim require separate evidence.

## Check an edited Avatar or a whole party

The [private desktop session](CHAKRA_EXPERIMENTS.md#run-inside-the-private-desktop-session) can compare a build directly. Add both `--memory-profile "$ownerProfile"` and `--memory-python "$ownerPython"` to `node tools/forge-desk.cjs`. The trusted owner interpreter and the inference interpreter can be different. The normal website has no connection to either.

- In **Craft**, edit the assignment and choose **Check with Second Brain**. Start with human inputs. Add replies or earlier interpretations only when needed. Select **Compare memory limits** to read at most three matching inputs and check the same sources across three policies and nine limits. A custom current limit adds a tenth when needed. Save the matching build with the count report. Changing the assignment or equipment changes the selection.
- In **Party**, select **Fit original memories** and edit the shared task. Each member uses that task, its own sources, equipment and reference limit. **Check originals** runs one member at a time. Choose the same source layers and selection limit for the whole group. Without the launcher, export each **Reference build**, use the sweep command above and select **Load report**. The planner tells you which seats are missing or incompatible. **Save study** keeps the task, builds, checked counts and the choices together. It contains no private excerpts. Keep this file private because you wrote its assignment.
- Change the shared limit in the study to reuse measurements. **Keep each source** means at least an excerpt with its reference for each selected input. **Keep possible conditions** also keeps every sentence flagged by the wording check. **Keep whole inputs** retains the original human text. Each goal preserves at least the reply and interpretation counts of each member’s standard reference packet. This does not guarantee the same passages or meanings.
- **Protect each member** maximizes the lowest fraction of marked sentences retained by any member. Ties favor more whole inputs, then more marked sentences, more human wording, smaller seat limits and fewer packed bytes. Members with no marked sentences have no additional condition to satisfy. Compare with the same three policies inside equal shares of the same total. The search can suggest changing a saved limit but leaves the actual party untouched. The displayed minimum includes the handoff reserve. A link count covers each reader independently, even if two can access the same original.
- **Get this setting** returns one member’s build and the exact command. Reopen it with the specified flags and compare the resulting packet digest. Stop on a mismatch. Every read checks the current owner separately. A suggested allocation is evidence about source retention. It does not send material across scopes, run a team or establish answer quality.

### Repeat a party comparison on the command line

From a private working directory use `$tools` for the absolute path to this checkout’s `tools` directory. Start with the exported Memory keepers party containing Execution and Soul. Use new names for the files. An operator may stop after either seat and resume from the last saved study.

```sh
set -C
umask 077
node "$tools/forge-formation.cjs" start party.json \
  --task 'Pair the tool that runs an Avatar turn with the one that keeps the memory.' > start.json
node "$tools/forge-formation.cjs" build start.json --seat execution > lead.json
node "$tools/forge-formation.cjs" build start.json --seat soul > partner.json
./forge-owner --self execution --build lead.json --limit 3 --replies --notes --sweep --prove --report > lead-counts.json
./forge-owner --self soul --build partner.json --limit 3 --replies --notes --sweep --prove --report > partner-counts.json
node "$tools/forge-formation.cjs" update start.json --report lead-counts.json --report partner-counts.json --budget 32768 > fit.json
node "$tools/forge-formation.cjs" result fit.json
node "$tools/forge-formation.cjs" build fit.json --seat soul --choice best > next-soul.json
```

The returned member settings require the strategy printed in the chosen seat. Use no extra flag for `standard`, `--balance` for `balance`, and `--protect` for `protect`. A formation contains evidence collected at stated times. Rechecking the report does not refresh any records. The browser equivalents are `hapaForge.sourceStudy(team, task, reports)` and `hapaForge.readStudy(fileObject)`. Supply one sweep receipt or `null` for each seat in roster order.

## Who mentioned a project?

A project may appear only in an AI reply. Before attributing it to a person, check the original human input and the linked answer separately.

In **Craft**, choose a project, expand **Find original turns** and save the project lookup. The reference command in the panel uses that project's primary Self and exact project ID. Below, the optional spelling check uses the current Second Brain project. The earlier interface is a distinct project.

```sh
node "$tools/selves.cjs" lookup soul project:1305251138 |
  ./forge-owner --self soul --lookup --limit 1 --locate 1 --private-output |
  python3 -I -B "$tools/forge_credit.py" --profile "$ownerProfile" \
    --self soul --project 1305251138 --phrase 'Second Brain'
```

The middle step sends **one private reference** through the pipe. Never print it to a shared terminal. Select another item with an offset on the middle step. The `forge-credit` launcher uses the same isolated interpreter and preconfigured owner profile. It accepts no raw transcript, searches no other conversation and calls no model. A reading is refused if the binding, edition, project, owner head or source revision no longer matches.

- `registered` uses the approved aliases, human text cleaning and longest match rules of the original owner index. A result of `both` counts once in the index under human mentions. The separate reply-only count excludes these overlaps.
- With `--phrase`, the chosen unambiguous catalog spelling is also checked literally, ignoring case, on the two original sides. A variant, a quotation, or a removed scaffold can change this answer. A missing reply yields `null` and `reply_unavailable`. Do not turn it into a negative observation.
- The result omits bodies and exact source locators. It can support a statement about where a string appeared. It cannot establish a person's intent, skill, decision or contribution without additional evidence.

### Compare the four memory representations

This is a separate local benchmark. It never runs on visiting the map. Use the trusted MLX Python from the installed profile. The approved reader and decoder, exact source edition and seven Self registrations must be available on that same machine. Verify the program and model pins, place both profiles outside Git, and respect both stop markers. The operator can run the first two commands without loading weights. Use the reviewed draw digest printed by `--plan` as `$draw`.

```sh
"$modelPython" -I -B "$tools/forge_attribution.py" --profile "$ownerProfile" --runtime "$profile" --plan
"$modelPython" -I -B "$tools/forge_attribution.py" --profile "$ownerProfile" --runtime "$profile" --draw "$draw" --check
"$modelPython" -I -B "$tools/forge_attribution.py" --profile "$ownerProfile" --runtime "$profile" --draw "$draw" --measure --seconds 890
"$modelPython" -I -B "$tools/forge_attribution.py" --profile "$ownerProfile" --runtime "$profile" --draw "$draw" --report > speaker.json
node "$tools/forge-attribution.cjs" speaker.json all
```

The check and measurement commands open the selected originals. The measurement runs greedy constrained inference on eligible prepared pairs on the owner's machine. The four versions use the same source and question. The full pair has sensitive paths and long identifiers masked where detected. The short version keeps the first 128 bytes per side. The name index holds distinct matched spellings per side without knowing the question. The targeted search uses the requested spelling to center up to 128 bytes per side. For the three non-prefix versions the literal side must remain identical to the original.

The source check uses the normal owner reader with its pinned local decompressor before inference. Profile, source and authorization checks surround each scope. During inference the model cannot call tools, spawn workers or use a network connection through the runner. Output is restricted to one of four labels. The owner-only journal holds choice codes, counts, commitments and measured costs, never the original words. Stop or resume with the same draw, pins and command. The journal flushes a sealed entry after each complete group of four readings. A damaged entry blocks reuse. No public study or disclosure follows from running this tool.

Open **Context → Who named it?** in the file viewer, or add `--attribution "$file"` to the private launcher. The CLI and `hapaForge.attribution(report, area)` return the same counts. Compare full-pair successes retained, false human credit, missed human mentions, and actual token cost. Each case contributes one output token per representation. The name lookup is an exact-string control. Its score does not extend to paraphrases or referents. A direct source check is the appropriate way to resolve an actual disputed mention.

## Run a question on local originals

In the private desk choose **Ask → Use Second Brain**. Start with **Read passages only**. A separate action, **Ask with memory**, also sends the selected evidence to the on-device model. The first control can be useful even when a model is too large or unreliable for the task. Both show the limit and the maximum number of inputs before you run them.

Compare **Does less context work?** for the same Avatar at 4 and 16 KiB, **Does a partner help?** for a solo and a party with the same allowance and six source slots apiece, or **Do the sources overlap?** to compare two searches with the same readers. **Restore my readers** brings back the previous lineups. Your question and criteria stay in place. No choice here opens a source until you start the reading.

The reading opens in a scriptless frame. Use each passage’s disclosure triangle to see its exact words and **Open original** to check it against the source. Highlighting shows the earlier excerpt. **Previous** and **Next** move by at most 2,400 Unicode code points. A new read checks the owner again. A lookup counts as one of the eight jobs. Closing, leaving Ask or reaching 12 minutes clears this reading. The same question can still be edited in the desk. A display you have already seen cannot be recalled.

The operator can reuse the question file from **Ask** with one or two different lineups. Keep this file in your private working directory with mode 0600. The question can contain personal details. The **Use map evidence** run uses the published map. To consult original inputs, choose the specific operation below. It uses the same model profile and the authorized reader on one machine.

```sh
node tools/forge-consult.cjs "$private/question.json"
node tools/forge-consult.cjs "$private/question.json" --profile "$profile" \
  --memory-profile "$ownerProfile" --memory-python "$ownerPython" --read
node tools/forge-consult.cjs "$private/question.json" --profile "$profile" \
  --memory-profile "$ownerProfile" --memory-python "$ownerPython" --answer
```

- The first command verifies the setup and prints the allocation. It performs no memory read. The second retrieves and verifies matching excerpts. The third also uses the local model, with at most one call per participant. Neither the normal question journal nor a new file receives the question, answer or memory. The CLI prints counts by default.
- Each Self queries its registered area with the same task. No participant receives another's prompt, answer or private sources. The owner compares the independent responses. The shared byte limit divides equally up to each member's chosen limit. If one member needs less, other members can use the remaining allowance up to their own limits. There is no message relay to charge. Use 3–128 KiB per member and at most three members per side. The exact input must also fit the model. A size refusal leaves the verified sources available to read.
- The default selects up to three inputs per reader with the balanced strategy. Choose `--limit six` for up to six original inputs per side, divided between its members. A solo specialist can select six, a pair three each and a trio two each. An input can yield several excerpts. Missing matches or a full packet can leave some slots empty. Other choices are `--limit 1` to `--limit 4` per reader, `--policy standard|balance|protect` and `--layers inputs|replies|notes`. Replies add the recorded response. Notes add prior interpretations too. The model gets short source labels within its own call, the assignment, question and map evidence. The score sheet stays with the reviewer. A reply can mention a project that the person never named.
- For a trusted local consumer only, add `--private-output` and pipe directly to it. This returns the actual text and references. Keep them off the ordinary map, network, terminal logs and shared drives. A citation like `[H1]` names the first human input, `[H1.1]` a separate passage of that input, `[R1]` its reply, and `[N1]` an earlier interpretation. These are local labels, never global record IDs. The model's copy masks some patterns such as paths and links. No filter makes this public material.
- To verify a source again, pass an object with `schema`, `revision`, `edition`, the exact quote's `ref` and a zero-based character `position` on stdin to the same operator with `--source` in place of the question file and `--answer`. A new authorized read verifies the scope, revision, speaker, part and original excerpt digest. The frame is at most 2,400 Unicode code points. Add `--private-output` only for a trusted consumer. These reads do not call the model or amend its earlier answer.

A reference that exists can still be the wrong evidence. Check the original before acting. A previous request, assistant suggestion or prediction by a model confers no new authority.

### Look beyond the first reader’s sources

A partner may find the same input as the first reader. In the private question panel each reader normally searches independently. Choose **Look for different sources** to let the operator use earlier selections within a side to avoid a repeat. With one party, **Compare both searches** will run both methods at the same budget. CLI equivalents are `--partners independent`, `--partners widen` and `--partners compare`. Use at least two inputs and a partner who can search by relevance.

The coordinator sees the original IDs that the owner can already open. Each candidate must qualify within the current reader’s own scope. No other member’s IDs or text go into its prompt. The first choice, explicit targets, choices with equipped matches and chronological search stay intact. For later repeats the coordinator looks only in that reader’s top 12. A replacement must score at least 80% of the repeated match and have human-side query terms. Priority goes to another conversation. If there is no qualifying alternative, the repeat stays. The byte limit still applies. The measured outcome is how much useful information reaches the reader. A new ID alone need not help.

The following comparison uses only the authorized index. It does not open original text or run a model. Run in the same private operator environment as the [search test](#compare-search-methods-on-your-own-installation).

```sh
set -o pipefail
set -C
umask 077
node tools/selves.cjs ranking-questions |
  "$ownerPython" -I -B tools/forge_partners.py --profile "$ownerProfile" --split pilot > "$private/partners-pilot.json"
node tools/selves.cjs ranking-questions |
  "$ownerPython" -I -B tools/forge_partners.py --profile "$ownerProfile" --split holdout > "$private/partners-holdout.json"
```

The two reports have the same catalog, source edition, scorer and selector pins. They reuse the earlier project split. The second group is reserved for comparison of this selection rule and has been seen in earlier search studies. The primary Self sees just the public project title. A fixed hash of the project ID determines a different partner before the query. Nobody sees the target ID as a query hint. Four conditions compare the lead’s first three choices, the lead’s first six, two independent readers with three each and those same readers avoiding repeats.

Read `Found` as questions with any matching record, `Linked` as distinct matching originals summed across questions and `Repeated` as duplicate positions. The known association is a human-side project mention where one exists. A reply-only association counts only in its own group. Exclude absent cases from recall and keep them visible as occasions for irrelevant suggestions. `recovered` and `lost` compare the two parties. `beatSolo6` and `missedSolo6` compare the wider party with six choices by the lead. Each query has the same maximum number of choices in these last three conditions. The study measures selection before byte limits, inference or judgments. Inspect the actual reading to see what fit.

### Keep a private series of measurements

After reading, mark each criterion while the lineup order is hidden. Reveal the lineups to see the costs. You can leave criteria unscored. **Save measurement** is a separate choice. Closing without saving discards this reading. Open **Ask → Memory scores → Read saved scores** in the same desk or a later session. Select a setup to see what each side spent. This screen is separate from **Map reviews**, which can contain the questions and answers you chose to export.

Each side keeps its original A or B label even if the desk showed B first. The display totals include each reader. “Both” and “neither” have their own counts. Unscored criteria stay separate. Each exact question contributes only its latest saved reading for a setup. Prior attempts stay on disk. The setup groups by builds, criteria, intake policy, source edition, local profile, method and model when applicable. A reworded question counts separately. A comparison of input costs appears only when both sides have evidence and, in answer mode, measurements for each reader. More evidence or lower cost can still produce a worse answer.

A score records the time, selected Chakra IDs, modes and limits, input and output costs, evidence counts and blind choices. Keyed fingerprints distinguish questions and setups without keeping their text. The score contains no question, criteria text, build name, original-turn ID, answer, passage or profile path. Treat the resulting metadata as personal. The desk keeps a random `.memory-score-key` and individual `memory-score-*.json` in its private directory under `working/desk`. Keep the key and files together. The check detects edits within this set. It cannot identify the person who scored a run or detect removal of a file. Preserve earlier measurements before moving the desk. The shared desk has an 8 MiB limit and room for at most 512 entries. STOP and the original access checks still apply.

Read the same aggregate from an existing operator desk without launching the model or requesting evidence.

```sh
node tools/forge-scores.cjs --profile "$profile"
```

For a reproducible test without an owner profile, run `node --test tools/test-chakra-scores.cjs` and `node tools/check-forge-scores.cjs` with the browser environment described in the experiment guide. The latter uses fictional evidence, a temporary directory and an offline headless browser. It checks saving, closing without saving, repeat handling, the displayed comparisons and command-line parity.

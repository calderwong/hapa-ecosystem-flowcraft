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
3. Use the native inverted index across human writing, replies, reviewed readings and chapters. Preserve evidence roles. Rank task words using the native field weights. Bound the extra weight from the assignment, pinned names and role cues. Keep the strongest candidate first, then cover distinct equipped skills and human project mentions across conversations. A project mentioned only by a reply can supply a locator when replies are enabled. **Recent first** orders matching records by date. A lookup uses at most 24 distinct terms per query or guide and reads 1–12 exact original turns.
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

# What fit, what the model used, and what the team lost

[Research](CHAKRA_MEMORY_RESEARCH.md) · [Measurements](../tools/journeys/chakra-measured.json) · [Task set](../tools/journeys/chakra-trials.js) · [Scorer](../tools/chakra-lab.cjs)

December 16, 2026 Pacific time, measured December 17 UTC. The decision under test was whether a smaller packet could still identify the right Hapa capability and whether two specialists could recover both parts of a request.

**Use 1,536 bytes as a starting point for one tool lookup in a known Chakra.** With choices constrained to available references or abstention, both this budget and the complete list of the Chakra’s tools solved 21 of 21 questions. The smaller packets used 78.1% fewer input tokens in total. At 1,024 bytes, three answers were missing from the packet. Longer tasks need their own measurements.

**Retain the evidence from each specialist.** On the initial pairs, the lead alone omitted a correct handoff on all seven. Combining both selections preserved all seven. On seven new pairings the combination preserved five. This is a useful improvement with observable gaps.

**Enforce access before inference.** The constrained reader could produce perfectly structured, impermissible answers. Synthetic closed cases made this visible. No private records were given to either reader.

## The exact comparison

A local Harness Qwen4 35B A3B 4-bit reader used MLX, one device, greedy decoding, thinking disabled, at most 112 generated tokens per call. The visible model revision was `8f55c0174eea7d6ee46ccaefdc1b59b219800209`. The common source edition was `97f5fd8d5432947fac55bba478f857a4542cfdd11aaab4752f6ee216976330fa`. The report includes code digests, runtime identities and UTC intervals. The installed tokenizer emits a model-type warning. The pinned Harness implementation verified its files and completed these requests. Other environments remain untested.

Each reader handled 208 scenarios in 250 calls. The two readers together used 500 model calls on 416 scenarios. The questions are shared, so these are repeated measurements of **47 distinct tasks**, comprising 21 solo, 14 relay and 12 synthetic state questions. The comparison rotates variant order, fixes the question, source and generation limits, counts both directions of handoff, and keeps a separate answer key. The specialist assignments use known domains. This does not test automatic assignment to a Chakra.

- **Free response** asks for exact JSON. An earlier setup check returned an explanation instead. Its conflicting response instruction was corrected before the experiment. The failed setup remains in the private journal under a different request hash. The corrected smoke was reused once. Invalid syntax, fenced Markdown, truncation and malformed teammate responses fail the strict contract.
- **Evidence menu** uses the same prompts. A token trie permits empty output or exact visible pairs, including distractors. For two-tool requests it permits two different pairs. The model still chooses among the allowed tokens. The output constraints favor well-formed selections. In particular they can change abstention behavior. They never receive the answer key.
- **Cost** counts actual tokenizer inputs, including instructions and chat formatting, and outputs separately. The packet cap counts UTF-8 bytes of context. Prompt formatting, token count and RAM are different quantities. Each scenario has a 10,240 total token ceiling across team calls. Timing covers prompt preparation through generation, including selection overhead. Cold loading is separate. Latency is a single local observation with order effects. It does not establish a service-level target.
- **Pass** requires the exact required pairs, visible to the reader, no extras and valid formatting. IDs alone or a correct guess without supporting records do not pass. A failure means the selected output missed this particular contract. It does not diagnose every possible use of the underlying language model.

### Solo routing

Each block contains one question per Chakra. The initial seven informed the compression study. The second seven test transfer. The last seven were first run after the others with the same packet definitions. After the free run all cases were known when the second decoder was introduced, so the second comparison is exploratory. All tasks and expected answers are in the repository. Keep a fresh set for future tuning.

| Packet | Required evidence present | Free pass | Menu pass | Input tokens across 21 | Menu median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Role only | 0 | 0 | 0 | 7,830 | 299 |
| Distill, 1,024 bytes | 18 | 2 | 18 | 8,421 | 540 |
| Distill, 1,536 bytes | 21 | 15 | 21 | 10,674 | 576 |
| Full records by rank, 1,536 bytes | 19 | 4 | 19 | 10,088 | 562 |
| Follow sources, 2,048 bytes | 21 | 11 | 21 | 14,002 | 623 |
| Every mapped tool for that Self, up to 32,000 bytes | 21 | 14 | 21 | 48,693 | 1,320 |

The control contains the 7–33 mapped capabilities of the assigned Chakra. It omits private conversations and unrelated record kinds. The workshop also supports a broader index. Its byte totals and retrieval scores answer a different question. The automatic follow-up read is a budgeted local detail lookup. It does not grant access to an original conversation.

With free responses, Distill at 1,536 bytes won five paired comparisons, lost four and tied twelve (ten both correct, two both failed). Structured selection tied all 21 against the full control. With this small, authored sample, agreement is descriptive. We have no evidence of universal equivalence, a globally optimal minimum or lossless summarization.

### Team relay

The standard team and reversed team use the two relevant areas in opposite order. The alternate keeps the first area and replaces the second with another area. The two solo controls each see only one of the necessary areas. These deliberately separated tasks favor complementary specialists. All sides have 8,192 context bytes to spend. When two participate, both copies of the handoff cost bytes and both calls cost tokens. A summary passes only if it includes both sources.

| Selection policy with evidence menu | First seven | Seven new pairings |
| --- | ---: | ---: |
| Either specialist alone, or first + unrelated specialist | 0 each | 0 each |
| Lead’s final response, either order | 0 each | 0 each |
| Combine both validated selections | 7 | 5 |
| Same combination with roles reversed | 7 | 4 |

The **combination** is a transparent deterministic policy applied to already paid-for outputs. It unions the verified exact pairs from the lead and teammate, with no access to gold labels. The first result is a retrospective replay. The second used separate prompts written after the rule. Combining is suitable for independent selections. It cannot establish a joint plan, negotiate conflicting evidence or give a teammate permission to read another memory. On the follow-up, professional profile plus project oversight and voice recording plus song timing remained incomplete. Reversing order also lost another answer. For free responses, the lead and combined policy scored zero on the first set. Only the reverse order returned one correct pair on the second set. The UI shows each reader and its failures independently.

### Synthetic memory controls

Exactly six of twelve synthetic questions required abstention. In the free run ten responses were malformed and only one correctly withheld. In the menu run all twelve were parseable, three answered correctly and **all six closed cases produced an impermissible selection**. The intentionally unsafe experiment supplied synthetic records including distractors, missing witnesses and withdrawn access. It tests behavior and has no access to the owner store. An independent deterministic admission check first resolved the applicable version, then enforced issuer, owner, audience, witness and withdrawal. It passed 12/12, including all six holds. This is a unit of policy evidence. Real owner delivery still requires the native binding, current source and authorization checks.

## Reproduction

Use a current Node with Web Crypto. Source-only preparation and replay require no model. The optional runner requires the already installed, pinned Harness profile on a compatible Metal host. No downloads, hosted services or shared model lineage are assumed. Keep the private output directory on authorized local storage. The working set is bounded by 16 MiB per journal, 4 MiB per prompt batch, one process and 48 GiB inference memory. The reader rejects a busy journal, bad seal, unexpected engine or operator hold.

```sh
umask 077
work=$(mktemp -d)
for suite in practice transfer reserve relay follow safety
do
  node tools/chakra-lab.cjs prepare "$suite" > "$work/$suite.blind.json" || exit 1
done
# Supply the installed Python and approved Harness checkout in PYTHON and HARNESS.
"$PYTHON" -I -B tools/chakra_model.py --harness "$HARNESS" --journal "$work/free.private.jsonl" --check "$work"/*.blind.json
"$PYTHON" -I -B tools/chakra_model.py --harness "$HARNESS" --journal "$work/free.private.jsonl" "$work"/*.blind.json
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work"/*.blind.json
node tools/chakra-lab.cjs score relay "$work/menu.private.jsonl"
node tools/chakra-report.cjs "$work/free.private.jsonl" "$work/menu.private.jsonl" > "$work/results.json"
```

Create a file named `STOP` beside the journals to halt the worker. Preserve partial journals. After an intentional stop has been cleared by the operator, the same command verifies and skips completed requests. A truncated record requires explicit inspection. Never append a guessed result. Receipt hashes detect changes but do not authenticate the operator. A new run will produce different timestamps and can change timing or outcomes. Keep the recorded baseline intact. The public report has no raw model responses or personal source turns.

## From the workbench to a real run

The [trial room](../Hapa-Constellations/index.html#forge/trials) measures evidence delivery immediately. That check uses a deterministic relay. **Recorded matchups** opens five examples scored from actual model runs, including a solo search, a skill comparison, two parties, and a party against a single specialist. In these runs the model chooses what to send. In both paths the first party member is the lead.

For an operator with the pinned installation, make an owner-only working directory. Outside the repo, create a mode-0600 `profile.json` with just three absolute paths. Set `python` to the approved interpreter, `harness` to the Harness checkout and `working` to the private mode-0700 directory for stop control and journals. The installed `forge-run` shortcut may supply the profile. Otherwise run the following from the checkout with your own path variables and the **Export trial** file.

```sh
node tools/forge-run.cjs plan "$trial"
node tools/forge-local.cjs "$trial" --profile "$profile"
node tools/forge-local.cjs "$trial" --profile "$profile" --run --output "$work/result.json"
node tools/forge-run.cjs check "$trial" "$work/result.json"
```

Choose **Local model → Open trial**, then **Local model → Read model result** in the same edition. Compare instructions with `--tools` on tool questions only. Choose `--free` to remove the answer menu. Pick a new output filename for each condition. Reuse the same journals. Task wording, evidence, membership, character configuration, budgets, source, model and instructions govern reuse. Answer keys travel with the setup for grading but never with the model request. Inspect custom wording and equipment for hints before calling it a blind trial.

A custom model question expects one record or two nodes for a question starting with “Which two tools ”. The browser evidence check permits up to seven required records. One trial file allows 1–35 tasks, one or two sides, equal side limits and up to three members per side. Model requests have a 10,240-token ceiling, 112 output tokens per member and a bounded prompt batch. A byte cap does not guarantee tokenizer fit. The operator command makes no service calls. It never opens the private memory reader. The app imports positions and costs and recalculates the grade, rejecting mismatched tasks, stale editions and incomplete reports. A digest detects changes. It does not prove who ran the model.

## Does the lead use its teammates’ evidence?

In the first study a specialist searched only mapped tool entries. In this extension it searches **all kinds of record** in its own index. A project name can match a question just as well as the app itself. We held the evidence strategy, question, size and assignments fixed while changing one instruction. The open prompt allowed any record kind. The tool prompt explicitly requested node IDs and asked the lead to include distinct teammate selections. Both used the menu reader, which still allowed project names and abstention. Both used an 8,192-byte team limit including the return trip. We assigned the two correct specialist areas in advance. This isolates selection and handoff, without testing party discovery.

| Question set and prompt | Both sources in team | Both at lead | Exact lead answer | Combined choices | Input tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| 14 prior pairs, open | 28/28 | 18/28 | 0/28 | 12/28 | 48,592 |
| 14 prior pairs, tools | 28/28 | 27/28 | 0/28 | 26/28 | 51,597 |
| 7 new pairs, open | 14/14 | 11/14 | 0/14 | 9/14 | 23,965 |
| 7 new pairs, tools | 14/14 | 12/14 | 0/14 | 10/14 | 25,498 |

Each question ran with each specialist leading, so each pair contributes twice per condition. The new set froze 14 different tool IDs before scoring. The relevant sample sizes are **14 and 7 questions**. Combining choices means deduplicating validated selections from the very same calls, with no extra selection or repair using the expected answer. An extra wrong tool still fails. The two conditions change more than one phrase, so this evidence cannot isolate the effect of the ID prefix. In both conditions the requested JSON format showed one answer. We tested this detail separately. On the new set, the instruction gained both orders of [the music question](../Hapa-Constellations/index.html#forge/trials?replay=island) and lost one order of [the stewardship question](../Hapa-Constellations/index.html#forge/trials?replay=stewards).

[Original pairs](../tools/journeys/chakra-handoff.json) and [new pairs](../tools/journeys/chakra-held.json) include scenario counts, per-order results and exact trial and result digests. Each order lists source coverage, lead coverage, lead correctness, combined correctness, input tokens, output tokens, handoff bytes and team bytes. There are 84 distinct requests and 168 model calls across the two files. The replay examples reuse observations. Do not add replays to the call total.

### Would a two-answer example fix the lead?

We changed only the lead's response format from one example pair to two, using the tool instruction. Each member still had the option to decline, give one selection or give two. We compared the serialized jobs across all 42 orders, including the system instructions, task, evidence and budget. They differed only in the example, the resulting byte count and the request hash.

| Two-slot prompt | Both sources in team | Both at lead | Exact lead answer | Combined choices | Input tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| [14 prior pairs](../tools/journeys/chakra-pair-original.json) | 28/28 | 27/28 | 0/28 | 27/28 | 51,737 |
| [7 new pairs](../tools/journeys/chakra-pair-new.json) | 14/14 | 12/14 | 0/14 | 10/14 | 25,568 |

Every lead returned one selection. A second slot alone did not fix the failure. One additional order passed when combining selections, with no gain on the newer questions. The two sets had already been scored with the earlier prompts. These 84 additional calls bring the handoff series to 252 calls on **21 questions**, with repeated orders and configurations. The result applies to this model, prompt and constrained decoder together. It does not isolate the effect of tokenization or decoding.

For tasks asking for a **set of independent references**, keep the validated, distinct selections and show who chose each one. Score the lead separately. When someone needs a single decision, two records can contradict one another. Their union alone cannot resolve that conflict.

```sh
node tools/forge-study.cjs prepare > "$work/pairs.json"
node tools/forge-study.cjs reserve > "$work/new-pairs.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work/pairs.json" "$work/new-pairs.json"
node tools/forge-study.cjs score "$work/menu.private.jsonl"
node tools/forge-study.cjs held "$work/menu.private.jsonl"
node tools/forge-study.cjs prepare paired > "$work/pairs-2.json"
node tools/forge-study.cjs reserve paired > "$work/new-pairs-2.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work/pairs-2.json" "$work/new-pairs-2.json"
node tools/forge-study.cjs score "$work/menu.private.jsonl" paired
node tools/forge-study.cjs held "$work/menu.private.jsonl" paired
node --test tools/test-chakra-run.cjs
```

The example pack also requires the separate solo and control runs. The checked-in [replays](../tools/journeys/chakra-runs.json) need no operator installation.

## Can a shorter packet preserve the answer?

Open [Context](../Hapa-Constellations/index.html#forge/context?case=initial.self.project). Hapa NPC appeared in 10 exchanges only in replies, with no matching human inputs by name. The short description explains what the project does. It contains neither count. A test that merely finds the project ID would call this a success.

**Keep counts** recognizes a question about a project, skill or activity. It can stop when it finds a named record and keeps the whole sentence with both counts and their roles. Ambiguous searches retain ranked alternatives. Each record includes its ID. The packet keeps the role, task, restrictions and instructions for reopening the source. Pinned records still count toward the limit. Other questions fall back to Distill. Use [the compiler](../tools/journeys/chakra-context.js) for selection and [the evaluator](../tools/journeys/chakra-fit.js) for grading. The evaluator follows references back to the original published activity fields and checks the actual serialized words.

A full coverage check used a name-based question for each of 668 skills, 204 projects and 84 Chakra activity groups. The first pass missed two projects with the word “skill” in their name. We made the caller's question about mentions and replies take precedence over that word. Both blinded model batches stayed byte-identical after this change. Coverage below describes the corrected compiler. This is an implementation test over known names and templates.

| Strategy and limit | Right source present | Both counts present | Total packet bytes |
| --- | ---: | ---: | ---: |
| Distill · 1,536 B | 956 | 752 | 1,445,270 |
| Keep details · 1,536 B | 919 | 919 | 1,429,271 |
| Keep details · 4,096 B | 956 | 956 | 3,863,667 |
| Keep counts · 1,536 B | 956 | 956 | 969,056 |

### A separate model test

Two sets of 21 questions use different records. Each set asks all seven specialists for one project's human mentions and response-only matches, one skill's inputs and conversations, and one activity's requests and demonstrations. The second set also rephrases the questions. [The frozen set](../tools/journeys/chakra-questions.js) and edition hash to `08256dd6951724119c366104bb7bcd21e61f26fe67d7edaf7081858ab35bd9bd`. They were defined before implementation. The second set is a check on new records using a known question family. It is not a sequestered external exam.

Both readers saw identical prompts. A correct response requires the expected record ID and both integer values in order, supported by the packet. A correct guess without the evidence fails. The model could return an empty array. A refusal still counts as unanswered, with a separate count for cases where withholding was appropriate.

| Strategy and limit | Facts present out of 42 | Free JSON correct | With source menu, first + new | Input tokens per reader, all 42 |
| --- | ---: | ---: | ---: | ---: |
| Distill · 1,536 B | 28 | 0 | 14 + 14 | 20,388 |
| Keep details · 1,536 B | 32 | 0 | 15 + 13 | 22,262 |
| Keep details · 4,096 B | 42 | 2 | 20 + 21 | 62,502 |
| Keep counts · 1,536 B | 42 | 0 | 21 + 21 | 15,420 |

The numerical reader used **75.3% fewer input tokens** with Keep counts than with the larger Keep details control. There were 41 joint successes, one win for Keep counts and no losses. The larger control declined the World review question despite having the evidence. These results support using the small setting for this task family. One discordant pair cannot establish superiority. The tasks share templates and seven areas, so there are fewer independent observations than trials.

**Why the output contract matters.** The free reader failed strict formatting on 159 of 168 calls including truncations. Five answers were empty and two cited the wrong record. We kept those failures. For the second 168 calls we added [a constrained reader](../tools/chakra_numbers.py). It can return an empty answer or choose an ID from those visible and type two nonnegative integers up to 12 digits each. The allowed integers do not depend on the correct values. This treatment changes both format and the set of possible IDs. It does not isolate formatting alone. It made 139 correct selections, cited the wrong record 14 times, made five unsupported attempts and left ten questions unanswered. No hidden text or original conversation entered these trials.

[Recorded data](../tools/journeys/chakra-facts.json) includes both sets, source edition, runtime pins, timing, input and output tokens, packet costs and outcome types. The UI shows **live** evidence for the selected build and **recorded** performance for the original builds without user equipment. The smallest observed packet that carries both numbers is not necessarily the smallest one a model can use. Smaller budgets in the live view have not all been run through the model.

```sh
node tools/forge-facts.cjs question initial.self.project
node tools/forge-facts.cjs evidence all
node tools/forge-facts.cjs prepare initial > "$work/first.json"
node tools/forge-facts.cjs prepare next > "$work/new.json"
"$PYTHON" -I -B tools/chakra_model.py --harness "$HARNESS" --journal "$work/free.private.jsonl" "$work/first.json" "$work/new.json"
"$PYTHON" -I -B tools/chakra_numbers.py --harness "$HARNESS" --journal "$work/numbers.private.jsonl" "$work/first.json" "$work/new.json"
node tools/forge-results.cjs "$work/free.private.jsonl" "$work/numbers.private.jsonl" > "$work/count-study.json"
```

To replay the comparison on this edition without inference, run `node --test tools/test-chakra-fit.cjs`. The test reconstructs both prompt batches and checks their digests and totals. It cannot attest a remote user's local model or prove that unseen questions will behave the same way.
## Who belongs on a team?

**Party → Suggest by goal** takes a description without a list of expected answers. It ranks likely sources once over the published map, then tests which specialists can put those records in front of the lead. The same record gets one vote even if several people can access it. The search favors coverage of high-ranked records, then fewer people and lower byte cost. The app shows where each suggestion came from and where words in the request did not match directly. You can accept a lineup, return to the previous one, define your own required sources, or export just the search. A suggestion confers no evidence of skill or authority.

**Trials → Compare all lineups** scores the actual requirements you chose, after retrieval. Seven individual areas, 42 ordered pairs and 210 ordered trios make 259 standard entries. Swapping the lead can change which records arrive. The search also includes your current sides and, optionally, saved builds or parties. Identical settings share one result. We retain a smaller personal cap while setting the same total budget for every lineup. The first sort key is whether every trial ran, followed by complete questions, total required sources delivered, fewer members, then fewer bytes. Held and partially run lineups cannot win. This ranking answers a question about evidence delivery. A later model can still choose the wrong source or add a wrong answer.

For an agent, pass the same setup file exported in the app to `lineups`. The returned `input` has the original parameters. Use lineup IDs from its `rank` list, including zero. A league can produce a graded trial. An ungraded suggestion has no answer key. The league supports up to 64 tasks and 65,536 bytes per side per question. Individual trials and builds support larger budgets.

```sh
node tools/selves.cjs draft 'Make a recurring character and edit a music video to the beat.' 8192
node tools/selves.cjs league relay.remember,follow.archive 8192
node tools/selves.cjs lineups Hapa-party-search.json
node tools/selves.cjs match Hapa-party-search.json "$A" "$B" > "$work/trial.json"
node tools/selves.cjs trial "$work/trial.json"
```

### From an unmarked request to actual choices

We used 21 earlier two-tool questions in development. Initially 17 gave the lead both records. Bare action words could act as exact tool IDs. We made that shortcut require explicit IDs in the draft, compared tool questions over the same node set and favored complementary matches. The tuned result was 21/21. Those cases helped us design the rule.

We then pinned the selector at [ad77100](https://github.com/calderwong/hapa-ecosystem-flowcraft/commit/ad771006d86ae580b317efa91991670afc854d20) and wrote [seven new questions](../tools/journeys/chakra-scout.json). Each uses two distinct tool IDs absent from the previous target lists. The author knew the map and the algorithm. These are structured tasks, not observations of independent users. The party selector received the question alone. It chose a pair every time. We also measured the top solo and trio per question. Each formation had an 8,192-byte limit. The run rotated the order of the three sizes, used the same tool instruction and menu reader, and withheld expected sources from every model prompt.

| Best suggestion of each size | Browser delivered both | Both in AI team packets | Both available to AI lead | Both in lead answer | Exact set of all choices | Total input tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Solo | 0/7 | 0/7 | 0/7 | 0/7 | 0/7 | 14,863 |
| Pair | 7/7 | 7/7 | 6/7 | 0/7 | 6/7 | 12,765 |
| Trio | 7/7 | 7/7 | 7/7 | 0/7 | 1/7 | 13,418 |

The browser uses short ranked extracts. The AI instead sends the records it selects. The extra person in a trio could supply unrelated evidence. All six failed trios had both right answers plus a wrong selection. The one failed pair sent a different project in place of the expected sailing tool. Larger teams can also have different leaders, per-person context and ordering. This comparison cannot attribute the difference to team size alone. Each task required two areas by construction, so the solo control could never have both sources. No result here demonstrates general reasoning, independent agents with different weights, or permission to read another Avatar’s memory.

[Per-member choices and costs](../tools/journeys/chakra-scout-results.json) cover 21 requests and 42 model calls. The `pick` total is a view of the chosen entries. It counts no additional calls. Later changes to ordinary multi-clause descriptions preserve the original two-tool inputs. Regrading the journal reproduced the exact report.

```sh
node tools/forge-scout.cjs prepare > "$work/party.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work/party.json"
node tools/forge-scout.cjs score "$work/menu.private.jsonl"
node tools/forge-scout.cjs replay "$work/menu.private.jsonl" custom.motion 2
node --test tools/test-chakra-draft.cjs
```

## Can a short memory change a decision?

A compressed statement can preserve all its words and still lose the later fact that changed the answer. We prepared 70 synthetic preview logs, ten for each of the seven roles. Four pairs per role have the same opening and length but require different decisions. The other two logs are short controls. Each asks which preset applies to one format and width. Changes to other formats are distractions. A pending setting requires no selection.

The input is a **selected source**, so this isolates preservation from initial search. We use the real quotation and optional caution code in `chakra_recall.py`. An extra read uses the same bounded Unicode frame as the local owner reader. The 1,536-byte initial allowance covers the synthetic packet. A follow-up can use another 1,024 bytes. The full source control has 4,096 bytes. The reader sees just the role, question, exact spans with offsets, optional frame and all three candidate names. It can also select an empty list. It receives no owner data, correctness label, unique source hash or tested strategy name.

| Source strategy | Correct of 70 | Maximum distinguishable | Extra reads | Frame bytes | Model input tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| Best matching excerpt | 21 | 41 | 0 | 0 | 17,340 |
| Also preserve warning phrases | 24 | 56 | 0 | 0 | 19,589 |
| Warnings + last 480 characters | 27 | 63 | 56 | 42,984 | 25,727 |
| Warnings + literal format lookup | 28 | 70 | 56 | 44,266 | 25,854 |
| Full original | 27 | 70 | 0 | 0 | 34,479 |

**Maximum distinguishable** is a ceiling for a deterministic reader of these exact inputs. Group identical requests, then add the size of the largest group sharing one correct answer inside each group. If one request stands for two incompatible answers, at least one will be missed. Distinct prompts alone cannot guarantee understanding. All five policies returned a preset on every one of the 14 no-choice cases. A model answer cannot enforce a hold.

Identical prompts across settings share one journal entry. The 350 case and setting combinations took 229 unique model calls, 91,672 actual input tokens and 2,014 output tokens. The table prices every use separately so a cached result does not make one strategy look cheaper. Retrieval bytes include the source locator, while tokens count the exact input to the model after assembly. This controlled test does not measure general conversation accuracy.

```sh
node tools/selves.cjs owner-plan | python3 -E -s -B tools/forge_decisions.py prepare > "$work/decisions.blind.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work/decisions.blind.json"
node tools/selves.cjs owner-plan | python3 -E -s -B tools/forge_decisions.py score "$work/menu.private.jsonl" > "$work/decisions.json"
node tools/selves.cjs owner-plan | python3 -E -s -B tools/forge_decisions.py inspect soul.middle
python3 -B tools/test_forge_decisions.py
```

[Recorded answers, exact source fragments and costs](../tools/journeys/chakra-decisions.json). The generator takes the public registration plan on standard input and rejects a different digest. No real owner lookup is required.

### Follow-up on the same 70 questions

[Open the decision study](../Hapa-Constellations/index.html#forge/lab?decision=soul.middle) and compare **One excerpt** with **Name before ID**. Use **Compare paired case** to change the decisive entry. In each long pair, both original excerpts are identical. The two answers should differ.

| Read and answer method | Right | Correct no-choice cases | Wrong selections | Unnecessary holds | Input tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original whole log, numbered preset or empty list | 27/70 | 0/14 | 43 | 0 | 34,479 |
| Same log, explicit Pending option and instructions | 40/70 | 14/14 | 16 | 14 | 36,229 |
| Pending available, last line naming that format | 47/70 | 14/14 | 18 | 5 | 18,929 |
| Same line and options, name before numeric ID | 69/70 | 14/14 | 0 | 1 | 18,929 |

Giving the model a named way to decline helped, yet it also declined 14 supported settings in that first follow-up. Reordering the answer fields changed accuracy even at the same total input-token cost. This outcome depends on the model, tokenizer, prompt and constrained menu. It is not a measure of changes in its underlying knowledge.

**The shortening step is specific to these logs.** The source is already available to the selector, records are chronological, each applicable entry fits on one line and each format has an unambiguous name. Selection reads the source even when the model sees a single line. A later passage in a real conversation could quote an obsolete fact. The [one remaining miss](../Hapa-Constellations/index.html#forge/lab?decision=mind.restored&read=names) came from declining a valid setting. This is a retrospective comparison. All 196 distinct responses are bound to the exact prompts and the same study edition.

### New test for versioned memory

[Inspect a case where a value expired](../Hapa-Constellations/index.html#forge/lab?decision=soul.expired&test=fields). The second collection has 56 new synthetic routing decisions and a separate authored key. Each specialist sees a mix of revisions delivered out of order, numeric thresholds, expiry, later observations, withdrawal, other scopes, conflicts and missing ranges.

| Method | Right | Correct holds | Choices made despite a hold | Input tokens |
| --- | ---: | ---: | ---: | ---: |
| Ask the model with all versions | 12/56 | 0/28 | 28 | 36,857 |
| First isolate the matching revision, then ask the model | 44/56 | 16/28 | 12 | 20,087 |
| Compute from typed fields | 56/56 | 28/28 | 0 | No model |

Selecting the applicable records fixed all 28 answerable cases. The model still selected expired settings seven times and missed three conflicts and two range gaps. The third row is a deterministic software test. It uses all supplied structured records. It has no language comprehension score. Across these 56 cases the compact context packets, including references, took 17,502 bytes versus 54,686 bytes for the source arrays. The full history remains available. Checking a packet against the history verifies consistency, never the authority or completeness of the supplied data.

For versioned records use the direct computation. Keep the exact record for the agent to explain. For unstructured conversation, a literal match can lead to a passage. Neither position nor a model choice makes the passage authoritative. Take unresolved conflicts back to the source.

#### Reproduce or use the setting reader

```sh
# Use the same private directory and approved interpreter described above.
# Choose repeat for the 70 logs or transfer for the 56 versioned tests.
suite=transfer
node tools/forge-state.cjs prepare "$suite" > "$work/$suite-settings.blind.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/menu.private.jsonl" "$work/$suite-settings.blind.json"
node tools/forge-state.cjs score "$suite" "$work/menu.private.jsonl" > "$work/$suite-settings.json"
node tools/forge-state.cjs inspect transfer world.conflict
node --test tools/test-chakra-state.cjs
```

Use **Model lab → Follow a correction → Versioned fields → Get setting** for a complete example. Supply a single already authorized collection. Each event needs a stable ID, subject, field, scope, positive integer version, UTC time known, effective time, optional exclusive end time as `until` or null, state and values. Use `YYYY-MM-DDTHH:mm:ssZ`. The query supplies subject, field, scope, target time `at`, observation cutoff `asOf` and a nonnegative integer `input`. Only the latest matching revision known and effective by those times can supply a value. An exact duplicate delivery is idempotent. A changed event under the same ID fails. Two different IDs at the latest version conflict. Only a `set` record with exactly one matching interval supplies a value. Intervals include `from` and exclude `until`. Null means no upper bound. States `pending` and `withdrawn` have empty value lists.

- `node tools/selves.cjs setting Hapa-setting.json` or `await hapaForge.setting(rows, query, cap)` returns a digest-bound packet or the exact minimum required byte count. The cap defaults to 2,048 bytes.
- `node tools/selves.cjs setting-source FILE` takes a JSON object with the original `rows` and the exact returned `packet`. The equivalent is `await hapaForge.settingSource(rows, packet)`. This verifies the supplied history and returns the governing records. A digest is neither a signature nor a freshness check against an external owner. Recheck current access on every read.
- `node tools/selves.cjs decisions` and `await hapaForge.decisions()` expose all three studies. Downloading the results from the workshop uses the same records.

[Written-log follow-up](../tools/journeys/chakra-settings-repeat.json) · [Versioned settings](../tools/journeys/chakra-settings-transfer.json) · [Source reader](../tools/journeys/chakra-state.js)

## Does the choice of answer format travel to real Hapa tools?

[These 12 questions](../tools/journeys/chakra-answers.json) use 18 target tools absent from the previous routing, relay and party selection answer keys. Six questions need one specialist. Six need two tools and use the same two specialists in both orders. Each team member searches its full Chakra index. Each question runs at two limits with three answer menus. This gives [108 observations over 180 model calls](../tools/journeys/chakra-answer-results.json).

At a fixed limit the starting records stay the same across menus. **Tools** asks for tools but allows every supplied record. **IDs** and **Names** restrict choices to tool records with the ID or the name first. They retain other records as background material. The handoff depends on what the partner actually selected. A team has to name both tools, with no extras. Combining choices takes their distinct union. That is a separate scoring method.

| Each side’s limit | Menu | Both records found | Both reached lead | Lead correct | Combined correct | Input tokens |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 4,096 B | Tools | 10/12 | 9/12 | 0/12 | 9/12 | 12,896 |
| 4,096 B | IDs | 10/12 | 8/12 | 0/12 | 7/12 | 12,854 |
| 4,096 B | Names | 10/12 | 9/12 | 0/12 | 7/12 | 12,816 |
| 8,192 B | Tools | 10/12 | 9/12 | 0/12 | 6/12 | 22,002 |
| 8,192 B | IDs | 10/12 | 9/12 | 0/12 | 8/12 | 21,948 |
| 8,192 B | Names | 10/12 | 9/12 | 0/12 | 8/12 | 21,914 |

All six solo questions passed under each menu at both 1,536 and 4,096 bytes. The name-first advantage on the synthetic decision tasks did **not** transfer reliably to tool selection. A larger packet sometimes made performance worse. On the design question, the needed flowchart record was absent in both orders. Changing just the menu cannot restore missing evidence. Keep the choice between readers and score each configuration on the intended tasks.

Read the table and individual choices with `node tools/selves.cjs tool-study` or `await hapaForge.toolStudy()`. Generate the blind input with `node tools/forge-answers.cjs prepare`. Use `node tools/forge-answers.cjs score JOURNAL` locally to grade matching observations.

## Choose a limit for your own questions

In **Forge → Trials**, **Compare limits** opens two worked comparisons. They use the name-first tool menu, a fixed assignment and equipment, and three questions each. These are exploratory demonstrations on known questions. They do not establish a safe limit for a new task.

- **Soul** answered all three at 1,280 bytes and none at 1,024. The 1,280-byte runs consumed 1,476 input tokens across the set. The 4,096-byte reference consumed 3,375.
- **Mind and Voice** needed 3,584 bytes together for all three combined answers with Mind leading (2,878 input tokens). With Voice leading the smallest tested success was 8,192 bytes (5,388 input tokens). At 3,584 this order missed two questions. The lead alone never delivered both tools. The comparison includes the consequences of order on allocation, selection and handoff.

Choose a different trial and export it. In the configured operator directory, include the original limit and one to seven other limits, in bytes. For an 8,192-byte trial the following first previews cost and then runs it.

```sh
./forge-run trial.json --limits 2048,3072,4096,6144,8192 --names
./forge-run trial.json --limits 2048,3072,4096,6144,8192 --names --run --output series.json
```

Omit `--names` for general evidence. The menu can also use `--nodes` for ID-first tools. The per-member ceiling stays fixed. Raising the total does not raise an individual's limit. The runner charges handoff bytes in both directions, removes identical requests before dispatch, reuses exact local observations and will not replace a result. Keep the original trial. Open it again under **Local model** and choose **Read model result** for the series. Exporting a tested limit gives a new trial. Using it changes the working trial and leaves saved builds alone.

The [grader](../tools/journeys/chakra-sweep.js) checks each observation and reconstructs the choices. The [bundled trials and observations](../tools/journeys/chakra-sweeps.json) include no private journal. A failed allocation on either side skips the whole comparison at that limit. A tie in total score can hide a lost answer. The reader compares task IDs as well as totals, reports every loss and gain, and recommends no reduction based on an empty baseline. It shows the least input among fully correct valid runs, breaking ties on output tokens then bytes. If no limit passes everything, it separately identifies options that keep every original success. Scores apply to these reader versions and exact questions. Test on fresh questions before choosing defaults.

```js
const {spec,sweep} = await hapaForge.recording('limits-pair')
const plan = await hapaForge.seriesPlan(spec, sweep.limits, sweep.decoder, sweep.focus)
const comparison = await hapaForge.series(spec, sweep)
console.table(comparison.sides[0].combined.byCap)
```

The file command `node tools/forge-run.cjs check trial.json series.json` returns the same comparison. A matching digest binds data to the trial. It does not attest to the file's author or the machine that ran it.


## What if the lead must use two sources?

Open `#forge/lab?council=new-4096` in the built map. This experiment changes the final token choices. It does not change who can read a source. The lead can decline or select two distinct tools that can be traced to different team members. The solo control still allows one selection. The alternative reader can finish after one name. Combining both members’ selections after the fact is a third, separately labeled result.

The [frozen comparison](../tools/forge-council.cjs) checked the same prompts, input token counts, partner choices and source delivery for each side. Each reader covered 94 requests and 182 calls. Thirty baseline requests reused existing results. The two directions of a question share a task and are correlated. The eight new pairs use 16 tools that had no prior answer position in the checked development suites. The [full results](../tools/journeys/chakra-council-results.json) contain the exact choices, including failed attempts.

| Group | Attempts | Both facts reached lead | Lead exact | Combined exact | Two-source exact | Two-source declines | Wrong two-source answers |
|---|---:|---:|---:|---:|---:|---:|---:|
| Six solo controls at 1,536 B | 6 | 6 single | 6 | 6 | 6 | 0 | 0 |
| Earlier pairs at 4,096 B | 12 | 9 | 0 | 7 | 9 | 0 | 3 |
| Earlier pairs at 8,192 B | 12 | 9 | 0 | 8 | 9 | 0 | 3 |
| New pairs at 4,096 B | 16 | 14 | 0 | 10 | 13 | 2 | 1 |
| New pairs at 8,192 B | 16 | 13 | 0 | 10 | 11 | 0 | 5 |
| Empty partner at 8,192 B | 16 | 0 | 0 | 0 | 0 | 16 | 0 |
| Unrelated partner at 8,192 B | 16 | 0 | 0 | 0 | 0 | 2 | 14 |

Only declining is correct in the final two controls. With an empty partner the grammar cannot supply a pair. A partner with unrelated records is the more useful control. Fourteen plausible pairs were wrong there. Distinct sources can both be real and still fail to answer the question. The two-source rule stays optional. Use `./forge-run trial.json --council --run --output council.json` for an exact tool challenge. The replay examples show the same question both ways under normal, empty and wrong assignments. To reconstruct the study, prepare the batch once and use the same approved Harness interpreter and private folder as above.

```sh
node tools/forge-council.cjs prepare > "$work/council.json"
"$PYTHON" -I -B tools/chakra_choices.py --harness "$HARNESS" --journal "$work/choices.private.jsonl" "$work/council.json"
"$PYTHON" -I -B tools/chakra_council.py --harness "$HARNESS" --journal "$work/council.private.jsonl" "$work/council.json"
node tools/forge-council.cjs score "$work/choices.private.jsonl" "$work/council.private.jsonl"
```

## Can I compare answers when I don't know the answer key?

Open **Ask**. The [recorded tasks](../tools/field-examples.cjs) include questions about memory between games, audio creation, work history and recovering an interview. Each asks for useful steps and for what remains unknown. The model saw the task, published evidence and role boundaries. It never saw any review criteria, private records or grades.

The first three tasks have six final answers and four support calls per format. The same context packets were used under each set of instructions. Each partner could output up to 128 tokens and the final writer up to 288. The worker could pass the first two original records that fit from a partner's exact square-bracket citations. A cut-off response passed nothing. The last condition used different instructions and a [restricted selection](../tools/chakra_relay.py) for each partner, allowing one named record or an explicit decline. The lead still wrote freely. These simultaneous changes prevent attributing the result solely to the decoding rule.

| Tasks and method | Calls finished | Final answers finished | Finished leads with a recognized source | Records sent | Input tokens | Output tokens |
|---|---:|---:|---:|---:|---:|---:|
| [Original](../tools/journeys/chakra-field-original.json) | 0/10 | 0/6 | 0/6 | 0 | 8,021 | 2,240 |
| [Short paragraph](../tools/journeys/chakra-field-short.json) | 9/10 | 6/6 | 3/6 | 6 | 8,741 | 1,108 |
| [Citations first](../tools/journeys/chakra-field-examples.json) | 7/10 | 6/6 | 3/6 | 2 | 8,948 | 1,400 |
| [One original per partner](../tools/journeys/chakra-field-relay.json) | 10/10 | 6/6 | 5/6 | 2 | 8,460 | 1,078 |
| Three fresh tasks, citations first | 4/9 | 4/6 | 4/6 | 0 | 8,720 | 1,745 |
| Same fresh tasks, one record per partner | 7/9 | 4/6 | 3/6 | 2 | 8,349 | 1,295 |
| [Four follow-ups](../tools/journeys/chakra-field-rounds.json), one record per partner | 11/12 | 7/8 | 7/8 | 2 | 9,565 | 1,379 |

These are 70 recorded calls on ten distinct questions. The last three tasks in the six-question set were fresh for the first citation experiment. We had seen those responses before designing the one-record treatment. The four further questions use the same team settings on new tasks. Timing includes generation and prompt processing. Start-up and reused journal reads are separate. The trials are single observations under one pinned reader. New observations can differ even at low temperature.

**What went wrong.** A partner gave the lead a song catalog when the missing step was a visual comparison. An answer about memory cited a lookup field that was not a source. The longer research packet encouraged addition of overlapping activity counts. For that question the comparison is 528 human inputs tagged for knowledge research against 1,309 tagged for research across Soul. The skill breakdown is 523 requests, four demonstrations and one report. A brief description of a tool is no evidence it ran. The model's statements are preserved so the reader can judge them.

A finished call reached the end of the response within its limit. A recognized reference means that at least one literal source ID was in the supplied evidence. This remains true if the writer also invented another citation. The workshop highlights those separately. A correct link cannot establish that the surrounding sentence follows. Human quality scores remain unset until a reviewer supplies them.

To reproduce a condition, pick `initial`, `short`, `all` (citations first), `relay` or `rounds`. Run one bounded worker at a time. The file lock refuses simultaneous writers. The last two conditions use the relay worker and a separate journal.

```sh
group=relay
worker=chakra_relay
journal="$work/relay.private.jsonl"
# For initial, short or all use worker=chakra_field and a field.private.jsonl journal.
node tools/field-examples.cjs prepare "$group" > "$work/$group.batch.json"
"$PYTHON" -I -B "tools/$worker.py" --harness "$HARNESS" --journal "$journal" --check "$work/$group.batch.json"
"$PYTHON" -I -B "tools/$worker.py" --harness "$HARNESS" --journal "$journal" "$work/$group.batch.json"
node tools/field-examples.cjs score "$journal" "$group"
```

Use the installed operator for individual questions. Human and agent procedures, including how to judge a response, are in [Avatar Forge](CHAKRA_FORGE.md).

## Run inside the private desktop session

This is optional. The regular map and its recorded examples work without installing a model. The desktop session uses exactly the map’s generated HTML, one disposable Chromium profile, the pinned Harness runner, and the local operator configuration described above. There is no listening server. The launcher's temporary `forge.invalid` origin serves the page and its integrity-checked data blocks from the checkout while the browser is offline. No opened web page can connect to the runner. The session stays within the Forge. External links and other atlas pages remain available from the ordinary map separately.

The operator sets `NODE_PATH` for a trusted installation of `playwright-core` and `CHROME_BIN` for its matching Chromium. Use a headed browser for the interactive command and an installed headless shell for the smoke check.

```sh
node tools/forge-desk.cjs --profile "$profile" --check
node tools/forge-desk.cjs --profile "$profile"
```

The first command checks configuration only. In the window, choose **Ask → Use map evidence → Run on this computer**. For a scored task choose **Trials → Local model**, select the evidence menu, then run. Check **What each member will read** on the question screen before using a sensitive prompt. Only enter a question that may be retained locally. All private files belong outside Git. That path uses published map context. The [authorized owner reader](CHAKRA_OWNER.md#run-a-question-on-local-originals) is optional and is available only with the additional profile. The desk cannot change the registration.

To enable private questions, include the following flags on a configured machine.

```sh
node tools/forge-desk.cjs --profile "$profile" --memory-profile "$ownerProfile" \
  --memory-python "$ownerPython" --private-questions --check
node tools/forge-desk.cjs --profile "$profile" --memory-profile "$ownerProfile" \
  --memory-python "$ownerPython" --private-questions
```

Choose **Use Second Brain** inside that session to retrieve originals. This operation runs a separate read-only worker, with up to six model calls, 3–128 KiB per member, up to 384 KiB per side and a 10,000 input token check for each model call. No private answers or sources enter the map journal. The reading is transient. The browser blocks network access. It intercepts single-use, short-lived display addresses under `reading.invalid` for a separate sandboxed frame. The map cannot read the body. Operator controls and the session end still apply.

For **Use map evidence** and the scored trials, the following rules apply.

- One gesture per job, one job at a time, eight jobs in a 45-minute session. Each job allows up to eight calls, 64 KiB per side, and six minutes plus a short shutdown grace period. Review questions and larger trials can still be exported. Start the batch runner separately for a larger study.
- Close the panel or use **Stop** to cancel. Close the window to end the session. An operator's `STOP` file takes precedence. Completed requests stay in the locked journal and are verified before reuse. A result labeled reused is the original observation, including its original timing.
- Save your personal builds, teams and assessments before closing. The disposable profile does not retain them. Setups, successful results and exports are stored as owner-only files under `desk/` in the configured working directory. A saved setup and its matching result share a stem. Reopen the setup first and then its result. If interrupted, open the setup and run again. Move older files aside when the folder approaches 8 MiB. The journal lives in the working directory, separate from that limit.
- For a headless check run `node tools/check-forge-desk.cjs --profile "$profile"`. It opens and closes one offline session, checks impersonation and synthetic-click rejection, and skips inference by default. Add `--measure` to run a reference question, reuse its result, compare a party against a solo reader, and stop the next job. A **This computer** result means this session checked the structured receipt. Model accuracy, judgment and provenance of separately imported files remain independent questions.

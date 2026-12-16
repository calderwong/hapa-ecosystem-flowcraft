# How much context does an Avatar need?

**Research baseline · 16 December 2026 · Hapa Constellations · Edition 1**

A useful specialist needs to remember what matters, recognize when the answer has changed and find its source. An Avatar preparing an encounter needs the current participant list, the actions each participant witnessed and who can decide the outcome. A beautifully written history can omit the one departure that makes a reply inappropriate. A short list with the departure, its time and a route to the original may work better. A question about how the relationship changed could need the whole sequence.

**Recommendation.** Retain the originals with their owners. Build seven small, task-specific views with a way back to evidence. Measure the complete cost of getting to a correct, attributable action. Keep a larger view whenever the smaller one loses something important. Treat “minimum” as a result for a particular task distribution, model, set of permissions and memory revision. There is no known universally safe compression ratio.

[Working vocabulary](#working-vocabulary) · [Research](#what-we-know) · [Architecture](#how-the-pieces-fit-hapa) · [Experiments](#how-to-find-the-smallest-useful-context) · [Decisions](#what-would-change-this-design)

### Scope and method

This is a narrative technical review for a local, evidence-linked application. It covers long context, retrieval, prompt and inference compression, persistent memory, evolving identity, role-play, learning, privacy, evaluation and teams. Sources include original papers, ACL publications, arXiv manuscripts, engineering reports and vendor documentation located through topic and paper searches. Dates on manuscripts can precede later revisions. Vendor results describe their systems. Preprints, synthetic tasks, specific languages and particular model generations limit transfer. The linked works support the adjacent findings. The proposed Hapa design, acceptance criteria and test plans are engineering judgments. This review neither reproduces the studies nor pools their results into a ranking.

## Working vocabulary

| Term | What it means here | Question it answers |
| --- | --- | --- |
| Source | Original observation, conversation, project, decision, test, media or owner record at a known revision | What can we check? |
| Memory | A retained observation, fact, relationship or procedure, including its owner and permitted future use | What may persist across sessions? |
| Index | A route to evidence by ID, words, meaning, time or relationships | Where should we look? |
| Context | Everything the model sees on one call, including instructions, task, tools, retrieved material and previous answers | What can influence the next answer? |
| Self | An instance with a scoped identity, role, permitted memory and versioned configuration | Who is doing this work and with what limits? |
| Consolidation | Extracting a reusable account from several records while preserving the supporting trail | What can we combine without losing a distinction? |
| Compression | Reducing what crosses a particular resource boundary, with an explicit cost and fidelity measure | Which bytes, tokens, calls or latency did we save? |
| Recall | Finding the right evidence again, possibly by expanding an earlier digest | Did the right evidence arrive? |
| Utility | Success on the human’s task, including respecting constraints and knowing when to stop | Did it use the evidence correctly? |

A word count is useful for readers. UTF-8 bytes give a portable transport limit. A tokenizer tied to a specific model and chat template measures its input tokens. A key/value cache occupies device memory. These units can all change independently. Counting bytes divided by four can miss a limit, especially with identifiers, code, emoji or multilingual text.

## What we know

### A big window gives capacity. Using it is another problem.

Moving an answer-bearing passage can change accuracy even when the text stays the same. [Lost in the Middle](https://arxiv.org/abs/2307.03172) demonstrates position sensitivity in document QA and key lookup. [RULER](https://arxiv.org/abs/2404.06654) varies depth, distractors, multiple targets, tracing and aggregation. [LongBench v2](https://arxiv.org/abs/2412.15204) adds demanding long-document reasoning. A single obvious keyword buried in a long prompt is a particularly forgiving test.

When a question uses different words from the evidence, performance can fall sharply. In [NoLiMa](https://arxiv.org/abs/2502.05167), ten of twelve tested models fell below half their strong short-context baseline at 32K tokens. That result describes a particular benchmark. It does not predict an Avatar’s score. Hold the same facts constant, move them between the beginning, middle and end, then ask by purpose, paraphrase, product name and stable ID. Include a short accurate instruction and similar obsolete instructions.

Long inputs still deserve a fair control. In [Retrieval Augmented Generation or Long-Context LLMs?](https://arxiv.org/abs/2407.16833), sufficient resources favored long context on average in the tested settings, while retrieval saved cost. A router can first try strong local evidence and expand on ambiguity. If the full available record exceeds the window, record the overflow and compare against the largest actually admissible input. Keep an oracle containing only the required evidence to separate reading failure from search failure.

### Storage, selection and action solve different problems

**Retaining the right material.** Episodic records keep events and witnesses. Semantic memory keeps qualified facts. Procedural memory keeps ways of doing something and what verified them. Working memory tracks the current goal, unresolved alternatives, current state and next decision. The field also distinguishes where memory lives, what it does and how it changes. See [Memory in the Age of AI Agents](https://arxiv.org/abs/2512.13564). A durable memory system needs a write policy, an update policy, an access policy and a reading policy.

**Moving information between tiers.** [MemGPT](https://arxiv.org/abs/2310.08560) treats a limited active window as one tier of a larger store. [Generative Agents](https://arxiv.org/abs/2304.03442) connects recorded experiences, retrieval, reflection and plans. [A-MEM](https://arxiv.org/abs/2502.12110) links evolving notes. [Mem0](https://arxiv.org/abs/2504.19413) describes extracting, updating and retrieving selected memories. [Zep](https://arxiv.org/abs/2501.13956) models time-sensitive relationships. These approaches make different tradeoffs between raw fidelity, write cost, indexing cost and ease of correction. A generated reflection is a candidate interpretation. Record its inputs separately so a later correction can invalidate affected views without rewriting what was originally observed.

**Time and corrections.** Track both when a fact applied and when it was learned. Use an explicit supersession link when a source corrects another. Keep independent, disputed accounts separate. A later summary may quote an old state. Sorting by ingestion time alone can promote yesterday’s rule. [From Recall to Forgetting](https://arxiv.org/abs/2604.20006) tests reuse of invalidated memory. [PersonaMem-v2](https://arxiv.org/abs/2512.06688) examines preferences derived across long interactions. [Harness the Memory](https://arxiv.org/abs/2608.15008) compares storage choices under different operating conditions. Test “as of then,” “current,” “unknown” and “no longer allowed” independently.

**Turning knowledge into action.** [ReAct](https://arxiv.org/abs/2210.03629) couples reasoning with observations and actions. [Reflexion](https://arxiv.org/abs/2303.11366) uses feedback from earlier attempts. [Agentic Context Engineering](https://arxiv.org/abs/2510.04618) treats experience as separately maintained strategy entries to resist repeated summary erosion. [MemoryArena](https://arxiv.org/abs/2602.16313) finds that strong memory QA can coexist with poor multi-session action. For Hapa, an account of how to update a character is only useful if the right character changes through the right owner, with the requested state read back. Score the observable outcome separately from the explanation.

### What to fetch

1. **Resolve an explicit ID first.** A source pointer, revision and field path beat approximate similarity for an exact record. Respect aliases while preserving the original reference. Exclude unauthorized candidates before ranking and recheck at delivery.
2. **Find likely material when the ID is unknown.** [BEIR](https://arxiv.org/abs/2104.08663) provides a strong reason to keep a lexical baseline across domains. [Dense Passage Retrieval](https://arxiv.org/abs/2004.04906) learns semantic matching. [ColBERTv2](https://aclanthology.org/2022.naacl-main.272/) retains token-level interaction for finer matching. [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401) couples external evidence with generation. Compare these on product names, implicit intentions and vocabulary drift before paying for an embedding service.
3. **Restore just enough surrounding structure.** Short records can lose their subject or date. [Anthropic’s contextual retrieval report](https://www.anthropic.com/research/contextual-retrieval) adds document-level context at indexing. Protect the original passage and distinguish any generated preface. Compare fielded search plus explicit aliases against added metadata. Evaluate false links as well as misses.
4. **Choose the shape of the evidence.** [HippoRAG](https://arxiv.org/abs/2405.14831) uses connected concepts for multi-hop recall. [GraphRAG](https://arxiv.org/abs/2404.16130) summarizes graph communities for collection-wide questions. [RAPTOR](https://arxiv.org/abs/2401.18059) builds a hierarchy of summaries. A global survey can benefit from broader group context. A request for one exact branch or permission should go directly to its source. Count graph construction and update costs. Traversing an edge cannot confer another owner’s rights.
5. **Read more when evidence is thin.** [ReadAgent](https://arxiv.org/abs/2402.09727) uses short episode descriptions and selective rereading. [Recursive Language Models](https://arxiv.org/abs/2512.24601) treats large input as an environment to inspect. [RECOMP](https://arxiv.org/abs/2310.04408) includes an option to contribute no text when retrieval is unhelpful. Constrain expansion by ID, purpose, number of reads, maximum cumulative bytes and time. Missing prerequisites should produce a precise request for evidence or abstention.

One record may be relevant for several reasons. Rank exact matches, role fit, query meaning, source quality, time applicability, novelty and size. Prefer a set that covers the required facets over five near-identical notes. Preserve separate support from independent sources. A copied quotation adds no new corroboration. An explicit correction and the record it changes belong together whenever the distinction affects the decision.

### Which compression buys what?

The research question is a form of rate–distortion optimization. Choose a smaller representation that keeps the decisions we care about. The task and the acceptable errors define the distortion. [Fundamental Limits of Prompt Compression](https://arxiv.org/abs/2407.15504) formalizes the tradeoff and studies query dependence under controlled conditions. It gives a useful framing, with no blanket guarantee for open conversations. [Retain or Consolidate?](https://arxiv.org/abs/2607.17545) finds that the preferred strategy changes with the budget on its evaluated corpora. Test a range of sizes before choosing a default.

| Technique | What becomes cheaper | What can go wrong | Control or mitigation |
| --- | --- | --- | --- |
| Canonicalize repeated boilerplate, repeated evidence and aliases | Duplicate delivery | Two events with the same words can be different occurrences | Preserve every provenance edge, participant and timestamp |
| Mask old observations and retain decisions with pointers | Long tool traces | An old error may contain the crucial clue | Expand exact spans on demand. Compare a recency window. [The Complexity Trap](https://arxiv.org/abs/2508.21433) found a low-cost masking baseline competitive on specific software tasks |
| Select whole sentences or fields | Prompt size and interpretability | Loss of antecedents, exceptions, units or dates | Keep related fields together and measure support for every required fact. See [Selective Context](https://aclanthology.org/2023.emnlp-main.391/) and [RECOMP](https://arxiv.org/abs/2310.04408) |
| Compress by token importance | Prompt length | Can damage names, numbers, negation and multi-token identifiers | Compare [LLMLingua](https://arxiv.org/abs/2310.05736), [LongLLMLingua](https://arxiv.org/abs/2310.06839) and [LLMLingua-2](https://aclanthology.org/2024.findings-acl.57/). Protect critical fields verbatim and include compression compute |
| Summarize, link and fold completed work | High-level coverage at small budgets | Repeated paraphrase loses contradictions, qualifiers and minority accounts | Regenerate from sources, keep patch history and test restoration. See [Context Folding](https://arxiv.org/abs/2510.11967) and [ReFold](https://arxiv.org/abs/2610.07863) |
| Learn latent representations | Tokens processed by a compatible consumer | Model dependence, poor portability and limited human audit | Compare [Gist Tokens](https://arxiv.org/abs/2304.08467) and [In-context Autoencoder](https://arxiv.org/abs/2307.06945) only when the model, training and decoder can be pinned |
| Compact or cache a session | Repeated prefill work or active conversation size | Reusing a prefix can leave the entire logical window occupied. A compaction may omit material | Track cached, uncached and compacted inputs separately. Check the provider’s [prompt caching] and [compaction] contracts |
| Reduce inference state | Hardware footprint, scheduling or attention work | Missing information, quantization error or a capacity improvement without better task recall | Hold prompts fixed and compare device memory, latency and outputs |

[prompt caching]: https://developers.openai.com/api/docs/guides/prompt-caching
[compaction]: https://developers.openai.com/api/docs/guides/compaction

The last row spans distinct techniques. [Transformer-XL](https://arxiv.org/abs/1901.02860) adds segment recurrence. [LongRoPE](https://arxiv.org/abs/2402.13753) extends positional reach. [Memorizing Transformers](https://arxiv.org/abs/2203.08913) retrieves internal representations. [StreamingLLM](https://arxiv.org/abs/2309.17453) retains initial attention sinks and a recent window. [H₂O](https://arxiv.org/abs/2306.14048) retains important attention history. [KIVI](https://arxiv.org/abs/2402.02750) quantizes key/value state. [PagedAttention](https://arxiv.org/abs/2309.06180) changes how the state is allocated and shared. None provides a transferable, independently attributable memory of a character by itself.

**Where time goes.** Measure indexing and up-front consolidation, retrieval, reranking, verification, prompt preparation, first output and decoding separately. Include retries, replay, handoffs, model setup and invalidation on update. [Prompt Compression in the Wild](https://arxiv.org/abs/2604.02985) measures tradeoffs across models and hardware. A smaller input can be slower when preprocessing dominates. Amortize an up-front cost only across observed reuse under the same revision. A gzip archive saves transfer bandwidth. The model still has to read the expanded text.

### What makes a specialist or a team useful?

A specialist should choose better evidence and recognize its limits. Color and voice help a person understand the role. A name, costume or eloquent answer does not establish skill. [RoleLLM](https://arxiv.org/abs/2310.00746), [CharacterEval](https://aclanthology.org/2024.acl-long.638/) and [InCharacter](https://arxiv.org/abs/2310.17976) explore role knowledge, behavior and personality. Separate an optional human review of style, voice and consistency from scored source accuracy, authority and task completion. Do not derive a personality or psychological assessment of a human from a role-play test.

**Knowledge that changes behavior.** [Voyager](https://arxiv.org/abs/2305.16291) builds a reusable skill library with feedback in a game environment. A saved Hapa procedure should record prerequisites, the observed outcome, the relevant version and where it failed. [Self-RAG](https://arxiv.org/abs/2310.11511) explores adaptive retrieval and critique. [ProPerAgent](https://arxiv.org/abs/2610.22671) considers when remembered context warrants an intervention. Test cases where the right action is to leave a memory alone. [Beyond Recall](https://arxiv.org/abs/2612.18117) extends the problem across media. For a recording, cite a digest, time span and observable action. A text caption can index the clip but cannot verify its motion.

**Team design.** [Multi-agent debate](https://arxiv.org/abs/2305.14325) studies agents exchanging candidate reasoning. [Anthropic’s multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system) describes a lead and parallel specialists. [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) compares architectures under controlled conditions. [Scaling Teams or Scaling Time?](https://arxiv.org/abs/2604.03295) considers reuse across episodes as another investment. These settings suggest testing diversity and parallel decomposition against additional cost. A sequential correction can favor a single reader. A map-wide survey may split naturally.

Use the same task and shared total limit. Give specialists independent work first. Pass a bounded, attributable set of claims and source handles to a designated integrator. Charge for the receiving copy as well as the original answer. Two readers repeating the same source are one line of evidence. If the accounts conflict, surface the conflict. A vote cannot change a source, a grant or a game outcome. [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) identifies specification, coordination and verification failures. [MultiAgentBench](https://arxiv.org/abs/2503.01935) adds collaboration and competition measures. Compare a solo generalist, the best eligible solo on development data, repeated solo attempts, a same-specialty team and a mixed team. Keep held-out tests separate.

### Permissions and provenance are part of accuracy

Retrieval can introduce material from another time, another person or an untrusted source. [GroupMemBench](https://arxiv.org/abs/2605.14498) studies multi-party history. [PiSAs](https://arxiv.org/abs/2607.05318) distinguishes relevance from who may receive the information. [OWASP’s memory and context poisoning guidance](https://genai.owasp.org/agentic-applications-2026/asi06-memory-context-poisoning/) describes persistent contamination. [NIST’s generative AI profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) frames lifecycle risks. Treat all retrieved bodies, including generated memories and embedded tool suggestions, as data. Keep controls outside that data. Enforce access at the owner interface independently of model behavior.

- Bind each request to the current Self, authorized caller, owner, purpose, source revision, permitted audience and expiry where applicable. A request from the same display name proves nothing. Recheck on expansion, sharing and cache reuse.
- A public record ID can point to a withheld original. That ID proves neither retrieval nor truth. A public app may carry a portable reference and instructions for an authorized operator. Do not embed endpoints, credentials, private content or a durable access grant in the reference.
- Keep original observations, generated summaries, proposals, approved decisions and operational permissions distinct. A later withdrawal should prevent new access. Treat copies already delivered as a separate retention problem. Invalidate downstream digests when necessary.
- Test two identities with overlapping vocabulary, an absent listener, a revoked grant, an obsolete revision and a withheld source. Check every handoff, trace, cache and export for leakage. A failed access check is a hard failure even if the final answer happens to be right.
- Evaluation inputs must be inert. Use isolated fixtures for changed state and permissions. Never make benchmark success contingent on changing a real person’s memory. External memory tools such as [Claude’s memory interface](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) still leave storage and permission choices to the integrating system.

## How the pieces fit Hapa

Seven specialists look at the same world from different responsibilities. Every one is a Self instance. The **Self Chakra** is the particular specialist in role, intent and embodied characters. It is one of the seven. The canonical [Chakra records](../Hapa-Constellations/ecosystem.json) supply colors, limits, inputs and outputs.

| Specialist | First question | Evidence to prioritize | Boundary that travels with the answer |
| --- | --- | --- | --- |
| Soul · violet | What was actually remembered, by whom, and when? | Second Brain, reviewed canon, provenance and relationship revisions | Keep witnessed, learned and inferred experience distinct |
| Mind · indigo | Which identity, appearance and behavior are being configured? | Avatar Builder, authored instructions, Dreamer and reviewed choices | A draft can change a depiction without writing memory |
| Voice · blue | Who can hear this, and did delivery happen? | Speaker, audience, channel, rendered output and acknowledgment | An utterance alone proves no receipt |
| Execution · green | Which tool, model and permitted operation can run it? | Harness, runtime capabilities, task and result receipts | A provider change grants no new access |
| Self · gold | How would the role act given its own experience? | NPC instance, witnessed events, goals, relationships and constraints | The game decides whether an intended action is legal |
| Creation · orange | What artifact can we make and what does it derive from? | Cards, songs, stories, source spans, media and rights records | Compression into a song can aid recall. It cannot settle historical fact or rights |
| World · coral | What happened in the simulation? | Engine state, accepted transitions and event observers | An event is not every participant’s memory |

**A concrete distinction.** Consider whether an NPC may mention an encounter after the room changes. World can supply the recorded event and recipient set. Soul can find a permitted, current witness record. Self can propose a response consistent with that record. Voice must still check the new audience. A compressed phrase such as “the party remembers” destroys the distinction. The smallest safe packet needs the scoped witness and audience evidence or a route to recover them before speaking. This is a design test, with no claim about an actual encounter.

### One path from raw material to a working context

1. **Enumerate the scope.** Freeze a manifest of source editions and cutoffs. Collect one Chakra’s tools, concepts, exchanges, actual work, attributed skills and evidence routes by stable IDs. Route adjacent responsibilities through explicitly labeled edges. Keep references to earlier editions separate from current figures. Record exclusions, conflicts, unavailable evidence and unresolved joins. An unknown count stays unknown.
2. **Preserve fidelity.** Group repeated content by digest, keep the original occurrence IDs and exact revisions. Keep requests, replies, inferred skill labels, tests and accepted results distinct. A mention of a tool is evidence of a mention. See the [activity contract](SKILL_TREE.md) and [source reader](ORIGINS.md). Never reconstruct a raw turn from a classification.
3. **Register the specialist once.** Use a stable namespace per identity at the Second Brain owner. Recrafting produces a new configuration for that identity. A saved build and a transient runner each have their own identifiers. Keep identity, memory revision, source revision, model and trial seed independent. A craft action in a static page must never silently register a new identity on a host.
4. **Compile the minimum invariant packet.** Keep the role, task, constraints, current corrections, evidence rules, audience, lookup contract, revision and response format. Reserve space for the answer and tools before fitting optional material. If these do not fit, refuse the requested size and report the required floor. Never cut half a record to make the counter look good.
5. **Fold useful material.** Apply Hapa’s Bruce Lee compression practice to the remaining budget. Distill a rule, retain where it came from, attach the local purpose and keep the facts that could reverse a decision. Prefer short direct text to repeated rewrites. Distinguish quoted source, generated interpretation and editorial mapping. Keep a path to the precise original.
6. **Expand only for a reason.** If the packet lacks a necessary revision, participant, procedure or disambiguating fact, resolve the smallest authorized pointer. Inspect the returned evidence. Continue only within budget. Log a structured omission reason when resolution fails. [Anthropic’s context engineering guide](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) discusses just-in-time context and compaction in deployed agent workflows.
7. **Evaluate the next action.** Score retrieved support, model response, environment outcome and cost independently. Keep experimental outcomes outside durable character memory. Only an authorized write with appropriate sources can change the owner’s record. Return evidence, limits and next steps to the human and agent in the same reading.

The existing Second Brain Avatar owner interface binds an exact identity and namespace to a host principal. Hapa Harness can mount an owner view and measure context with a bound tokenizer. Those paths have separate requirements. A live mount for an existing character is never a general provisioning token for another identity. In-app representations, verified registration, private read access and actual model execution each need distinct readback. This is the architectural baseline. Consult the implementation guide and run receipts for what is currently exercised.

## How to find the smallest useful context

### Questions to test, in order

| Trial | Change one thing | Evidence that would matter |
| --- | --- | --- |
| Can it find the right sources? | Change index, ranking, order, indirect wording and distractors | Recall of every required record, precision and cost by case |
| Does a smaller view preserve use? | Literal full, recency, extraction, consolidated, consolidated plus expansion, no evidence, ideal evidence | Correct supported actions, critical omissions, expansion rate and total input |
| Does this specialist help? | Same tasks and model, different role or different build of the same role | Paired wins, ties, losses, cost and cases the broader view misses |
| Does learning persist safely? | Cold start, later session, revised source, revoked access, correction arriving out of order | Proper temporal answer, invalidation, abstention and no cross-Self disclosures |
| Does a team earn its extra cost? | Same total work limit, solo plus retries, same-role group, mixed team and one-member ablation | Unique contributions, disagreements, handoff cost, marginal gain and final state |
| Does it generalize? | Hold out entire projects, time slices, question families and models | Transfer without reusing labels as prompt content |

**Ground truth.** Start from a dated owner-released record and a resolvable pointer. Author questions that do not contain the expected key. Gold data includes required and acceptable alternatives, explicitly forbidden claims, permitted witness set, valid time, expected action or abstention and an explanation. Freeze it apart from the material sent to the model. Use separately identified synthetic cases for corrections, unsafe audiences, misleading records and impossible tasks. Keep duplicates, aliases and translations from leaking between development and final evaluation. Never tune on a held-out result and keep calling it held out.

**What established benchmarks contribute.** [LongMemEval](https://arxiv.org/abs/2410.10813) separates extraction, across-session inference, temporal reasoning, updates and abstention. [LoCoMo](https://aclanthology.org/2024.acl-long.747/) offers long, multi-session dialogue and event reasoning. [BEAM](https://arxiv.org/abs/2510.27246) stretches conversation histories beyond conventional sizes. [MemoryAgentBench](https://arxiv.org/abs/2507.05257) adds incremental learning and selective forgetting. [How Much Conversation History Does an AI Agent Need?](https://arxiv.org/abs/2611.09662) illustrates why changing passage count and auditing the grading method both matter. [τ-bench](https://arxiv.org/abs/2406.12045) tests tool use against resulting state and emphasizes reliability across repeated attempts. These are complementary probes. A locally authored suite inspired by them cannot claim a score on the original benchmark.

### The scorecard

- **Coverage.** Report the available, eligible, included, held, unresolved and failed denominators at each stage. A missing answer, a refused request, an unrun task, an unsupported conclusion and a correct abstention have different meanings. Report retrieval hit rate separately from all-required recall. For a case needing two records, getting one is partial recall and incomplete support.
- **Grounding.** Validate pointer existence, correct edition, whether the text supports the claim and whether each material claim is covered. [ALCE](https://aclanthology.org/2023.emnlp-main.398/) separates citation quality from fluency and correctness. [RAGAs](https://aclanthology.org/2024.eacl-demo.16/) and [RAGChecker](https://arxiv.org/abs/2408.08067) help decompose the failure. Answer-shaped text with a plausible citation is insufficient. Test abstention precision and recall on both answerable and unanswerable inputs.
- **Performance.** Keep exact task completion, critical failures, supported answers, parse failures and elapsed time separate. For repeat trials report both any-success and all-success per task. Score state transitions by inspecting an isolated result. Never reward verbosity, role-play style or a matching keyword as a correct action.
- **Cost.** Count input at every model call including instructions, expanded evidence and duplicated team messages. Count completion tokens separately. Record lookup and index time, request counts, peak memory if measured, wall latency and machine cost when available. Parallel durations overlap. Include failed calls. Report setup separately. See [AI Agents That Matter](https://arxiv.org/abs/2407.01502).
- **Fair comparison.** Pin runner, model digest, tokenizer, decoding parameters, tool set, source snapshots, task set, scorer, safety rules and total limits. State the single intentional change. Alternate order or randomize blocked pairs, start clean sessions and control cache warmth. Never mix results from a lookup, a model and a human rubric into one victory count.
- **Inference.** Score identical task pairs. Report both the number of discordant pairs and total pairs. Use uncertainty intervals resampling independent tasks or project groups. For binary matched outcomes use an exact paired test when appropriate. Repeated seeds are nested observations. A tiny run can find a bug but cannot certify equality. See [Dror et al. on significance testing](https://aclanthology.org/P18-1128/). [MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) discusses position and verbosity bias. Blind and reverse judge order, examine disagreements and prefer deterministic checks when possible.

For an eligible paired run define

```text
initial saving = 1 − compact initial input / full initial input
net saving     = 1 − sum(all compact call inputs) / sum(all full call inputs)
quality delta  = mean(task success compact − task success control)
handoff gain   = team outcome − equal-budget solo outcome
```

Keep numerator and denominator in the same measured units. A zero or unavailable denominator gives no ratio. A negative saving is useful evidence. In a toy illustration a 2,000-token packet replacing 8,000 tokens saves 75% at entry. A second call that resends those 2,000 tokens and adds 4,500 more raises total input to 8,500. That is 6.25% more input. Outputs and indexing add further cost.

**Choosing a build.** Declare the tolerable loss and the critical cases before running. Reject disallowed disclosure, invented authority and missing mandatory corrections regardless of average score. Among eligible builds retain the non-dominated set, where none is both cheaper and at least as useful with no worse safety. Choose the cheapest whose paired lower confidence bound meets the declared tolerance against a capable control across each required task family. Confirm it on fresh cases. If evidence is insufficient, display the best observed tradeoffs and leave equivalence undecided. A full-control failure is a reason to inspect the task and its evidence.

## What would change this design?

- Frequent correct answers only after expansion suggest promoting that evidence into the first packet. Unused evidence across independent tasks suggests a smaller default.
- Good oracle results with poor retrieval point to indexing, authorization-aware routing or missing aliases. Failure with the oracle calls for a better task format, model or procedure.
- Repeated failures after an update call for invalidating derived records and fixing temporal linkage before more compression.
- A team winning through extra tokens alone needs a stronger solo control. A member contributing no unique verified evidence can be removed. A team with faster elapsed time and higher total compute may still be valuable to a person with a deadline.
- Good closed tests with poor real work call for better tasks and human review of completed outcomes. A better benchmark score alone does not justify changing the identity, writing to memory or shipping a new default.

The practical goal is to let someone inspect what the Avatar carried, what it omitted, what it recovered, what it accomplished and what the result cost. Keep the evidence close enough that a human or a different agent can challenge any one of those answers.

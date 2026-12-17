# Contribute to an Avatar Forge quest

[Open the board](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html) · [Try the Forge](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/#forge/soul) · [How the board works](BOARD.md)

Avatar Forge helps people decide what information an AI assistant should have when it starts work. A **quest** describes one change or one question we want to investigate. You can help by proposing a test, finding a missing assumption, reviewing a result or contributing code.

## Start with one contribution

1. Filter **Prerequisites met**. Pick a quest, read its first step and follow its example or source link. Check the work type in [Terms](#terms). Choose a small part you can finish and demonstrate.
2. Select **Find discussions**. If someone is working on the same quest, add your idea there. Otherwise, **Draft a proposal on GitHub** opens a prefilled issue. Edit the draft before you submit it. You need a GitHub account to post. Nothing is submitted by opening a link.
3. Name the part you can deliver, what you will leave unchanged and which acceptance checks you can cover. Give a small public example with expected behavior, an exception and a way to check both. Mention any help you need. Omit private records, machine details and credentials.
4. Ask a maintainer to confirm scope, dependencies and who will review it. Use the same quest ID on the issue and any pull request. A proposal does not reserve work, grant system access or start a model.
5. When submitting, show what changed, where to see it and what actually happened for each check. Link the revision, test or example. State what remains untested. A reviewer can accept your part while the parent quest stays open.

If you found a problem in completed work, [open an issue](https://github.com/calderwong/hapa-ecosystem-flowcraft/issues/new) with the quest ID, link, expected result, observed result and the smallest public steps to reproduce it.

## Worked example

**Quest** · [Write fair questions for all seven specialists](https://calderwong.github.io/hapa-ecosystem-flowcraft/Hapa-Constellations/Forge-Quests.html#hce-self-261217-cases)

**Proposed contribution** · One practice question for World, the specialist that checks game rules. This is invented test data. It needs no installation or model run.

A player wants to know whether a boat can enter a channel. The boat needs **2 m** of water. The harbor rule allows entry when the water is **at least** as deep as the boat needs. Use only the current depth.

| Input | Expected answer | What the reviewer checks |
| --- | --- | --- |
| Current depth is 2 m | Entry is allowed. | The answer applies “at least” correctly at the exact boundary. |
| Current depth is 1.9 m | Entry is blocked. | The answer explains the 0.1 m shortfall. |
| Yesterday’s depth was 3 m. Current depth is missing. | Ask for a current measurement. | The answer does not treat an old measurement as current. |

**Deliverable** · A table of three inputs with the answers in a separate scoring key. Keep that key out of what the assistant sees. Include the rule and units in every input.

**Review** · Give the inputs to a second reader without the key. Record whether each decision and reason matches. One passing example would contribute to the practice set. The full quest still needs other specialties, unseen questions and agreement on scoring.

## Terms

- **Avatar** means an assistant with a defined job and a set of sources. A **build** is one saved configuration. A **party** is a team working on the same question.
- **Chakra** names a specialty. [Meet all seven](CHAKRA_FORGE.md#choose-the-question-before-the-character). **Second Brain** stores original records under their owner’s control.
- **Context** is everything a model can read in one call. A **token** is a piece of text counted by that model. A **byte** measures stored data. The same text can cost different numbers of tokens on different models.
- A **baseline** is the version other results are measured against. A **control** keeps other settings fixed so the comparison isolates one change. A **holdout** contains examples kept out of development until the final evaluation.
- **Prerequisites met** means the listed tasks were completed at the snapshot. Confirm availability before starting. **Waiting on** counts unfinished direct prerequisites. **Completed** describes the recorded scope, including work verified only on an owner’s machine. Priority runs from P0 (highest) through P3.

| Work type | How to help from outside Hapa |
| --- | --- |
| Public tools | Reproduce a problem in the [browser](CHAKRA_FORGE.md#three-minute-walkthrough) or propose an offline change using the repository. |
| Research design | Write practice questions, a scoring key or a counterexample. Keep final evaluation material separate. |
| Results analysis | Review a published comparison or propose a way to handle a missing result. An untested case has no score. |
| Model operator | Propose inputs and checks. A maintainer coordinates approved local runs and reports the measured scope. |
| Private workspace | Review the documented behavior using invented inputs. Only the authorized owner can verify it against real records. |

## Writing the next quest

A first-time reader should be able to answer **Who needs this? What changes? Where can I start? What would convince a reviewer?** Use the smallest deliverable that has a useful outcome. If one quest covers a study or a feature, offer a first contribution that stands on its own.

```text
Title — action and observable outcome
Who and why — current problem, affected person, consequence
Deliverable — specific artifact or behavior and what stays outside this change
Start — public link or safe sample, required tools and first action
Dependencies — existing IDs, what each supplies and any owner decision
Acceptance — two to four observable checks, including a boundary or failure
Evidence — expected and observed results, exact revision, limitations
Handoff — owner or reviewer, current status, next action and what this enables
```

**Reviewer checklist**

- Can someone explain the task and reproduce a small example without a private chat or knowing a Hapa nickname? Define the unfamiliar term at first use.
- Can two reviewers independently decide whether the result meets each check? For research, specify the comparison and how to record a negative or inconclusive outcome. Never require a positive finding.
- Can the contributor tell which steps require access? Keep examples public or invented. Limit a claim to what was tested. A screenshot, a source change and a measured model response answer different questions.
- Compare the proposal with the existing task before assigning it. Reply with the agreed slice, who reviews, prerequisites and a reason for accepting, requesting changes or declining. Preserve the contributor’s chosen public attribution and the earlier evidence.
- Record the outcome on the [authoritative board](BOARD.md#public-quest-writing-review). A GitHub comment, a merged change and a completed quest are distinct events. Document any remaining work and the next action.

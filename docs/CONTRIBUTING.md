# Add a star or a concept to Hapa Constellations

[Start here](../README.md) · [Update a demo](DEMO_UPDATES.md) · [Find the board](BOARD.md) · [Agent instructions](../AGENTS.md)

A visitor should be able to explain **what the tool does, who uses it, what changes, and why that matters** after reading a single Card. Give them a next stop that answers a question the Card raises.

## Decide what belongs on the map

| Imagine someone says… | Place it here | Reason |
| --- | --- | --- |
| “Anvil checks a Card and helps repair a missing reference.” | A **node** has a star. | An identifiable tool owns an action with a result you can inspect. A service can qualify without a screen or public repository. |
| “A Hapa Card carries information between tools.” | A **role or concept** has a gold diamond. | Several tools play a part. The idea helps explain them. It has a page and a stable link but adds no node. |
| “Here’s a second checkout, an Avatar’s profile, a board or another recording.” | Attach the evidence to its owner. | A copy, instance, dependency or recording doesn't create another capability. Preserve prior links and earlier names. |
| “I found a repository. Does it do something different?” | Review the existing inventory. | Locate a manifest, deliberate Hapa contribution, working prototype or source that demonstrates a different action and result. Keep uncertainty visible. |

For example, Overwind is one node. Its database, cache and search index are dependencies. Avatar Builder is a tool. An Avatar you create with it is an instance. A new prototype with a similar name can be separate if its owner, action and result really differ.

**Start by searching** [the directory](../Hapa-Constellations/Directory.md) and the app's **Directory → Inventory**. Check earlier names, manifest IDs, numeric GitHub IDs, links and the nearest existing Card. A new name doesn't justify a new star. If two identities overlap, reconcile the existing record first. Never evade a collision by inventing a new slug.

## Try one change without editing the app

Use a terminal at the repository root. You need Python 3.9 or newer. The viewer itself needs only a browser. These commands don't contact services.

```sh
python3 -B tools/atlas.py check
python3 -B tools/atlas.py show anvil-node
python3 -B tools/atlas.py groups
python3 -B tools/atlas.py preview docs/examples/first-contribution.json
```

Open the relative path returned as `data.open`. The hidden `.atlas-work` folder contains a disposable preview. The app displays a yellow **Practice** label. The [two examples](examples/first-contribution.json) are invented.

1. Select **Soul** or open **Directory** and search for **Tide Log**. Open its star. Read how the crew compares two water levels and learns that the water reached the steps.
2. In **Roles**, open **Gauge reader**. Follow **Explore next** back to **Tide Log**. The role identifies who witnessed the measurement. The notebook is what compares it.
3. Compare `data.counts` and `data.proposed`. Expect **one extra node, one extra role, no extra demos and no new data exchange**. Both receive a Card. Neither changes the historical tasks.

The original stays in `Hapa-Constellations`. The tool keeps one preview at a time, with a 76 MiB ceiling. The same input reuses it. To work on a different edit, first close the preview and move just its named `preview-…` folder to the Trash or to your approved scratch area. Keep any real evidence outside that folder. Practice cannot be applied.

## Write a real Card

Make your change on a clean named branch of the same repository that contains the playable edition. For Hapa-managed work, [record the task](BOARD.md) and use the owner's Git lane check before editing. Don't run the historical fleet collectors.

```sh
mkdir -p .atlas-work
cp docs/examples/first-contribution.json .atlas-work/change.json
python3 -B tools/atlas.py check
```

Edit `.atlas-work/change.json`. Set `example` to `false`. Copy `data.base` from the check into `base`. Enter an attributable editor label. Keep the object matching your change in `changes`, remove the other one and replace **all** fictional values. A role may point to a node earlier in the same file. Each edit targets an existing visible neighbor or one already added.

| Field | What to put there |
| --- | --- |
| `op` and `id` | `add-node` with a short lower-case ID, or `add-role` with a `role-` ID. Use hyphens. Preserve the ID for the life of the link, even after a rename. |
| `name`, `summary` | A short public-facing name and one plain sentence. Name the user, the object and the action. Aim for two lines at Card size. |
| `group` | One key from the table below. The editor derives the Chakra. |
| `question` and `why` | A question the reader might really have, and the decision this tool helps them make. Avoid repeating the summary. |
| `before` and `after` | A short, clearly illustrative example with the same subject on both sides. A visitor should see exactly what changed. |
| `labels` | Two distinct phrases of at most 19 characters each for the small illustration. |
| `next` and `reason` | A real destination ID and why to visit it. It recommends another Card. It creates no API, observed edge or ownership transfer. |
| `evidence` and `source_revision` | Human-readable source locator such as the repository, path and section, and the exact 40-character commit or 64-character SHA-256 of the cited source. A role can cite a design decision. Never use an invented pin. |
| Nodes only | `manifest` is the stable source ID. `family` groups equivalent versions. `subtype` is `app`, `service`, `prototype`, `infrastructure` or `authoring-workflow`. In `distinct` explain the difference from the closest existing tool. |
| Optional `github` on nodes | Supply all three fields together, e.g. `{"id":"123456","slug":"example/illustration","visibility":"private"}` with real verified values replacing this example. Omit the entire object for a local-only tool. Never borrow a related repository. |

Use a reviewed, stable prototype identity if there is no registered manifest. With no trustworthy ID or independent capability evidence, leave a review note on the board. The editor checks structure and exact collisions. It cannot authenticate a source, establish permission or decide whether two workflows are meaningfully different.

### Which Chakra?

Choose the home of the main result. The **groups** command gives the live vocabulary and the question each group answers.

| Chakra | What the visitor wants to do | Group keys |
| --- | --- | --- |
| Soul · 7 | Remember an experience, check canon or find its source | `remember`, `canon`, `retrieve` |
| Mind · 6 | Define an identity, interpret a memory or reason about it | `identity`, `reflect`, `reason` |
| Voice · 5 | Speak, express or perform for someone | `converse`, `embody`, `show` |
| Execution · 4 | Coordinate work, run a service, check trust or find tools | `conduct`, `operate`, `trust`, `discover` |
| Self · 3 | Act as a character or exchange something in a session | `act`, `exchange` |
| Creation · 2 | Make a Card, song, model, video or explanation | `compose`, `model`, `produce`, `present` |
| World · 1 | Play a game, run its rules or explore a world | `play`, `explore` |

A song editor belongs in Creation. A tool that performs a song to an audience belongs in Voice. The song itself can travel between them. It is evidence, never a third node.

## Preview, review, then apply

```sh
python3 -B tools/atlas.py plan .atlas-work/change.json
python3 -B tools/atlas.py preview .atlas-work/change.json
```

The plan reads and validates without writing. Preview builds the same change in a separate folder. Review the new Card at `#star/YOUR-ID`, the small hover preview, Chakra deck, neighboring link, directory filters, demo queue and return trip to the sky. Try a narrow screen and keyboard navigation. Have someone unfamiliar with the tool say what went in and what came out. If they cannot, revise the example.

**Only in the clean contributor checkout**, copy the entire `data.candidate` digest from the reviewed preview. Replace the placeholder below.

```sh
python3 -B tools/atlas.py apply .atlas-work/change.json --reviewed YOUR_CANDIDATE_DIGEST
python3 -B tools/atlas.py check
python3 -B tools/test_atlas.py
git diff --stat
```

The command rechecks the base and the preview. It updates the embedded map, `ecosystem.json`, visitor guide, directory, paired demo list and any new demo files. It records the prior edition and change identity in `editorialChanges`. It does not change chart inputs, start a recorder, create a live task, publish or modify another installation. If the base changed, review the new edition and reconcile your edit before updating its pin.

Stage only the files named in the result. Include a short explanation and the source revision in the commit. Verify the remote branch head after pushing to the existing repository and post that pin and the review result on the assigned task. Keep scratch files out of Git. To back out a committed change, revert that scoped commit on the same branch and check the app again. For an interrupted apply, see [recovery](HAPA_NODE.md#persistence-and-recovery).

## Changes that need separate review

- An **existing name or alias** must preserve the canonical route, media owner and older links. A new data exchange needs its own source, direction, status, limits and evidence. These require an editorial identity or relationship review, outside the additive command.
- Changing a **lead Card** also affects the [chapter](../tools/journeys/chapters.js), [introduction](../tools/journeys/introduction.js) and the visitor's first example. Verify all seven routes, the return to the original camera position and any affected music cues.
- A **new recording** has a separate decision. An infrastructure service can keep its illustrated Card indefinitely. Read [Update a demo](DEMO_UPDATES.md) before assigning a capture.

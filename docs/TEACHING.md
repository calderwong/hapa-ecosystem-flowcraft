# Hapa Protocol and Hapa Cards

**[Read the seven principles](../Hapa-Constellations/README.md#hapa-protocol-and-hapa-cards)** · **[Structured text](../tools/journeys/primer.json)**

Hapa is a family of apps for people and AI agents working together. Hapa Protocol is the set of agreements they use to choose work, keep the reasons behind decisions and share results between apps. A Hapa Card is a common format for something the apps can display and use.

Open `Hapa-Constellations/index.html` locally and choose **Protocol** or **Cards**. Each chapter explains a practice, why it matters and how Hapa applies it. On a phone, tap the chapter name to open the contents.

| Practice | What it asks people and agents to do |
| --- | --- |
| [Continuous Sharpening Loop](../Hapa-Constellations/index.html#protocol/sharpening) | Rank work by its likely contribution to the goal and reconsider that order when evidence or resources change. |
| [Bruce Lee’s Learning Loop](../Hapa-Constellations/index.html#protocol/memory) | Keep what helped, set aside what does not apply and add what the work taught you. Preserve the original. |
| [Three sequential passes](../Hapa-Constellations/index.html#protocol/passes) | Deliver a working version, compare alternatives, then refine the strongest one for others to use. |
| [Hapa Campfires](../Hapa-Constellations/index.html#protocol/campfires) | Keep the reasons behind decisions and open questions beside the work. |
| [Append-only, with attribution](../Hapa-Constellations/index.html#protocol/history) | Add corrections as linked entries so readers can check who did what and why. |
| [Hapa Cards](../Hapa-Constellations/index.html#cards) | Give a record a shared format so people and software can recognize and use it in different apps. |
| [Modular nodes and a shared design language](../Hapa-Constellations/index.html#protocol/nodes) | Build tools that work locally, can offer services to each other and support the same job through multiple interfaces. |

These principles describe how people and agents work together. The seven Chakras group tools on the map. The [node standard](HAPA_NODE.md) defines separate engineering requirements.

## Read the same material as an agent

Choose **Sources** for the complete JSON or **For agents & sources** inside a chapter for a smaller download. The [embedded text](../tools/journeys/primer.json) is also available to a local reader without launching a browser. Run from a repository checkout.

```sh
python3 -B tools/atlas.py primer
python3 -B tools/atlas.py primer nodes
```

The CLI returns the reading in `data`. The page’s local JavaScript interface returns the same object directly, as a new copy. The combined HTML also carries the text in `script#hapa-primer[type="application/json"]` for readers that do not execute JavaScript.

```js
window.hapaPrimer.read()
window.hapaPrimer.read('nodes')
```

Use `sharpening`, `memory`, `passes`, `campfires`, `history`, `cards` or `nodes` as a chapter ID. Each scoped response includes the selected text, examples and only the relevant source, Card and clip references. A request for an unknown chapter fails. The API is read-only and entirely inside the page. It does not open a port.

## Where the examples come from

- The opening preview comes from the map’s Hapa Versus recording. The memory chapter follows the documented Second Brain search and feedback process.
- The [Sequential Pass Protocol](../Hapa-Constellations/index.html#protocol/passes) defines the three passes. The Wiki’s own `CAMPFIRE.md` is the source for the four headings in the Campfire example.
- The history example links two revisions of the map renderer. The first introduced illustrated journeys. The second kept the same player when switching between a Card and the full detail view. The source notes include both Git revisions and file fingerprints.
- The illustrated RECORD Card uses the existing library entry, rule and artwork. Its source link gives the full name, identifier and Second Brain reference. Song Cards are explained as a design for carrying a lesson in music and words. The guide includes no reconstructed dialogue or invented lyrics.
- Catalog documents one Card search with three ways to use it. The diagram follows the Universal Hapa Card Plane documentation for how Overwind distributes revisions.
- The six film buttons open existing recordings. Each illustrates the action described in its caption. The source notes distinguish the recorded examples from the design goals.

## Update this reading

Start with [the shared text](../tools/journeys/primer.json). Assume a reader can land on any chapter without having seen the map. Define each unfamiliar word where it first matters. The opening `lead` states what the practice asks someone to do. The `why` paragraph names the alternative and the practical consequence. The `how` heading introduces the mechanism. Give every example a source, a purpose and the context needed to interpret the result. Avoid invented conversations, unlabeled hypotheticals and claims that a design works everywhere.

The current JSON schema is `hapa.constellations.primer/2`. It contains `lead`, `why`, `how` and the project sources for each chapter. The three pass definitions are in `stages`. The previous dialogue example has been retired from this reading. The separate story studies remain accessible through the map.

Use `primer.js` for the layout and interactions and `primer.css` for the visual treatment. Preserve the chapter IDs, order and direct links. On narrow and wide screens, read the opening before looking at any illustration. A newcomer should already be able to say what changes and why. The browser checks verify placement and parity. Editorial judgement is still needed to tell whether the explanation works.

Three 576-pixel display previews come from the existing Protocol Card illustrations for SHARPEN, RECORD and ALIGN. Keep the original PNGs with the Hapa front door. The `art` fields identify original and display digests. The previews are proportional JPEG encodings made with FFmpeg 8.1.1, Lanczos scale, quality 2 and 4:4:4 chroma. Changes to the source text or drawings require a matching reference update. The reader reuses existing movie files. An older bookmark ending in `#cards/words` now opens the Card definition.

When an example changes, check the actual new cut, title, owner, evidence and result before updating the matching `footage` entry. A stale digest causes the page to link to the app rather than present mismatched footage. Chapter source references must resolve, and the visitor text and JSON must agree. Keep both deliverables together through the existing `journeys.render` and `journeys.guide` steps. The owner installation and restoration procedure remains in the project handoff.

After composing the edition, the targeted offline checks from the repo root are

```sh
python3 -B tools/test_journeys.py
python3 -B tools/test_atlas.py
python3 -B tools/atlas.py check
node tools/check-protocol.cjs .
```

The last command uses a locally available Chromium and `playwright-core`. It checks the same HTML that people open, including keyboard operation, chapter jumps, the RECORD source link, reading order, clips, JSON downloads and reduced motion. Set `CHROME_BIN` and `NODE_PATH` if needed. No browser automation runs inside the shipped app.

# Hapa Protocol and Hapa Cards

**[Read the seven ideas](../Hapa-Constellations/README.md#hapa-protocol-and-hapa-cards)** · **[Structured text](../tools/journeys/primer.json)**

Hapa is designed to let a person or agent pick up another’s work and keep learning from it. The Protocol describes how people make decisions together. A Card gives a useful piece of that work a familiar, portable form. Nodes are the tools that can act on it.

Open `Hapa-Constellations/index.html` locally and choose **Protocol** or **Cards**. The two links lead into a single illustrated reading. Scroll in either direction or use the chapter names. On a phone, tap the chapter name to open the contents. Sources are optional. No answers, score, login or saved progress are involved.

| Idea | Local address | What it explains |
| --- | --- | --- |
| Continuous sharpening | [#protocol/sharpening](../Hapa-Constellations/index.html#protocol/sharpening) | Why a working preview can change the priority of the entire backlog |
| Bruce Lee’s learning loop | [#protocol/memory](../Hapa-Constellations/index.html#protocol/memory) | How useful evidence, discarded noise and a new contribution shape the next search |
| Three passes | [#protocol/passes](../Hapa-Constellations/index.html#protocol/passes) | When to favor speed, comparison or a memorable result |
| Campfires | [#protocol/campfires](../Hapa-Constellations/index.html#protocol/campfires) | How a note beside the work helps the next contributor |
| Attributed history | [#protocol/history](../Hapa-Constellations/index.html#protocol/history) | Why a correction needs the account it corrects |
| Hapa Cards | [#cards](../Hapa-Constellations/index.html#cards) | How a name, action, memory, source and revision can travel together |
| Modular nodes | [#protocol/nodes](../Hapa-Constellations/index.html#protocol/nodes) | How people, software and agents can use the same capability through different interfaces |

The seven ideas describe a philosophy. The seven Chakras group capabilities on the map. The [node standard](HAPA_NODE.md) addresses engineering requirements and evidence. There is no one-to-one mapping between these lists.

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

- The Hapa front door’s Protocol Card library supplies the verbs SHARPEN, CUT, BRANCH, TEACH, RECORD and ALIGN. The six records inform seven principles. The Campfire chapter uses the actual Worldbuilding Wiki guide. It describes the shared practice of handing off knowledge where people will need it.
- **[Behind the lyric](../Hapa-Constellations/index.html#cards/words)** contains original lines from the atlas’s fictional West Pier conversation. The Song Card plays the chorus of the existing instrumental score, from 8 to 16 seconds, with an edge fade. The lyric appears as text. The token counts describe three particular texts on the named model. The short note preserves conditions and source turns the lyric omits.
- The *Two Lights* illustration and the shared-service diagram are teaching examples. The reader creates no durable Card, production event, service connection or memory. The Catalog example traces one documented operation. Its use of “lantern” is illustrative.
- The six movie buttons open existing separate recordings in the same viewer as the star map. Their application IDs and clip digests come from the current atlas. A recording demonstrates its own action.
- [Sources and agent edition](../Hapa-Constellations/index.html#protocol/sources) lists owners and relative source paths at the revisions reviewed. A SHA-256 fingerprint identifies bytes for comparison. Source documents stay with their owners.

## Update this reading

Edit `tools/journeys/primer.json` for the prose and citations, `primer.js` for the layout and interactions and `primer.css` for the visual treatment. Keep the two entry points, sequence and stable IDs. Make the core explanation readable before opening anything. Use the source note for technical qualifications. Review the rendered example alongside its explanation.

Three 576-pixel display previews come from the existing Protocol Card illustrations for SHARPEN, RECORD and ALIGN. Keep the original PNGs with the Hapa front door. The `art` fields identify original and display digests. The previews are proportional JPEG encodings made with FFmpeg 8.1.1, Lanczos scale, quality 2 and 4:4:4 chroma. Changes to the source text or drawings require a matching reference update. The West Pier art is inline SVG. The reader uses the existing score and movie files.

When an example changes, check the actual new cut, title, owner, evidence and result before updating the matching `footage` entry. A stale digest causes the page to link to the app rather than present mismatched footage. Chapter source references must resolve, and the visitor text and JSON must agree. Keep both deliverables together through the existing `journeys.render` and `journeys.guide` steps. The owner installation and restoration procedure remains in the project handoff.

After composing the edition, the targeted offline checks from the repo root are

```sh
python3 -B tools/test_journeys.py
python3 -B tools/test_atlas.py
python3 -B tools/atlas.py check
node tools/check-protocol.cjs .
```

The last command uses a locally available Chromium and `playwright-core`. It checks the same HTML that people open, including keyboard operation, chapter jumps, a muted eight-second excerpt, clips, JSON downloads and reduced motion. Set `CHROME_BIN` and `NODE_PATH` if needed. No browser automation runs inside the shipped app.

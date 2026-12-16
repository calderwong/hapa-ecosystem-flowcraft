# Hapa design review · Calder’s character sheet · December 15, 2026

Codex reviewed the Living résumé in `Hapa-Constellations/index.html` against Hapa Design System 1.3 at `6f6ca90`. The local review date follows the editorial project. The Constellations task is `hce-chakra-skill-tree` and the Design Guild task is `hce-neoblade-character-depth`. [Visitor guide and agent examples](../SKILL_TREE.md) · [Earlier atlas review](2026-12-15-constellations.md)

## What a reader can learn

Start with the question “Where did building an interface and running software locally come together?” A reader can follow Interface design into Avatar Builder, see how often each activity occurred in requests naming it, look at a decision and watch the project in action. Equipping both skills shows the other projects that list the same combination. The three slots describe the reader’s question. Their order and contents can be shared with another person or agent.

## Scorecard

A covers identity and color, B the components and their sources, C motion, D usable controls and E the data and its limits. A score of 2 means met in this review, 1 means partial and 0 means missing. Each row describes an interface observed on this branch. These ratings do not establish node conformance, publication or human acceptance.

| Surface | A | B | C | D | E | Total | Grade | Evidence |
| --- | --: | --: | --: | --: | --: | --: | --- | --- |
| Tool dial before this change | 2 | 1 | 2 | 1 | 2 | 8 | B | `122c258`, `exhibits.js:112` and [earlier dial](../illuminated/activity.jpg) |
| Character sheet and seven summaries | 2 | 2 | 2 | 1 | 2 | 9 | A | [Portrait](../illuminated/character.jpg), `skill-sheet.js:132` and `:186` |
| Skill tree, comparison and work | 2 | 2 | 2 | 1 | 2 | 9 | A | [Dial](../illuminated/skill-tree.jpg), `skill-sheet.js:584`, `:717`, `:802` and `:985` |
| Project paths and decisions | 2 | 2 | 2 | 1 | 2 | 9 | A | [Branches](../illuminated/skill-paths.jpg), `skill-paths.js:158` and `:189`, `skill-paths.css:108` |
| Growth by month | 2 | 2 | 2 | 1 | 2 | 9 | A | [April](../illuminated/skill-growth.jpg), `talents.js:26`, `skill-sheet.js:1202` |
| Loadout and portable card | 2 | 2 | 2 | 1 | 2 | 9 | A | [Front](../illuminated/card-front.jpg) and [reverse](../illuminated/card-work.jpg), `skill-sheet.js:336` and `:1092`, `skill-card.js:115` and `:177` |

Short filenames refer to [tools/journeys](../../tools/journeys). The visual sources are `skill-sheet.css`, `skill-paths.css` and `skill-card.css`. The earlier character source is still visible by turning the portrait over.

## Findings and follow-through

- **P1 addressed on this branch.** The old dial led to name counts. A count alone cannot show what Calder did. The portrait now opens seven groups of actions and subjects. The World example keeps the 25 replies mentioning Island · Godot with that tool. Papa’s Island has its own entry, 20 requests and five leading skills. The [reader guide](../SKILL_TREE.md#read-the-timeline-and-the-work) explains how to examine both. See `skill-sheet.js:936` and `:1049`.
- **Search.** The original index only searched the résumé lists. A new result opens the tree with the same query. The person can still follow the original links or close the chooser without losing the query. A filled-field check caught dark text on a dark background. The input now uses the light interface color. Search results distinguish all exchanges for a skill from requests in one project. See [project results](../illuminated/skill-search.jpg), `character.css:43` and `skill-sheet.js:359` and `:456`.
- **Interaction.** Dial and path choices carry a written label, counts, selected state and focus. On a phone, the three columns stack in reading order. The date and First seen label form one target. The skill chooser previews the effect of a selection. When the intersection is empty a reader can compare partial matches or explicitly swap one skill. See `skill-sheet.js:509` and `:828`, `skill-sheet.css:309`, `:385` and `:733`. The [browser check](../../tools/check-skill-sheet.cjs) measures named controls including path steps, dates, skill actions, year buttons and comparison cells at a 38 px floor. D stays partial because this review covers selected journeys in Chromium. Physical devices and assistive technologies still need a hands-on review.
- **Motion.** A lit path connects the selected skills through a project. Text and counts remain when the light stops. Card faces can be changed with the keyboard. A reader can leave a looping demo and resume the same path. See `skill-sheet.css:354` and `:708`, `skill-paths.js:189` and `skill-card.js:42`.
- **Evidence.** The snapshot through December 13 contains 424 personal skill patterns. It gives up to five leading skills per project. Only 44 skills have exact project links, with 485 associations across 105 of 212 projects. Other patterns stay available for comparison. Four skills have no dated first appearance. The edition keeps unknown dates separate and provides no estimate of ability from popularity. See `talents.js:47`, `:169` and `:229`.

## Reproduction and limits

The reader at `e72a61cc82ef09ff2bd8545b160739ad12a5558a` has SHA-256 `8015f516ea97901d2c35927d3dfa8870c7265b18506d29610f4228fa53c3ac06`. The generated HTML is 23,807,723 bytes. The map data, embedded reading packet, protocol primer, Flowcraft shell and two companion JSON files matched `39c3303` byte for byte. The atlas check found 138 nodes, 16 roles, 45 action demos and 109 linked files. The existing Versus sequence moved intact to `Clips`. The exact image, both playback loops and sampled frames were checked separately.

The [focused checks](../SKILL_TREE.md#maintaining-the-sheet) exercised ten model tests and 34 offline Chromium scenarios across the main reader, search, paths, picker and cards. Narrow layouts include 320, 390, 768 and 1024 pixels. These checks included restoring a selection, no-match alternatives, tied results, keyboard navigation, returning from a demo, saved PNG pixels and agreement with the CLI. The checks observed no network requests from the reader. These character sheet changes live in the atlas. The standalone résumé and the site on `main` have their own release paths.

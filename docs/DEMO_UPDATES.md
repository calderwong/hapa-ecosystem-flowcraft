# Keep one good demo current

[Add a star](CONTRIBUTING.md) · [Board](BOARD.md) · [Protocol review](HAPA_NODE.md)

A viewer should understand **what someone did and what changed** with the sound off and the Card at its smallest size. Anvil is a useful reference. A Card lacks a link, the creator picks the missing reference and applies it, then the check reports zero gaps. That outcome is much easier to understand than a tour of a settings panel.

## 1. Check the owner and the latest build

Open the current Card and copy its ID from `#star/ID`. Start at the repository root.

```sh
python3 -B tools/atlas.py check
python3 -B tools/atlas.py show anvil-node
```

Compare the returned owner, clip key, capture build and hashes with the **current** application. Verify the exact checkout, build or deployed revision and the action today. A download date, recent edit to a caption or old video that still plays cannot establish freshness.

- Find the existing `film-ID` on the [editorial board](BOARD.md) and reserve it once. Keep prior takes, rejected briefs and their reasons as history.
- Use the app's newest verified build for a replacement. Collect a fresh take. Record the source commit, exact capture build digest, UTC capture time, mode, action, result and scoped evidence. A change to the interface, workflow, output, claims or dependencies warrants comparing the old proof again.
- If the screen is still representative and nothing material changed, record the recheck without pretending to have captured a new take. If you cannot verify the build or the result, mark it for review. Never substitute older footage as current.

## 2. Choose a moment worth showing

| A useful demo | A different kind of evidence |
| --- | --- |
| Apply a correction and show the updated validation result. | Opening a detail panel helps illustrate the UI. |
| Make a move and show the board change. | Zooming over an unchanged board is a tour. |
| Export a file and show the verified contents or output count. | Clicking Export with no visible outcome leaves a question. |
| Run an isolated fixture through the real tool and label that boundary. | A simulated response does not demonstrate a live model or service. |

Use an original Hapa interface or a materially distinct Hapa workflow. Preserve useful reference clips for wrappers, aliases and passive screens as tours or related evidence. Roles can help tell the story. Count the action once against its verified capability owner. Human review determines what the footage demonstrates.

**Frame three beats.** Hold the starting problem long enough to read. Follow the control or gesture at a useful scale. Hold the result, then ease back to the starting composition. Crop with intention. If meaning depends on a menu label, bring it close. If it depends on a change in the scene, show the same region before and after. Let one short caption carry each beat. Play at least two loops at Card size. Avoid unreadable full-desktop captures, sudden jumps, long static tails and claims absent from the pixels.

## 3. Replace an ordinary action clip

This path is for a selected, directly owned, relative MP4 with a normal poster. It keeps its existing clip key, stable URL, classification and position in the player. The shipped Anvil row is one example. Use the correct ID for your own app. Generating the draft requires Python 3.9+. Planning and installing a video also require local `ffprobe`. Keep original footage and large evidence on approved media storage. The two small deliverables go next to the draft, outside the tracked app.

```sh
mkdir -p .atlas-work/take
python3 -B tools/atlas.py draft-demo anvil-node > .atlas-work/take/update.json
```

Generate the draft once for a new take. Redirecting again would overwrite your working draft. Put `clip.mp4` and `poster.jpg` in `.atlas-work/take`. Use a short silent, fast-start H.264 MP4, yuv420p, 16∶9, 320×180 to 1920×1080, 1–30 seconds, at most 60 fps and 8 MiB. Prefer 640×360 or 960×540 at 24–30 fps. Use a fresh, representative 16∶9 JPEG, 180–1080 pixels high, at most 1 MiB. These limits apply to the tiny previews, not the source master.

```sh
shasum -a 256 .atlas-work/take/clip.mp4 .atlas-work/take/poster.jpg
```

Complete `update.json`. Keep the generated `base`, `id`, `key` and `expected_digest`. They identify the edition and prior selection.

| Fill in | Meaning |
| --- | --- |
| `editor` | Who reviewed the cut. |
| `source_revision` and `build_sha256` | Exact source commit or source digest, and SHA-256 of the build that ran. These are different from the clip hash. For a multi-file build, identify the hashed build manifest in the evidence. |
| `captured_at` and `mode` | Use UTC such as `2026-12-12T23:37:04Z`. Choose `fixture` for sample data or simulated services, `offline` for a local action, `live` only for a verified live capture. |
| `title` | A short action, such as “Repair a missing Card link”. The player adds the tool name. |
| `before`, `action`, `result` | Three short, consecutive sentences. Identify the change a viewer should look for. |
| `movie_sha256` and `poster_sha256` | The two lowercase hashes calculated above. Bare filenames only. |
| `evidence` and `reviewed` | Reference the owner’s build check and action result. Set `reviewed` to `true` only after watching the clip and checking its attribution and audience. The flag records a decision, it cannot make one. |

```sh
python3 -B tools/atlas.py plan .atlas-work/take/update.json
python3 -B tools/atlas.py preview .atlas-work/take/update.json
```

Open `data.open`. Inspect the poster, hover, card, expanded player, source label, demo queue, replay and return links. Check the learning loop or chapter if it uses this clip. Compare the new take to the earlier action. The player should show one strong result and keep looping. A fixture must be identifiable as a fixture. Never claim a full service ran on the basis of fixture output.

After review, apply in your **contributor checkout** using the complete digest from this preview.

```sh
python3 -B tools/atlas.py apply .atlas-work/take/update.json --reviewed YOUR_CANDIDATE_DIGEST
python3 -B tools/atlas.py check
python3 -B tools/atlas.py show anvil-node
```

Compare the new digest with the MP4. The two filenames in `Clips` are content-addressed. The old files stay intact. The change record pairs both old hashes with their successors. Commit the exact files listed by the command, verify remote readback, then append the result to the same board task. Replacing a local installation or ZIP is a separate release step.

## Special cases

| What you find | What to do |
| --- | --- |
| First clip for an illustrated node, deferred action or prior tour | Review the new action with the canonical owner. In the owner edition, attach its receipt to the existing film ID, reconcile the selected key, classification, node coverage, queue and totals together, then check the rendered change. The replacement command intentionally cannot promote a tour. |
| Versus `closeup` | Its small Card runs a timed sheet of frames. `mediaReels.board` must point to `Clips/<preview.digest>.jpg` from the same take as the movie and poster. The original 136 frames occupy one file. Keep the folder together. Run `node tools/check-versus-preview.cjs .` to watch the return to the wide shot twice and check the director at start, middle and end. |
| Featured poster, embedded footage or shared selection | Check `#featured` in the sibling demo page, embedded `mediaReels`, `primaryAction` and `actionOwner`. For example, `role-inbox` carries `maplead` for `wiki-viewer`. Preserve both links and the single counted owner. Review all affected page variants together. |
| The original action no longer works | Keep its dated history, flag the exact gap and stop advertising it as current. Review a different real workflow or retain an illustrated Card. Do not simulate missing UI. |
| Build, poster or base mismatch | Keep the last good edition. Determine which input advanced, then draft against the reviewed base. Never just paste the new hash over a conflict. |

The historical capture pipeline expects a particular owner workspace and the original fixed cohort. Do not run it against this edition to force through a special case. See [the editor boundary](HAPA_NODE.md#persistence-and-recovery).

## Evidence and rechecks

The [Hapa action capture draft](https://github.com/calderwong/hapa/blob/0d4d830e1da19c0c8b9e72b7481628078fc067bb/docs/standards/action-capture/v0.1-draft/STANDARD.md) distinguishes an action from its presentation and from distribution. Where the [Demo Library](https://github.com/calderwong/hapa-demo-library/tree/8bfd63121582004beb6de76a4a170a4404185695) owns the receipt, use its exact node, semantic action, profile and attempt IDs. The atlas cannot confer an approval by playing the file.

`python3 -B tools/test_atlas.py` includes a synthetic clip transport check when FFmpeg and ffprobe are present. It exercises selection, media validation and history preservation. It never installs the test pattern or qualifies a real demonstration.

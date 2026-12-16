# Listening to the star map

Open the [atlas](../Hapa-Constellations/index.html#sky) locally. Click **Enable sound** in the header or make your first selection on the map. Then pause on a star or Tab to it. A newly loaded page needs a gesture before it can play sounds. A touch screen uses the selection and transition sounds.

Click the waveform to mute. Use the arrow beside it to adjust the volume. Zero also mutes. Unmuting restores the last nonzero setting. The page remembers this in the current browser when local storage is available. Browsers may isolate settings between file paths. **Motion off** shortens the feedback. The learning loop and introduction keep separate music controls. They don't automatically play these interaction cues.

## What to listen for

| Action | Feedback |
| --- | --- |
| Rest on a star | A short glass tone, placed gently to the left or right to match the star. |
| Focus a gold diamond | Two softer notes distinguish a role or concept from a tool. |
| Select a Chakra | The first note identifies the group. A short phrase follows the light. A brush and a resolved note mark the Tarot reveal. |
| Change a Card | Two brief sounds follow the movement of the hand. The visual deck can move faster than the audio. |
| Open the protocol, Cards, résumé, field guide or a reference page | A soft two-note interval follows the selected link. Ordinary reading and scrolling remain quiet. |
| Return to the map | The phrase falls back toward the shared low E. |

The notes come from an E minor pentatonic scale chosen to sit alongside *Fiddle Wobble*. From World through Soul, the opening notes are E3, G3, A3, B3, D4, E4 and G4. These are musical design choices. They convey group and direction without adding another legend.

The [design guide](ILLUMINATED.md#motion-light-and-sound) pairs each note with its Chakra and covers the transitions between the map and the record. The visual state stays legible when sound is off.

## For maintainers

- [sonic.js](../tools/journeys/sonic.js) creates a Web Audio graph on user interaction. The oscillator envelopes, short noise textures and stereo reflections are synthesized locally. No microphone or downloaded sound effects are used. The only stored preference is `hapa.constellations.cues.v1` with `on` and `volume`.
- [journeys.js](../tools/journeys/journeys.js) supplies the actual transition progress. Cue points in `scene` are fractions of a shot. Keep them tied to the aperture opening, turn and landing. A skipped, hidden or superseded flight stops future notes. A manual frame sample stays silent.
- [sonic.css](../tools/journeys/sonic.css) styles the header control. Keep the sound and Flowcraft controls reachable on small screens. Do not attach sounds to a looping video, animation tick, arbitrary mouse movement or page load.
- [journeys.py](../tools/journeys.py) embeds source into the page. Use the existing edition's staging procedure for an owner install. Check that only the entry and visitor guide changed inside the distributable, along with the enclosing ZIP. The demo queue, star data, poster bytes and music should be unchanged.

### Check the actual app

With the project's local Chromium and `playwright-core` configured as in [AGENTS](../AGENTS.md), run these checks separately at the repository root. The optional output directory is for local scratch only.

```sh
node tools/check-sound.cjs . .atlas-work/sound check
node tools/check-sound.cjs . .atlas-work/sound motifs
```

The first check exercises hover, keyboard, activation, mute, volume, skipped transitions, rapid navigation, the separate film and reduced motion. The second measures pitches from the rendered audio for all seven journeys. Both use one offline tab and monitor only the test page's synthesized output. The optional scratch includes a short sample and narrow-screen images. Inspect real playback on your chosen output device before deciding whether to change the mix.

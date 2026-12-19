# Constellations and Avatar Forge artwork loops

These 15 web encodes and posters are from the 2026-12-18 Muse delivery for
Calder Wong. They are ten-second, silent H.264 presentations of the original
Muse Video 2 first/last-image-guided generations. The manifest keeps the
source take filenames, dimensions, intended uses and SHA-256 digests. The
master footage and source package are not part of the app distribution.

Forge uses the seven chakra portraits, the lotus for Party artwork, and
the valley, observatory and archive scenes. Protocol uses the three primer
illustrations. The Living Résumé chapter banners use Study for Proof, Library
and Learning; Archive for Agents; Observatory for Projects, Builds and Work;
and Valley for other chapter banners that already use the Valley artwork.
The integrated résumé landing page also uses Valley, whether opened directly
or from the Living Résumé star. The embedded original does not fetch media.

The existing static artwork stays visible until a clip plays. Videos stop
outside the viewport and when the document is hidden or motion is disabled.
Reduced motion and an unavailable clip retain the original artwork.
Run `node tools/check-muse-loops.cjs .` using the project's existing
Playwright and Chrome configuration to exercise these states locally.

The integration was adapted from Muse's handoff on base `8240224`. Its media
is unchanged; the implementation keeps the static background until the
corresponding loop actually plays, including after missing-file errors.

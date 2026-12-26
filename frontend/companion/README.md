# Revi's anime look

A separate small page that draws Revi as an anime character. LockInLah shows it in a locked frame on the Revi page and tells it only
what Revi is doing and which sentence is being read aloud. It has no access to accounts, notes or saved data.

Anime Cam (`frontend/js/anime-face.js`) opens the same page to show a head over your own on the camera picture. It sends plain numbers
(head turn, eyes, mouth) and gets a picture of the head back. The camera picture itself is never sent here. The art files are not changed, and
saved photos name the artists.

## Code

- `index.html` and `companion.js`: GNU AGPL-3.0-only. What you see here is the complete source, there is no build step.
- `player/`: [banana-live2d-player](https://github.com/banana-live2d/banana-live2d-player) **0.18.0**, GNU AGPL-3.0-only ([licence](player/LICENSE.md)).
  The files are unchanged copies from the [npm package](https://www.npmjs.com/package/banana-live2d-player/v/0.18.0).
  Source and build scripts of this exact version: [npm tarball with source maps](https://registry.npmjs.org/banana-live2d-player/-/banana-live2d-player-0.18.0.tgz)
  and the [project's repository](https://github.com/banana-live2d/banana-live2d-player).

The rest of LockInLah is a separate work and talks to this page only with simple messages.

## Characters

The pictures and rig files are unchanged copies from [LangCore Live2D Studio](https://github.com/Misakago/langcore-live2d-studio/tree/989a46aead90f218b99ed1ef9d913e8ee3fc9dfb/public/characters).
Each one belongs to its creator and is shared under [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/):
name the creator, no commercial use, and do not share changed versions.

| Character | Creator | Licence |
| --- | --- | --- |
| Sori | Jake-wide7god | [LICENSE](characters/sori/LICENSE.md) |
| Nukoruku | Nukoruk7 | [LICENSE](characters/nukoruku/LICENSE.md) |
| LanA | aed312961-web | [LICENSE](characters/lana/LICENSE.md) |

The characters' names belong to their creators. LockInLah is not connected to them or to LangCore.

## Adding another character to Revi

Choose Anime on the Voice page, then open the sliders and select Character to switch between installed models. Adding a character requires a site update.

1. Use a model you have permission to redistribute. Export a Banana-compatible character folder with a layered PNG rig. A single portrait or a Cubism model3.json file cannot be loaded directly.
2. Put the folder in `frontend/companion/characters/<id>/`. Include `avatar.png`, `rig.json` and `parts/`. Use a short lowercase ID. Each rig part's src should point to `./characters/<id>/parts/<filename>.png` relative to the companion page.
3. Match the existing rigs' canvas dimensions metadata, headPivot, face_base, eye and mouth layer names and mouth parameters. Provide the rest, listening, thinking and speaking expressions used by FEEL in companion.js.
4. Add the ID to CAST in companion.js and the ID, display name and artist to CAST in ../js/revi-anime.js. Add credits and license information here.
5. Update the script version in index.html and the frame version in ../js/revi-anime.js. Update the parent script version in ../pages/whole-page/end.html and ../../sw.js together. Run the site sync and checks from the repository root. Verify the selection, blink, speech, Stop and WebGL-disabled fallback before publishing.

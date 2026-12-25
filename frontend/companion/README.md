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

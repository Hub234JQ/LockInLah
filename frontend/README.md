# Frontend: everything people see

The site is one page, `index.html`, joined together from the small files in this folder.

| Folder | What is in it |
| --- | --- |
| `pages/` | What each page does. One folder for each feature: `quiz/`, `notes/`, `karaoke/`, `games/` and so on. `pages/shared/` is used by every page. |
| `css/` | How it looks. The same folder names as `pages/`, so the look of `pages/quiz/` is in `css/quiz/`. |
| `js/` | Bigger features in a file of their own. Most load by themselves, and some only when you open them. |
| `libraries/` | Code made by other people. Do not edit it. |
| `companion/` | Revi's Anime look. It runs in its own locked frame. |

`order.txt` lists the files that make up `index.html`, in page order. `pages/whole-page/` holds its start, body and end.

## To change something

1. Edit the file in `pages/` or `css/`.
2. Run `node tools/site.mjs sync`. It puts your change into `index.html`.
3. Commit both.

If someone edits `index.html` directly, the same command copies that change back here. If the same part was changed in both places, it stops, tells you which file, and changes nothing. `node tools/site.mjs check` only looks and reports.

To add a file, create it in a feature folder, add its path to `order.txt`, then run sync. All files in `pages/` share the same names, so do not use the same function name twice.

## Pages that load when opened

`lazy.txt` lists pages whose code loads only the first time someone uses them, so the phone starts faster. Sync moves their functions to `parts/<name>.js` and leaves a small stand-in for each one that other code calls (`parts/doors.js`). State, start-up code and event listeners stay in `index.html`, so nothing changes in how the page works. You still edit the files in `pages/` as usual and run sync. Never edit `parts/` by hand.

If a part loads straight away on the first screen, it brings no speed-up. Open the site, run `lilParts()` in the browser console, and it says which function asked for it. Add `-thatFunction` to its line in `lazy.txt` to keep that function in `index.html`.

Files in `js/` are not part of `index.html`. After you change one, raise its `?v=` number where it is loaded (`pages/whole-page/end.html` or the page that opens it) and in `sw.js`.

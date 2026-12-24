# Where the code is

The site is still one page, `index.html`. This folder holds the same code cut into small files, so it is easier to find and change things.

- `main/` – shared by every page: colours, buttons, menus, pop-ups, navigation
- One folder for each feature, with its own look (`.css`) and logic (`.js`): `quiz/`, `timetable/`, `notes/`, `karaoke/`, `games/`, `settings/` and so on
- `page/` – the start, body and end of the page
- `order.txt` – the order in which the files are joined
- Bigger features that load on their own are in the `js/` folder

## To change something

1. Edit the file in `src/`.
2. Run `node tools/site.mjs sync`. It puts your change into `index.html`.
3. Commit both.

If someone edits `index.html` directly, the same command copies that change back into `src/`. If the same part was changed in both places, it stops and tells you which file, and changes nothing.

`node tools/site.mjs check` only looks and reports.

To add a file, create it in a feature folder, add its path to `order.txt`, then run sync.

All `.js` files here share the same names, so a function in one file can be used in another. Do not use the same function name twice.

# Shared projects

Projects listed in `index.json` show up for every visitor under **Project → Shared projects**.

## Add one
1. On the site, open **Project**, find your project and press **Download**. You get a `.json` file.
2. Put that file in this `projects/` folder.
3. Add an entry to `index.json`:

```json
[
  { "file": "Data-Structures-Test-1.json", "name": "Data Structures Test 1", "description": "Lectures 1 to 6" }
]
```

4. Commit and push. The site updates in about a minute.

Only share notes you're allowed to share. The file includes the text taken from the uploaded slides.

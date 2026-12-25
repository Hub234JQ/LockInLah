# Backend: what runs away from the page

| Folder | What is in it |
| --- | --- |
| `api/` | Two small Cloudflare Workers: `bus-worker.js` (bus times) and `push-worker.js` (notifications). |
| `database/` | Firestore rules: who may read and write what. Paste `firestore.rules` into the Firebase console after a change. |
| `account-cleanup/` | The scheduled job that reminds and removes inactive accounts. |

The hosted video downloader is still in `tools/hosted-video`, because the Render service builds from that address. The programs people run on their own laptop are in `tools/`.

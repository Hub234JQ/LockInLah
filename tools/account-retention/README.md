# Account inactivity

**Account retention** runs from GitHub Actions every six hours when configured. The job uses the latest Firebase member heartbeat, Google sign-in, or Firebase token refresh. A return visit starts a new inactivity period. Administrators, externally disabled accounts, guests and accounts without a verified email or reliable activity are excluded.

For setup, a repository administrator adds the following in **Settings → Secrets and variables → Actions**.

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `LOCKINLAH_FIREBASE_SERVICE_ACCOUNT` | Firebase service account JSON for the LockInLah project. Use Firebase Auth Viewer and Firestore read access for the audit. Live reminders also need Firestore writes. Enforcement needs Firebase Auth Admin and Firestore read/write permissions. |
| Secret | `LOCKINLAH_RESEND_KEY` | Resend key authorized to send and retrieve delivery status from the account with the verified sender domain. |
| Variable | `LOCKINLAH_RETENTION_FROM` | Verified From address, for example `LockInLah <reminders@your-domain.example>`. |
| Variable | `LOCKINLAH_RETENTION_MODE` | Start with `audit`. Change to `remind` after confirming the counts and sender. Use `enforce` to activate staged cleanup. Leave unset to pause the job. |

The audit produces aggregate counts and is read-only. It can also run locally with Google Application Default Credentials.

```sh
npm ci
LOCKINLAH_FIREBASE_PROJECT=revision-quiz-aab03 npm run audit
npm test
```

The reminder is sent once for a period of inactivity. Enforcement requires twelve months of inactivity, confirmed delivery and a minimum of 30 days from the first observed delivery. Cleanup starts by disabling sign-in and waits at least two hours for existing Firebase tokens to expire. It rechecks activity and protection before removing the Authentication account, personal study storage, membership, access grants, leaderboard entries and friend listings. Shared game and chat records and browser-local data follow the privacy policy.

Check the run summary for `review` and `errors`. A bounced notice or an unconfirmed send beyond the provider’s idempotency window requires operator review. Before pausing enforcement, check Firestore `accountRetention` for accounts in `freezing` or `purging` so their cleanup or restoration can be completed. The workflow serializes runs. Use one scheduler per Firebase project.

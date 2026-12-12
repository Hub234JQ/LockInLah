# Account inactivity

**Account retention** runs from GitHub Actions every six hours when configured. The job uses the latest Firebase member heartbeat, Google sign-in, or Firebase token refresh. A return visit starts a new inactivity period. Administrators, externally disabled accounts, guests and accounts without a verified email or reliable activity are excluded.

## 1. Give GitHub read-only Firebase access

1. Open [Google Cloud service accounts for LockInLah](https://console.cloud.google.com/iam-admin/serviceaccounts?project=revision-quiz-aab03). Create a dedicated service account called `lockinlah-retention`.
2. In [LockInLah IAM](https://console.cloud.google.com/iam-admin/iam?project=revision-quiz-aab03), grant it **Firebase Authentication Viewer** and **Cloud Datastore Viewer** for the audit. Firestore access uses the Cloud Datastore IAM roles.
3. Open that service account’s **Keys → Add key → Create new key → JSON**. Put the complete JSON in the GitHub Actions secret shown below. If your Google Cloud organization blocks service-account keys, ask the project administrator to configure an approved credential before continuing.
4. Add the GitHub Actions variable `LOCKINLAH_RETENTION_MODE` with value `audit`. Then open [Actions → Account retention](https://github.com/Hub234JQ/LockInLah/actions/workflows/account-retention.yml), choose **Run workflow**, and select **main**. Check the run log for aggregate eligibility counts.

## 2. Set up the reminder sender

1. Open [Resend Domains](https://resend.com/domains), add a domain or subdomain you control, and copy the DNS records Resend supplies into your DNS provider. Wait for **Verified**. You need a domain you can edit. The public `github.io` address does not supply that DNS access.
2. Create a [Resend API key](https://resend.com/api-keys) with permission to send reminders and retrieve their delivery status. Add the key and a From address on the verified domain using the GitHub names below.
3. Grant the service account **Cloud Datastore User** so the job can record reminders and delivery status. Change `LOCKINLAH_RETENTION_MODE` to `remind` when you’re ready to email eligible users.
4. When you want automatic cleanup, grant **Firebase Authentication Admin** and keep **Cloud Datastore User**. Set the mode to `enforce`. The one-year inactivity threshold and 30-day delivered-notice grace period apply to every eligible account.

## GitHub Actions settings

Add these in [Settings → Secrets and variables → Actions](https://github.com/Hub234JQ/LockInLah/settings/secrets/actions). Keep the JSON credential and API key in **Secrets**.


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

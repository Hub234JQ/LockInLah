# Account inactivity audit

This read-only audit counts accounts at the proposed six-month reminder and twelve-month review thresholds. It uses the most recent Firebase member activity, Google sign-in, or Firebase token refresh. A missing membership record can fall back to Google sign-in or Firebase token refresh. Accounts with no reliable activity are counted separately. The output contains aggregate counts.

Run from this folder with Node.js 22 or later and Google Application Default Credentials that can read Firebase Authentication users and Firestore. Keep those credentials outside the repository.

```sh
npm install
LOCKINLAH_FIREBASE_PROJECT=revision-quiz-aab03 npm run audit
```

Before enabling the policy, configure a scheduled backend and verified transactional email sender. Store reminder delivery state against the activity date so a returning user starts a new inactivity period. Recheck activity immediately before sending or purging, and require a delivered warning with a grace period for accounts that crossed both thresholds before launch. Protect administrator accounts and publish the retention policy before activating automated cleanup.

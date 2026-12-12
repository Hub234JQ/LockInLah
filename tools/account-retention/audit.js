import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.LOCKINLAH_FIREBASE_PROJECT;
if (!projectId) throw new Error('Set LOCKINLAH_FIREBASE_PROJECT to the Firebase project to audit.');
initializeApp({ credential: applicationDefault(), projectId });

const auth = getAuth();
const db = getFirestore();
const now = new Date();
const review = {
  active: 0,
  reminderDue: 0,
  oneYearReview: 0,
  noVerifiedEmail: 0,
  noReliableActivity: 0,
  excluded: 0
};

function addMonths(when, count) {
  const due = new Date(when);
  const originalDay = due.getUTCDate();
  due.setUTCDate(1);
  due.setUTCMonth(due.getUTCMonth() + count);
  const lastDay = new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth() + 1, 0)).getUTCDate();
  due.setUTCDate(Math.min(originalDay, lastDay));
  return due;
}

const [admins, manager] = await Promise.all([
  db.collection('admins').get(),
  db.doc('restrictedAnimeControl/manager').get()
]);
const protectedUids = new Set(admins.docs.map(doc => doc.id));
if (manager.exists) protectedUids.add(manager.get('uid'));
let nextPage;
do {
  const page = await auth.listUsers(1000, nextPage);
  nextPage = page.pageToken;
  const users = page.users.filter(user => {
    if (protectedUids.has(user.uid) || user.disabled || !user.providerData.some(p => p.providerId === 'google.com')) {
      review.excluded++;
      return false;
    }
    if (!user.emailVerified || !user.email) {
      review.noVerifiedEmail++;
      return false;
    }
    return true;
  });
  for (let i = 0; i < users.length; i += 100) {
    const batch = users.slice(i, i + 100);
    const members = await db.getAll(...batch.map(user => db.doc('members/' + user.uid)), { fieldMask: ['lastSeen'] });
    for (let j = 0; j < batch.length; j++) {
      const { metadata } = batch[j];
      const lastSeen = members[j].get('lastSeen')?.toMillis?.();
      const timestamps = [lastSeen, Date.parse(metadata.lastRefreshTime), Date.parse(metadata.lastSignInTime)]
        .filter(t => Number.isFinite(t) && t > 0);
      if (!timestamps.length) {
        review.noReliableActivity++;
        continue;
      }
      const lastActivity = Math.max(...timestamps, Date.parse(metadata.creationTime) || 0);
      if (now >= addMonths(lastActivity, 12)) review.oneYearReview++;
      else if (now >= addMonths(lastActivity, 6)) review.reminderDue++;
      else review.active++;
    }
  }
} while (nextPage);

console.log(JSON.stringify({ checkedAt: now.toISOString(), ...review }, null, 2));

import { applicationDefault, cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { activityTime, addMonths } from './policy.js';

const projectId = process.env.LOCKINLAH_FIREBASE_PROJECT;
if (!projectId) throw new Error('Set LOCKINLAH_FIREBASE_PROJECT to the Firebase project to audit.');
const key = process.env.LOCKINLAH_FIREBASE_SERVICE_ACCOUNT;
initializeApp({ credential: key ? cert(JSON.parse(key)) : applicationDefault(), projectId });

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
      const lastActivity = activityTime(batch[j], members[j].get('lastSeen')?.toMillis?.());
      if (!lastActivity) {
        review.noReliableActivity++;
        continue;
      }
      if (now >= addMonths(lastActivity, 12)) review.oneYearReview++;
      else if (now >= addMonths(lastActivity, 6)) review.reminderDue++;
      else review.active++;
    }
  }
} while (nextPage);

console.log(JSON.stringify({ checkedAt: now.toISOString(), ...review }, null, 2));

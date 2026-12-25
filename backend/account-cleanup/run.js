import { applicationDefault, cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { activityTime, addMonths, eligibleAccount } from './policy.js';
import { processAccount } from './lifecycle.js';
import { resendMail } from './resend.js';

const {
  LOCKINLAH_FIREBASE_PROJECT: projectId,
  LOCKINLAH_FIREBASE_SERVICE_ACCOUNT: key,
  LOCKINLAH_RETENTION_MODE: mode,
  LOCKINLAH_RESEND_KEY: mailKey,
  LOCKINLAH_RETENTION_FROM: from
} = process.env;

if (!['remind', 'enforce'].includes(mode) || !projectId || !mailKey || !from) {
  throw new Error('Configure Firebase, the Resend key, sender and an explicit retention mode. Run npm run audit for a read-only count.');
}
const serviceAccount = key ? JSON.parse(key) : null;
if (serviceAccount && serviceAccount.project_id !== projectId) throw new Error('Firebase credential and retention project differ.');
initializeApp({ projectId, credential: serviceAccount ? cert(serviceAccount) : applicationDefault() });
const auth = getAuth();
const db = getFirestore();
const markers = db.collection('accountRetention');
const mail = resendMail(mailKey, from);
const now = Date.now();
const stats = {};
const allowDeletion = mode === 'enforce';

const store = {
  async read(uid) {
    const [user, member, admin, manager, marker] = await Promise.all([
      auth.getUser(uid).catch(error => {
        if (error.code === 'auth/user-not-found') return null;
        throw error;
      }),
      db.doc('members/' + uid).get(),
      db.doc('admins/' + uid).get(),
      db.doc('restrictedAnimeControl/manager').get(),
      markers.doc(uid).get()
    ]);
    return {
      user, lastSeen: member.get('lastSeen')?.toMillis?.(),
      protectedAccount: admin.exists || manager.get('uid') === uid,
      state: marker.data()
    };
  },
  save: (uid, data) => markers.doc(uid).set(data),
  clear: uid => markers.doc(uid).delete(),
  setDisabled: (uid, disabled) => auth.updateUser(uid, { disabled }),
  removeAccount: uid => auth.deleteUser(uid).catch(error => {
    if (error.code !== 'auth/user-not-found') throw error;
  }),
  async removeData(uid) {
    const codes = await db.collection('friendCodes').where('uid', '==', uid).select().get();
    const friendList = await db.collection(`friends/${uid}/list`).select().get();
    const writer = db.bulkWriter();
    const refs = [
      ...codes.docs.map(doc => doc.ref),
      ...friendList.docs.map(doc => db.doc(`friends/${doc.id}/list/${uid}`)),
      ...['members', 'restrictedAnimeAccess', 'sprintLeaderboard', 'coinsLeaderboard',
        'animeLeaderboard', 'songLeaderboard', 'charLeaderboard'].map(collection => db.doc(collection + '/' + uid))
    ];
    const deletes = refs.map(ref => writer.delete(ref));
    const cleanup = Promise.allSettled(deletes);
    await writer.close();
    if ((await cleanup).some(result => result.status === 'rejected')) throw new Error('Account document cleanup failed');
    await db.recursiveDelete(db.doc('friends/' + uid));
    await db.recursiveDelete(db.doc('users/' + uid));
  }
};

const closing = await markers.where('phase', 'in', ['freezing', 'purging']).select().get();
const processed = new Set();
async function handle(uid) {
  if (processed.has(uid)) return;
  processed.add(uid);
  try {
    const result = await processAccount(uid, store, mail, { now, allowDeletion });
    stats[result] = (stats[result] || 0) + 1;
  } catch {
    stats.errors = (stats.errors || 0) + 1;
  }
}
for (const marker of closing.docs) await handle(marker.id);
let token;
do {
  const page = await auth.listUsers(1000, token);
  for (const user of page.users) {
    const authActivity = activityTime(user);
    // A newer Firestore heartbeat can only move this threshold later.
    if (!user.disabled && eligibleAccount(user) && (!authActivity || now >= addMonths(authActivity, 6))) {
      await handle(user.uid);
    }
  }
  token = page.pageToken;
} while (token);

console.log(JSON.stringify({ mode, ...stats }, null, 2));
if (stats.errors) process.exitCode = 1;

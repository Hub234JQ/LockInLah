import { createHash } from 'node:crypto';
import { activityTime, addMonths, DAY, deletionDate, eligibleAccount, SESSION_DRAIN } from './policy.js';

function fingerprint(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

/**
 * Process a single account. The scheduler must serialize live runs. Firebase
 * and the mail provider are separate services, so retry markers precede side effects.
 */
export async function processAccount(uid, store, mail, { now, allowDeletion }) {
  const { user, lastSeen, protectedAccount, state: saved } = await store.read(uid);
  if (!user) {
    if (saved?.phase === 'purging' && allowDeletion && !protectedAccount) {
      await store.removeData(uid);
      await store.clear(uid);
      return 'purged';
    }
    return 'skipped';
  }

  const createdAt = user.metadata.creationTime;
  if (!Number.isFinite(Date.parse(createdAt))) return 'skipped';
  const state = saved?.createdAt === createdAt ? saved : null;
  const emailHash = fingerprint(user.email);
  const activity = Math.max(activityTime(user, lastSeen), state?.activity || 0);
  const valid = eligibleAccount(user) && !protectedAccount && activity > 0;
  const sameNotice = state?.activity === activity && state.emailHash === emailHash;
  const closing = state?.phase === 'freezing' || state?.phase === 'purging';

  if (closing) {
    if (!allowDeletion) return 'paused';
    const deliveryFailed = valid && sameNotice && state.mailId && await mail.status(state.mailId) === 'failed';
    if (!valid || !sameNotice || deliveryFailed) {
      if (user.disabled && state.frozenAt) await store.setDisabled(uid, false);
      // A crash between the Auth update and recording frozenAt is ambiguous.
      // Keep the marker for review if the account is already disabled.
      if (user.disabled && !state.frozenAt) return 'review';
      if (deliveryFailed) {
        const { frozenAt, ...warning } = state;
        await store.save(uid, { ...warning, phase: 'warning', deliveredAt: null });
      } else await store.clear(uid);
      return 'cancelled';
    }
    if (!user.disabled || !state.frozenAt) {
      if (!user.disabled) await store.setDisabled(uid, true);
      await store.save(uid, { ...state, phase: 'freezing', frozenAt: now });
      return 'freezing';
    }
    if (now < state.frozenAt + SESSION_DRAIN) return 'freezing';
    // Persist intent before removing the Auth record so cleanup can resume if
    // the job stops after Auth succeeds and before Firestore cleanup completes.
    await store.save(uid, { ...state, phase: 'purging' });
    await store.removeAccount(uid);
    await store.removeData(uid);
    await store.clear(uid);
    return 'purged';
  }

  if (!valid || user.disabled || now < addMonths(activity, 6)) return 'skipped';

  if (!sameNotice || !state.attemptedAt) {
    const warning = { createdAt, activity, emailHash, attemptedAt: now, phase: 'warning' };
    await store.save(uid, warning);
    const mailId = await mail.send(user.email, fingerprint(uid, createdAt, activity, emailHash));
    await store.save(uid, { ...warning, mailId });
    return 'reminded';
  }
  if (!state.mailId) {
    // Resend retains idempotency keys for 24 hours. After that, an unconfirmed
    // attempt needs operator review to avoid duplicate reminders.
    if (now - state.attemptedAt >= DAY - 60 * 60 * 1000) return 'review';
    const mailId = await mail.send(user.email, fingerprint(uid, createdAt, activity, emailHash));
    await store.save(uid, { ...state, mailId });
    return 'reminded';
  }
  const status = await mail.status(state.mailId);
  if (status === 'failed') {
    if (state.deliveredAt) await store.save(uid, { ...state, deliveredAt: null });
    return 'review';
  }
  if (status !== 'delivered') return 'waiting';
  if (!state.deliveredAt) {
    await store.save(uid, { ...state, deliveredAt: now });
    return 'delivered';
  }
  if (!allowDeletion || now < deletionDate(activity, state.deliveredAt)) return 'waiting';

  await store.save(uid, { ...state, phase: 'freezing' });
  await store.setDisabled(uid, true);
  await store.save(uid, { ...state, phase: 'freezing', frozenAt: now });
  return 'freezing';
}

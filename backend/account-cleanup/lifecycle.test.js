import assert from 'node:assert/strict';
import { test } from 'node:test';
import { processAccount } from './lifecycle.js';
import { addMonths, DAY, SESSION_DRAIN } from './policy.js';

const uid = 'fixture';
const activity = Date.parse('2026-01-31T08:00:00Z');
const sixMonths = addMonths(activity, 6);
const year = addMonths(activity, 12);

function fixture() {
  let account = {
    email: 'fixture@example.invalid',
    emailVerified: true,
    disabled: false,
    providerData: [{ providerId: 'google.com' }],
    metadata: { creationTime: new Date(activity).toISOString(), lastSignInTime: new Date(activity).toISOString() }
  };
  let saved, lastSeen = activity, delivery = 'delivered', protectedAccount = false;
  const calls = [];
  const store = {
    read: async () => ({ user: account, state: saved, lastSeen, protectedAccount }),
    save: async (_, state) => { saved = state; },
    clear: async () => { saved = undefined; },
    setDisabled: async (_, disabled) => { account.disabled = disabled; calls.push(disabled ? 'freeze' : 'restore'); },
    removeAccount: async () => { account = null; calls.push('delete auth'); },
    removeData: async () => { calls.push('delete data'); }
  };
  const mail = {
    send: async (_email, key) => { calls.push(key); return 'email-id'; },
    status: async () => delivery
  };
  const run = (now, allowDeletion = true) => processAccount(uid, store, mail, { now, allowDeletion });
  return {
    run, store, mail, calls,
    state: () => saved,
    visit: (when) => { lastSeen = when; },
    bounce: () => { delivery = 'failed'; },
    protect: () => { protectedAccount = true; }
  };
}

test('one notice and confirmed delivery before staged deletion', async () => {
  const f = fixture();
  assert.equal(addMonths(Date.parse('2026-08-31T00:00:00Z'), 6), Date.parse('2027-02-28T00:00:00Z'));
  assert.equal(await f.run(sixMonths - 1), 'skipped');
  assert.equal(await f.run(sixMonths), 'reminded');
  assert.equal(await f.run(sixMonths + DAY), 'delivered');
  assert.equal(await f.run(year - 1), 'waiting');
  assert.equal(await f.run(year, false), 'waiting');
  assert.equal(await f.run(year), 'freezing');
  assert.equal(await f.run(year + SESSION_DRAIN - 1), 'freezing');
  assert.equal(await f.run(year + SESSION_DRAIN), 'purged');
  assert.deepEqual(f.calls.slice(1), ['freeze', 'delete auth', 'delete data']);
});

test('an account already a year inactive still receives 30 days after delivery', async () => {
  const f = fixture();
  assert.equal(await f.run(year), 'reminded');
  assert.equal(await f.run(year + DAY), 'delivered');
  assert.equal(await f.run(year + 30 * DAY), 'waiting');
  assert.equal(await f.run(year + 31 * DAY), 'freezing');
});

test('activity or protection before deletion restores sign-in and keeps data', async () => {
  for (const changed of ['activity', 'role']) {
    const f = fixture();
    await f.run(sixMonths);
    await f.run(sixMonths + DAY);
    await f.run(year);
    if (changed === 'activity') f.visit(year + 1000);
    else f.protect();
    assert.equal(await f.run(year + SESSION_DRAIN), 'cancelled');
    assert.deepEqual(f.calls.slice(1), ['freeze', 'restore']);
  }
});

test('a bounced notice prevents deletion', async () => {
  const f = fixture();
  await f.run(sixMonths);
  await f.run(sixMonths + DAY);
  await f.run(year);
  f.bounce();
  assert.equal(await f.run(year + SESSION_DRAIN), 'cancelled');
  assert.equal(await f.run(year + DAY), 'review');
  assert.deepEqual(f.calls.slice(1), ['freeze', 'restore']);
});

test('ambiguous email retries keep one idempotency key and stop before it expires', async () => {
  const f = fixture();
  f.mail.send = async (_email, key) => { f.calls.push(key); throw new Error('timeout'); };
  await assert.rejects(f.run(sixMonths));
  await assert.rejects(f.run(sixMonths + DAY / 2));
  assert.equal(f.calls[0], f.calls[1]);
  assert.equal(await f.run(sixMonths + DAY), 'review');
  assert.equal(f.calls.length, 2);
});

test('a data cleanup failure after Auth deletion resumes safely', async () => {
  const f = fixture();
  await f.run(sixMonths);
  await f.run(sixMonths + DAY);
  await f.run(year);
  const removeData = f.store.removeData;
  f.store.removeData = async () => { throw new Error('offline'); };
  await assert.rejects(f.run(year + SESSION_DRAIN));
  assert.equal(f.state().phase, 'purging');
  f.store.removeData = removeData;
  assert.equal(await f.run(year + DAY), 'purged');
  assert.deepEqual(f.calls.slice(1), ['freeze', 'delete auth', 'delete data']);
});

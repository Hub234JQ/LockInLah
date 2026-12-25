export const DAY = 24 * 60 * 60 * 1000;
export const NOTICE_GRACE = 30 * DAY;
export const SESSION_DRAIN = 2 * 60 * 60 * 1000;

export function addMonths(when, count) {
  const due = new Date(when);
  const originalDay = due.getUTCDate();
  due.setUTCDate(1);
  due.setUTCMonth(due.getUTCMonth() + count);
  const lastDay = new Date(Date.UTC(due.getUTCFullYear(), due.getUTCMonth() + 1, 0)).getUTCDate();
  due.setUTCDate(Math.min(originalDay, lastDay));
  return due.getTime();
}

export function activityTime(user, lastSeen) {
  const { metadata } = user;
  const activity = [lastSeen, Date.parse(metadata.lastRefreshTime), Date.parse(metadata.lastSignInTime)]
    .filter(t => Number.isFinite(t) && t > 0);
  return activity.length ? Math.max(...activity, Date.parse(metadata.creationTime) || 0) : 0;
}

export function eligibleAccount(user) {
  return user.emailVerified && !!user.email && user.providerData.some(p => p.providerId === 'google.com');
}

export function deletionDate(activity, noticeDelivered) {
  return Math.max(addMonths(activity, 12), noticeDelivered + NOTICE_GRACE);
}

export function resendMail(apiKey, from) {
  async function request(path, method, extra = {}) {
    const response = await fetch('https://api.resend.com' + path, {
      ...extra, method, signal: AbortSignal.timeout(15_000),
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', ...extra.headers }
    });
    if (!response.ok) throw new Error('Resend ' + method + ' returned HTTP ' + response.status);
    return response.json();
  }

  return {
    async send(email, idempotencyKey) {
      const { id } = await request('/emails', 'POST', {
        headers: { 'Idempotency-Key': 'lockinlah-retention/' + idempotencyKey },
        body: JSON.stringify({
          from, to: [email], subject: 'Keep your LockInLah account active',
          text: [
            'Your LockInLah account has been inactive for at least six months.',
            'To keep your account, study progress, and settings, sign in with the same Google account at https://hub234jq.github.io/LockInLah/.',
            'If your account stays inactive, it becomes eligible for deletion after twelve months of inactivity and at least 30 days after this notice is delivered.',
            'If you no longer use LockInLah, you can let the account expire or delete it in Settings.'
          ].join('\n\n')
        })
      });
      if (typeof id !== 'string' || !id) throw new Error('Resend did not return a message ID');
      return id;
    },
    async status(id) {
      const message = await request('/emails/' + encodeURIComponent(id), 'GET');
      if (['delivered', 'opened', 'clicked'].includes(message.last_event)) return 'delivered';
      if (['bounced', 'failed', 'complained', 'suppressed', 'canceled'].includes(message.last_event)) return 'failed';
      return 'waiting';
    }
  };
}

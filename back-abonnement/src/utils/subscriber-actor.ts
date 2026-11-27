export function getSubscriberActor(ctx: {
  request: { headers: Record<string, string | string[] | undefined> };
}) {
  const accountId = ctx.request.headers['x-account-id'];
  const accountType = ctx.request.headers['x-account-type'];
  if (typeof accountId !== 'string' || !accountId || accountType !== 'subscriber') {
    return null;
  }
  return accountId;
}

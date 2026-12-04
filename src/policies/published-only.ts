// Reject explicit draft requests before Strapi's document service evaluates them.
export default (ctx: { query: Record<string, unknown>; request: { query: Record<string, unknown> } }) => {
  const status = ctx.request.query.status;
  if (status !== undefined && status !== 'published') return false;
  ctx.request.query = { ...ctx.request.query, status: 'published' };
  return true;
};

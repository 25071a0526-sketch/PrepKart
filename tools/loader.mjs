export async function resolve(spec, ctx, next) {
  if (spec.startsWith('.') && !/\.[a-z]+$/.test(spec)) return next(spec + '.js', ctx);
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  return next(url, url.includes('/src/') && url.endsWith('.js') ? { ...ctx, format: 'module' } : ctx);
}

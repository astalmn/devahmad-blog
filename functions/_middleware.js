// Isolate Pages preview aliases, even if preview bindings point at live D1.
export async function onRequest(context) {
  const host = new URL(context.request.url).hostname;
  if (host.endsWith('.devahmad-blog.pages.dev')) {
    return Response.json({ready:false,reason:'preview'}, {status:403,headers:{'Cache-Control':'no-store'}});
  }
  return context.next();
}

"""Pack Pages Functions for direct upload in a single advanced-mode module."""
import re
from pathlib import Path
def package(folder):
 src=['// DevAhmad | Cloudflare Pages advanced mode\nconst api=Object.create(null);']
 for f in sorted(Path('functions/api').glob('*.js')):
  body=f.read_text().replace("import { onRequestGet as editorStatus } from './editor-status.js';","const editorStatus=ctx=>api['/api/editor-status'].onRequestGet(ctx);")
  handlers=re.findall('export async function (onRequest[a-zA-Z]*)',body)
  assert handlers,f
  src.append("api['/api/"+f.stem+"']=(()=>{\n"+body.replace('export async function','async function')+"\nreturn {"+','.join(handlers)+"};})();")
 src.append("""export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 if(!path.startsWith('/api/'))return env.ASSETS.fetch(request);
 const route=api[path];if(!route)return new Response('Not found',{status:404});
 const method=request.method;
 const handler=route.onRequest||route['onRequest'+method.slice(0,1)+method.slice(1).toLowerCase()];
 if(!handler)return new Response('Method not allowed',{status:405});
 return handler({request,env,waitUntil:p=>ctx.waitUntil(p)})
}};""")
 (folder/'_worker.js').write_text('\n'.join(src))
 (folder/'_routes.json').write_text('{"version":1,"include":["/api/*"],"exclude":[]}')

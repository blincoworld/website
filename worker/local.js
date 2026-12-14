export async function local(request,env,url) {
  const path=url.pathname.slice('/api/local'.length);
  const fail=status=>Response.json({error:true},{status,headers:{'Cache-Control':'no-store'}});
  if(!['/options','/booking','/apply','/guide','/calendar','/records','/note'].includes(path)) return fail(404);
  if(path==='/options'?request.method!=='GET':request.method!=='POST'||request.headers.get('Origin')!==url.origin||
    request.headers.get('Content-Type')!=='application/json') return fail(403);
  try {
    const headers=new Headers({'X-Visitor-IP':request.headers.get('CF-Connecting-IP')||'unknown'});
    if(['/calendar','/records','/note'].includes(path)) headers.set('Authorization',request.headers.get('Authorization')||'');
    return await env.LOCAL_BUSINESS.fetch(new Request('https://local.internal'+path,{
      method:request.method,headers,body:request.body,signal:AbortSignal.timeout(10000)
    }));
  } catch {return fail(503)}
}

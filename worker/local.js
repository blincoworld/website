export async function local(request,env,url,ctx) {
  const path=url.pathname.slice('/api/local'.length);
  const fail=status=>Response.json({error:true},{status,headers:{'Cache-Control':'no-store'}});
  if(path==='/download'){
    if(request.method!=='GET')return fail(405);
    const pdf=await env.ASSETS.fetch(new Request(new URL('/assets/guides/the-leaky-business-refined.pdf',url)));
    if(pdf.status!==200||!pdf.headers.get('Content-Type')?.startsWith('application/pdf'))return fail(503);
    const receipt=request.headers.get('Cookie')?.match(/(?:^|;\s*)lb_guide=([^;]+)/)?.[1];
    if(receipt)ctx.waitUntil(Promise.resolve().then(()=>env.LOCAL_BUSINESS.fetch(
      new Request('https://local.internal/delivered',{method:'POST',headers:{'X-Guide-Receipt':receipt}})
    )).catch(()=>{}));
    const headers=new Headers(pdf.headers);
    headers.set('Content-Disposition','attachment; filename="the-leaky-business-refined.pdf"');
    headers.set('Cache-Control','private, no-store');
    return new Response(pdf.body,{headers});
  }
  if(!['/availability','/options','/booking','/apply','/guide','/client','/capacity','/calendar','/records','/note','/outbox'].includes(path)) return fail(404);
  if((path==='/options'||path==='/availability')?request.method!=='GET':request.method!=='POST'||request.headers.get('Origin')!==url.origin||
    request.headers.get('Content-Type')!=='application/json') return fail(403);
  try {
    const headers=new Headers({'X-Visitor-IP':request.headers.get('CF-Connecting-IP')||'unknown'});
    if(['/client','/capacity','/calendar','/records','/note','/outbox'].includes(path)) headers.set('Authorization',request.headers.get('Authorization')||'');
    return await env.LOCAL_BUSINESS.fetch(new Request('https://local.internal'+path,{
      method:request.method,headers,body:request.body,signal:AbortSignal.timeout(10000)
    }));
  } catch {return fail(503)}
}

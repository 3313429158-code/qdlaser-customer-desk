// Private deployment only. Require owner authentication at the gateway before routing GET or POST.
import {env} from 'cloudflare:workers'
const seed: unknown[] = []
function result(data:any,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})}
export async function GET(){
 const r=await env.DB!.prepare('SELECT rev,body FROM workspace WHERE id=1').first<{rev:number,body:string}>()
 return result(r?{rev:r.rev,rows:JSON.parse(r.body)}:{rev:0,rows:seed})
}
export async function POST(req:Request){
 if(req.headers.get('x-desk')!=='v1'||req.headers.get('sec-fetch-site')==='cross-site')return result({},403)
 const {rows,rev}=await req.json() as any
 if(!Number.isInteger(rev)||!Array.isArray(rows)||!rows.length||rows.some(p=>!p.id||!p.name||!p.code||!p.items?.length||p.items.some((s:any)=>!s.shop||!Array.isArray(s.skus)))||new Set(rows.map(x=>x.id)).size!==rows.length)return result({},400)
 const body=JSON.stringify(rows);if(new TextEncoder().encode(body).length>1750000)return result({},413)
 const r=await (rev===0?env.DB!.prepare('INSERT OR IGNORE INTO workspace (id,rev,body) VALUES (1,1,?)').bind(body):env.DB!.prepare('UPDATE workspace SET body=?,rev=rev+1 WHERE id=1 AND rev=?').bind(body,rev)).run()
 return r.meta.changes===1?result({rev:rev+1}):result({},409)
}

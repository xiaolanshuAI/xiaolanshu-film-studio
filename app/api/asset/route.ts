import {env} from 'cloudflare:workers'
export const dynamic='force-dynamic'
export async function POST(req:Request){
 if(req.headers.get('x-studio-upload')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 const size=Number(req.headers.get('content-length')||0)
 const limit=30*1024*1024
 if(size>limit)return new Response(null,{status:413})
 const blob=await req.arrayBuffer()
 if(!blob.byteLength||blob.byteLength>limit)return new Response(null,{status:413})
 const type=req.headers.get('content-type')||''
 const key=crypto.randomUUID()
 await env.BUCKET!.put(key,blob,{httpMetadata:{contentType:/^image\/(png|webp|jpeg|avif|gif)$/.test(type)?type:'application/octet-stream'}})
 return Response.json({key,size:blob.byteLength})
}
export async function GET(req:Request){
 const url=new URL(req.url)
 const key=url.searchParams.get('key')||''
 if(!/^[a-f0-9-]{36}$/.test(key))return new Response(null,{status:400})
 const obj=await env.BUCKET!.get(key)
 if(!obj)return new Response(null,{status:404})
 const type=obj.httpMetadata?.contentType||'application/octet-stream'
 const name=url.searchParams.get('file')
 return new Response(obj.body,{headers:{'Content-Type':type,'Cache-Control':'private,max-age=1800','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff','Content-Disposition':!name&&type.startsWith('image/')?'inline':"attachment; filename*=UTF-8''"+encodeURIComponent(name||'asset')}})
}

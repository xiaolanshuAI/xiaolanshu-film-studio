import {metrics,mayAdopt} from '../../bench.mjs'
import {env} from 'cloudflare:workers'
import {guard,ttl,uniqueTicket} from '../../lease.mjs'
import {z} from 'zod'
import {sequence,example,machines,stages,missing,engines,type Data,type Entry,type Task} from '../../model'
export const dynamic='force-dynamic'
function send(data:unknown,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})}
const err=(error:string,status=400)=>send({error},status)
const db=()=>env.DB!
const id=z.string().regex(/^[A-Za-z0-9-]{1,64}$/),str=z.string().max(12000),name=z.string().trim().min(1).max(100),mac=z.number().int().min(0).max(2)
const file=z.object({key:id,name:z.string().max(255),size:z.number().nonnegative()})
const proj=z.object({id,title:name,genre:name,ratio:name,duration:name,desc:str,cover:z.string().max(80),demo:z.boolean(),archived:z.boolean()})
const skill=z.object({id,name,version:name,body:str,enabled:z.boolean(),macs:z.array(mac).min(1).max(3),files:z.array(file).max(10)})
const task=z.object({id,localId:z.string().trim().max(128).optional(),pid:id,title:name,stage:z.enum(stages as [string,...string[]]),mac,review:mac,engine:z.number().int().min(0).max(3),prompt:str,refs:str,thumb:z.string().max(80),deps:z.array(id).max(100),skill:z.string().max(64),seconds:z.number().int().min(1).max(3600),params:str})
const take=z.object({
 id:id,when:z.number(),decision:z.enum(['选用','返修','留档']),label:name,name:z.string().max(300),bytes:z.number().nonnegative(),
 stats:z.object({alerts:z.array(z.object({at:z.number(),message:z.string().max(120)})).max(100),duration:z.number().nonnegative(),size:name,count:z.number(),drift:z.number(),reliable:z.number()}),
 ratings:z.record(z.string().max(30),z.enum(['通过','需改','不适用',''])),marks:z.array(z.object({at:z.number(),text:z.string().max(340)})).max(25),revision:str
})
async function load(){
 const query=()=>db().prepare("SELECT * FROM studio WHERE id='main'").first<{data:string,rev:number}>()
 let row=await query()
 if(!row){
 await db().prepare("INSERT OR IGNORE INTO studio (id,rev,data) VALUES ('main',1,?)").bind(JSON.stringify(example())).run()
 row=await query()
 }
 return {rev:row!.rev,data:JSON.parse(row!.data) as Data}
}
async function peers(){
 const result=await db().prepare("SELECT * FROM presence").all<{id:string,seen:number}>()
 return machines.map((_,i)=>result.results.find(r=>r.id===String(i))?.seen||0)
}
export async function GET(req:Request){
 const url=new URL(req.url)
 const rev=await db().prepare("SELECT rev FROM studio WHERE id='main'").first<number>('rev')
 const body=rev&&String(rev)===url.searchParams.get('rev')?{rev}:await load()
 return send({...body,peers:await peers()})
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return err('请求来源无效',403)
 try{
 const b=await req.json() as any
 const who=mac.safeParse(b.machine),actor=who.success?machines[who.data]:'控制台'
 const when=Date.now()
 if(b.mode==='pulse'){
 if(who.success)await db().prepare('INSERT INTO presence (id,seen) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen').bind(String(who.data),when).run()
 return send({ok:true})
 }
 const {data:d,rev}=await load()
 const conflict=()=>err('其他设备已经更新了工作台，请核对最新内容后重试。',409)
 if(rev!==b.rev)return conflict()
 const log=(action:string,title:string,pid='',task='',note='',files?:Entry['files'])=>d.events.unshift({actor,action,title,pid,task,when,note,files})
 const p=d.projects.find(p=>p.id===b.id)
 if(b.mode==='project'){
 const incoming=proj.parse(b.value)
 const old=d.projects.find(p=>p.id===incoming.id)
 if(old){Object.assign(old,incoming,{demo:old.demo,archived:old.archived});log('编辑项目',old.title,old.id)}
 else{
 d.projects.unshift({...incoming,demo:false,archived:false})
 
 const list=sequence(incoming,z.number().int().min(0).max(2).parse(b.preset),z.number().int().min(0).max(2).parse(b.engine))
 for(const t of list){if(!d.skills.some(s=>s.id===t.skill&&s.enabled))t.skill=''}
 d.tasks.unshift(...list)
 log('新建项目',incoming.title,incoming.id)
 }
 }else if(b.mode==='archive'&&p){
 p.archived=!p.archived;log(p.archived?'归档项目':'恢复项目',p.title,p.id)
 }else if(b.mode==='trial'){
 const sample=z.object({output:z.string().trim().min(1).max(4000),scores:z.array(z.number().int().min(1).max(5)).length(4),seconds:z.number().min(0).max(1e8),runs:z.number().int().positive(),fails:z.number().int().nonnegative()})
 const t=z.object({id,skill:id,base:name,previous:str,version:name,body:z.string().trim().min(1).max(10000),fixture:z.string().trim().min(1).max(2000),samples:z.array(sample).length(2),note:z.string().trim().min(1).max(2000),order:z.array(z.number().int().min(0).max(1)).length(2)}).parse(b.item)
 const s=d.skills.find(x=>x.id===t.skill)
 if(!s||s.version!==t.base||s.body!==t.previous||t.version===s.version||t.body===s.body.trim()||t.order[0]===t.order[1]||d.trials?.some(x=>x.id===t.id))return err('基线或版本不匹配，请重新核对')
 t.samples.forEach(metrics)
 d.trials=[{...t,status:'待决定',when},...(d.trials||[])]
 log('提交盲测',s.name,'','',t.version)
 }else if(b.mode==='decide'){
 const t=d.trials?.find(t=>t.id===b.id),s=d.skills.find(x=>x.id===t?.skill)
 if(!s||t.status!=='待决定'||typeof b.adopt!=='boolean')return err('评测已结束或不存在')
 if(b.adopt){
 if(!mayAdopt(s,t,b.confirmed===true))return err('原模板已变化或未确认')
 s.version=t.version;s.body=t.body
 }
 t.status=b.adopt?'已批准':'保留原版';t.decided=when
 log('盲测 · '+t.status,s.name,'','',t.version)
 }else if(b.mode==='skill'){
 const s=skill.parse(b.value)
 const old=d.skills.find(k=>k.id===s.id)
 if(old)Object.assign(old,s);else d.skills.unshift(s)
 log(old?'更新技能':'新增技能',s.name,'','','版本 '+s.version,s.files)
 }else if(b.mode==='task'){
 const input=task.parse(b.value),old=d.tasks.find(k=>k.id===input.id)
 if(!d.projects.find(p=>p.id===input.pid&&!p.archived)||old&&old.pid!==input.pid)return err('项目不可用')
 if(old&&[2,3].includes(old.status))return err('请先退回或重新开启节点')
 const visited=new Set<string>()
 function cycle(key:string):boolean{
 if(key===input.id)return true
 if(visited.has(key))return false
 visited.add(key)
 const t=d.tasks.find(x=>x.pid===input.pid&&x.id===key)
 return !t||t.deps.some(cycle)
 }
 if(input.deps.some(cycle))return err('前置节点不存在或形成了循环依赖')
 if(old&&old.status===1&&input.deps.some(id=>!d.tasks.find(t=>t.id===id&&t.status===3)))return err('进行中的任务不能添加未完成的前置节点')
 if(input.localId&&d.tasks.some(t=>t.id!==input.id&&t.localId===input.localId))return err('本地任务编号已使用')
 if(old?.status===1)return err('执行中请先标记阻塞再编辑或改派')
 const info=machines[input.mac]+' · '+engines[input.engine]
 const next:Task={status:0,result:'',files:[],...old,...input,when,rev:(old?.rev||0)+1}
 log(old?(old.mac!==input.mac?'改派节点':'编辑节点'):'新建节点',input.title,input.pid,input.id,info)
 if(old)Object.assign(old,next);else d.tasks.unshift(next)
 }else{
 const t=d.tasks.find(t=>t.id===b.id)
 if(!t||!d.projects.some(p=>p.id===t.pid&&!p.archived))return err('节点不可用')
 const note=str.parse(b.note||'').trim(),files=z.array(file).max(8).parse(b.files||[])
 const client=z.string().uuid().safeParse(b.client)
 const issue=guard(t,b.mode,who.success?who.data:-1,client.success?client.data:'',when,b.checked===true)
 if(issue)return err(issue)
 if(b.mode==='recordTake'){
 const item=take.parse(b.item)
 if(t.takes?.some(x=>x.id===item.id))return err('该版已保存')
 if(item.decision==='选用'&&(['人物与服饰','肢体与接触','运镜与构图','闪烁与形变','剧情与动作','技术规格'].some(k=>!['通过','不适用'].includes(item.ratings[k]))||!Object.values(item.ratings).includes('通过')))return err('请完成审片')
 t.takes=[{...item,when},...(t.takes||[])]
 log('审片 · '+item.decision,t.title,t.pid,t.id,item.label)
 }else if(['claim','renew','receipt'].includes(b.mode)){
 if(t.status!==1||!client.success)return err('请先签收节点')
 if(b.mode==='receipt'){
 const ticket=z.string().trim().min(1).max(128).parse(b.ticket)
 if(!uniqueTicket(d.tasks,ticket))return err('回执编号已使用，请查阅历史记录')
 const path=z.string().trim().min(1).max(400).parse(b.path)
 const hash=z.string().regex(/^(?:[0-9a-fA-F]{64})?$/).parse(b.hash)
 t.tickets=[...(t.tickets||[]),ticket]
 t.receipt=[ticket,path,hash].filter(Boolean).join(' · ')
 log('登记回执',t.title,t.pid,t.id,t.receipt)
 }else{
 t.lease={client:client.data,machine:t.mac,until:when+ttl}
 log(b.mode==='renew'?'签收续期':'核对后接管',t.title,t.pid,t.id)
 }
 }else{
 const transitions:Record<string,[number[],number,string]>={
 start:[[0,5,4],1,'开始处理'],submit:[[1],2,'提交审核'],approve:[[2],3,'审核通过'],reject:[[2],5,'退回修改'],block:[[0,1,5],4,'标记阻塞'],reopen:[[3],0,'重新开启'],comment:[[0,1,2,3,4,5],-1,'补充记录']}
 if(!Object.hasOwn(transitions,b.mode))return err('操作无效')
 const [from,to,action]=transitions[b.mode]
 if(!from.includes(t.status))return err('节点状态已变更')
 if(to>=1&&to<=3&&missing(t,d.tasks).length)return err('请先完成前置节点')
 if([4,5,-1,2].includes(to)&&!note&&(!files.length||[4,5].includes(to)))return err('请填写交付内容或处理说明')
 if(to===0&&d.tasks.some(n=>n.deps.includes(t.id)&&[1,2,3].includes(n.status)))return err('后续节点已启动，请先处理后续节点')
 if(to===1&&client.success)t.lease={machine:t.mac,client:client.data,until:when+ttl}
 if(to>=0&&to!==1)delete t.lease
 if(to===2){t.result=note;t.files=files}
 if(to===5||to===0)t.rev++
 if(to>=0)t.status=to
 if(to===3){ for(const next of d.tasks.filter(x=>x.deps.includes(t.id)&&x.status===0&&missing(x,d.tasks).length===0))log('前序已通过 · 等待签收',next.title,next.pid,next.id,machines[next.mac]+' · '+t.title+' · '+(t.receipt||t.result).slice(0,300)) }
 t.when=when
 log(action,t.title,t.pid,t.id,note,files)
 }
 }
 const data=JSON.stringify(d)
 if(new TextEncoder().encode(data).length>1850000)return err('记录容量不足，请将长文以附件形式提交。')
 const result=await db().prepare("UPDATE studio SET data=?, rev=rev+1 WHERE id='main' AND rev=?").bind(data,rev).run()
 return result.meta.changes?send({data:d,rev:rev+1}):conflict()
 }catch(e){return err(e instanceof z.ZodError?'请检查必填项、节点编号及字数限制。':'保存失败，请刷新重试。')}
}

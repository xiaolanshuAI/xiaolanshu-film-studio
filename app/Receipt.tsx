'use client'
import {useState,useEffect} from 'react'
import {useDesk} from './shared'
import {machines,type Task} from './model'
export function clientKey(){
 const key='xls-session-claim'
 let value=sessionStorage.getItem(key)
 if(!value){value=crypto.randomUUID();sessionStorage.setItem(key,value)}
 return value
}
export function Receipt({t}:{t:Task}){
 const {busy,save,machine,say}=useDesk()
 const [now,time]=useState(Date.now()),[client,C]=useState(''),[ticket,T]=useState(''),[path,P]=useState(''),[hash,H]=useState('')
 useEffect(()=>{C(clientKey());const i=setInterval(()=>time(Date.now()),5000);return()=>clearInterval(i)},[])
 const l=t.lease,active=l&&l.until>now,owner=active&&l?.client===client&&l?.machine===machine
 async function run(mode:string){
  if(mode==='claim'&&!confirm('已核对本机输出、队列与历史记录？接管不会重新提交生成。'))return
  if(await save({mode,id:t.id,client,checked:true,ticket:ticket.trim(),path:path.trim(),hash:hash.trim()})){T('');P('');H('');say('已更新签收记录，请重新核对节点')}
 }
 return <section className="takes">
 <strong>任务签收 · {t.localId||t.id}</strong>
 {t.status===1&&<><p>{active?machines[l.machine]+' 占用至 '+new Date(l.until).toLocaleTimeString('zh-CN'):'签收已失效或来自旧版，核对已有产物后可接管'} · 到期不会自动重跑</p>
 {owner?<><button disabled={busy} onClick={()=>run("renew")}>续期 30 分钟</button>
 <details><summary>登记生成或交付回执</summary>
 <input placeholder="生成任务编号或唯一交付编号" value={ticket} onChange={e=>T(e.target.value)}/>
 <input placeholder="成片文件名或共享相对路径" value={path} onChange={e=>P(e.target.value)}/>
 <input placeholder="可选 · SHA-256" value={hash} onChange={e=>H(e.target.value)}/>
 <button disabled={busy||!ticket.trim()||!path.trim()} onClick={()=>run("receipt")}>登记并查重</button></details></>:!active?<button disabled={busy||machine!==t.mac} onClick={()=>run("claim")}>核对后接管</button>:<small>请在原签收窗口提交或续期</small>}</>}
 {t.receipt&&<p>最近回执 · {t.receipt}</p>}
 </section>
}

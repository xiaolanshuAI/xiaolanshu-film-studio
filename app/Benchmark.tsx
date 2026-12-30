'use client'
import {useState} from 'react'
import {metrics,mayAdopt} from './bench.mjs'
import {useDesk,Modal,dump,Copier} from './shared'
import {uid} from './model'
const rubrics=['人物与环境一致性','动作与运镜执行','剧情信息保留','画面与节奏']
const fresh=()=>({output:'',scores:[0,0,0,0],seconds:'',runs:'1',fails:'0'})
export function Benchmark({close}:{close:()=>void}){
 const {data,busy,save,say}=useDesk()
 const [skill,S]=useState(data.skills[0]?.id),[version,V]=useState(''),[body,B]=useState(''),[fixture,F]=useState(''),[note,N]=useState('')
 const [base,L]=useState(''),[prior,P]=useState(''),[pair,R]=useState([fresh(),fresh()]),[order,O]=useState<number[]>([]),[error,E]=useState('')
 const s=data.skills.find(x=>x.id===skill)
 const patch=(i:number,x:any)=>R(pair.map((p,j)=>j===i?{...p,...x}:p))
 function begin(){
  if(!s||!version.trim()||s.version===version.trim()||!body.trim()||body.trim()===s.body.trim()||!fixture.trim()||pair.some(x=>!x.output.trim()))return E("请填入不同的候选版本、模板及同题两份结果")
  L(s.version);P(s.body)
  O(crypto.getRandomValues(new Uint8Array(1))[0]%2?[1,0]:[0,1]);E('')
 }
 async function finish(){
  try{
   const samples=pair.map(p=>{
    if([p.seconds,p.fails,p.runs].some(x=>x.trim()===''))throw Error("请填写两组实测数据")
    const result={...p,runs:+p.runs,seconds:+p.seconds,fails:+p.fails}
    metrics(result);return result
   })
   if(!note.trim())throw Error("请补充评审理由")
   if(await save({mode:'trial',item:{id:uid(),skill,base,previous:prior,version,body,fixture,samples,note,order}})){
    R([fresh(),fresh()]);O([]);V('');B('');N('');E('');say('已揭盲，等待本人决定')
   }
  }catch(e){E(String(e))}
 }
 const trials=(data.trials||[]).filter(t=>t.skill===skill)
 return <Modal title="技能盲测 · 人工审批" close={close} wide><div className="takes">
 <p>同一段剧本、输入素材与参数，分别用原模板和候选模板得到结果。仅记录评测，未批准不会替换。建议由另一人评分，避免从内容猜出版本。</p>
 {!order.length?<><select aria-label="评测技能" value={skill} onChange={e=>{S(e.target.value);B('');V('');R([fresh(),fresh()])}}>{data.skills.map(k=><option key={k.id} value={k.id}>{k.name} · {k.version}</option>)}</select>
 {s&&<><details><summary>当前模板 · {s.version}</summary><p>{s.body}</p><Copier value={s.body}/></details>
 <input placeholder="候选版本号" maxLength={60} value={version} onChange={e=>V(e.target.value)}/>
 <textarea rows={4} maxLength={10000} placeholder="候选模板全文" value={body} onChange={e=>B(e.target.value)}/>
 <textarea placeholder="固定测试条件 · 剧本、素材版本、模型、参数、随机种子" value={fixture} maxLength={2000} onChange={e=>F(e.target.value)}/>
 <div className="takegrid">{pair.map((p,i)=><label key={i}>{i?'候选':'原版'}结果<textarea rows={4} placeholder="粘贴匿名化输出或样片索引" maxLength={4000} value={p.output} onChange={e=>patch(i,{output:e.target.value})}/></label>)}</div>
 <button onClick={begin}>随机分配 A / B 并评分</button></>}
 <h3>评测记录 · {trials.length}</h3>
 {trials.map(t=><details key={t.id}><summary>{t.base} → {t.version} · {t.status}</summary>
 <p>{t.fixture}</p>
 {t.samples.map((v:any,i:number)=><p key={i}>{i?'候选':'原版'} · {t.order[0]===i?'A':'B'} · 均分 {metrics(v).mean} / 5 · {v.seconds} 秒 · 失败 {metrics(v).rate}%（{v.fails}/{v.runs}）</p>)}
 <p>{t.note}</p><details><summary>复核原稿和候选</summary><p>{t.previous}</p><p>{t.body}</p></details>
 <button onClick={()=>dump("技能盲测-"+t.version,t)}>导出对照</button>
 {t.status==='待决定'&&<div className="takebuttons"><button disabled={busy} onClick={()=>save({mode:'decide',id:t.id,adopt:false})}>保留原版</button>
 <button disabled={busy||!s||!mayAdopt(s,t,true)} onClick={()=>{if(window.confirm('确认以 '+t.version+' 替换站内指令模板？不会更改已安装技能或同步设备。'))save({mode:'decide',id:t.id,adopt:true,confirmed:true})}}>批准替换站内模板</button></div>}</details>)}
 </>:<><p>{fixture}</p><div className="takegrid">{order.map((i,k)=><div key={k}><h3>样本 {k?'B':'A'}</h3><p>{pair[i].output}</p>
 {rubrics.map((label,j)=><label key={j}>{label}<select value={pair[i].scores[j]} onChange={e=>patch(i,{scores:pair[i].scores.map((n,q)=>q===j?+e.target.value:n)})}><option value={0}>请选择</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>)}
 {(['seconds','runs','fails'] as const).map((key,q)=><label key={key}>{['平均耗时（秒）','试验次数','失败次数'][q]}<input type="number" min={0} value={pair[i][key]} onChange={e=>patch(i,{[key]:e.target.value})}/></label>)}</div>)}</div>
 <textarea value={note} maxLength={2000} onChange={e=>N(e.target.value)} placeholder="评分依据与风险"/>
 <button onClick={()=>O([])}>返回录入</button><button disabled={busy} onClick={finish}>提交评分并揭盲</button></>}
 <p role="alert">{error}</p></div></Modal>
}

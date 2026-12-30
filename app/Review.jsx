"use client"
import {useRef,useState,useEffect} from 'react'
import {probe} from './quality.mjs'
const checks=["人物与服饰","肢体与接触","运镜与构图","闪烁与形变","剧情与动作","技术规格"]
const blank=()=>({marks:[],ratings:{},label:""})
export function Review({brief,records,save,locked=false}){
 const [takes,T]=useState([blank(),blank(),blank()]),[side,S]=useState(0),[note,N]=useState(""),[error,E]=useState(""),[busy,B]=useState(false)
 const players=useRef([]),urls=useRef([]),now=takes[side]
 useEffect(()=>()=>{urls.current.forEach(u=>URL.revokeObjectURL(u))},[])
 function patch(i,change){T(all=>all.map((r,j)=>i===j?{...r,...change}:r))}
 function sync(at){players.current.forEach(v=>{if(v&&v.duration)v.currentTime=Math.min(v.duration,at)})}
 async function pick(i,f){
  if(!f)return
  const link=URL.createObjectURL(f)
  if(urls.current[i])URL.revokeObjectURL(urls.current[i])
  urls.current[i]=link
  T(list=>list.map((r,j)=>i===j?{...blank(),name:f.name,bytes:f.size,label:f.name.slice(0,75),url:link,scanning:true}:r))
  S(i);E("")
  try{const stats=await probe(link);if(urls.current[i]===link)patch(i,{stats,scanning:false})}
  catch(e){if(urls.current[i]===link)patch(i,{error:e.message,scanning:false})}
 }
 const revise=r=>[brief,"仅修改以下问题，保留其他已确认内容",...Object.entries(r.ratings).filter(([,x])=>x==="需改").map(([x])=>x),...r.marks.map(m=>m.at+"s · "+m.text)].join("\n")
 async function keep(decision){
  B(true);E("")
  const {url,scanning,...item}=now
  try{const result=await save({...item,id:crypto.randomUUID(),when:Date.now(),decision,revision:revise(item).slice(0,3500)})
   if(result===false)E("未保存，请核对最新版本")
   else E("已记录 · "+decision)
  }catch(e){E(e.message)}finally{B(false)}
 }
 const failed=Object.values(now.ratings).includes("需改")
 return <section className="takes">
 <h3>审片室 · 版本对比</h3><p>可选 1–3 条本机视频。仅保存文件名、指标与审片记录，不上传视频。采样为风险提示，不能替代全片复核。</p>
 <div className="takegrid">{takes.map((r,i)=><div key={i} className={side===i?"selectedTake":""}>
 <button onClick={()=>S(i)}>{String.fromCharCode(65+i)} · {r.label||"选择版本"}</button>
 <input type="file" accept="video/*" aria-label={"样片 "+(i+1)} onChange={e=>{pick(i,e.target.files[0]);e.target.value=""}}/>
 {r.url&&<video src={r.url} controls muted playsInline ref={v=>{players.current[i]=v}} onPlay={()=>S(i)}/>}
 {r.scanning?"抽帧中…":r.error|| (r.stats&&<small>{r.stats.size} · {r.stats.duration}s · {r.stats.count} 帧采样</small>)}
 </div>)}</div>
 <div className="takebuttons"><button onClick={()=>{sync(0);players.current.forEach(v=>v?.play().catch(()=>E("请手动播放")))}}>从头同播</button><button onClick={()=>players.current.forEach(v=>v?.pause())}>全部暂停</button><button onClick={()=>sync(players.current[side]?.currentTime||0)}>对齐选中时间</button></div>
 {now.stats&&<>
 <label>当前版本<input value={now.label} maxLength={80} onChange={e=>patch(side,{label:e.target.value})}/></label>
 <p>{now.stats.reliable?"背景位移估计 · 最大 "+now.stats.drift.toFixed(1)+" 格（96 × 54 采样）":"可追踪背景不足，位移需人工核验"} · {now.stats.alerts.length} 处提示</p>
 <div className="takebuttons">{now.stats.alerts.map((x,i)=><button key={i} onClick={()=>sync(x.at)}>{x.at}s · {x.message}</button>)}</div>
 <div className="takegrid">{checks.map(k=><label key={k}>{k}<select value={now.ratings[k]||""} onChange={e=>patch(side,{ratings:{...now.ratings,[k]:e.target.value}})}><option value="">未核验</option>{["通过","需改","不适用"].map(x=><option key={x}>{x}</option>)}</select></label>)}</div>
 <textarea value={note} maxLength={340} placeholder="在当前画面记录具体修改意见" onChange={e=>N(e.target.value)}/>
 <button disabled={!note.trim()||now.marks.length>=25} onClick={()=>{patch(side,{marks:[...now.marks,{at:+players.current[side].currentTime.toFixed(3),text:note.trim()}]});N("")}}>标记当前时间</button>
 {now.marks.map((m,i)=><div key={i}><button onClick={()=>sync(m.at)}>{m.at}s · {m.text}</button><button onClick={()=>patch(side,{marks:now.marks.filter((_,j)=>j!==i)})}>移除</button></div>)}
 {locked?<p>此项目已归档</p>:<div className="takebuttons">
 <button disabled={busy||!now.label.trim()||!!note.trim()} onClick={()=>keep("留档")}>保存该版</button>
 <button disabled={busy||!now.label.trim()||!!note.trim()||(!failed&&!now.marks.length)} onClick={()=>keep("返修")}>生成返修提示词</button>
 <button disabled={busy||!now.label.trim()||!!note.trim()||failed||!checks.every(k=>now.ratings[k])||!Object.values(now.ratings).includes("通过")} onClick={()=>keep("选用")}>选为最佳版</button></div>}
 </>}
 <p role="status">{error}</p>
 {records.map((r,i)=><details key={r.id}><summary>{r.decision==="选用"&&records.find(x=>x.decision==="选用")?.id===r.id?"★ 当前选用":r.decision} · {r.label} · {new Date(r.when).toLocaleString("zh-CN")}</summary>
 <p>{r.name} · {r.stats.size} · {r.stats.duration}s · {r.stats.alerts.length} 处采样提示</p>
 <p>{Object.entries(r.ratings).map(([k,v])=>k+" "+v).join(" / ")}</p>
 {r.marks.map((m,j)=><p key={j}>{m.at}s · {m.text}</p>)}
 {r.decision==="返修"&&<><textarea readOnly value={r.revision}/><button onClick={()=>navigator.clipboard.writeText(r.revision).then(()=>E("已复制")).catch(()=>E("请手动复制"))}>复制返修提示词</button></>}
 </details>)}
 </section>
}

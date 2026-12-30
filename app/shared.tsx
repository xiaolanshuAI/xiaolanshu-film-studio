'use client'
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {X,Upload,LoaderCircle,Download,Check,Copy,Workflow,ChevronDown,File,LockKeyhole} from 'lucide-react'
import {type FileRef,type Data,type Task,type Entry,engines,pic,missing,statuses} from './model'
export type Panel={kind:string,id?:string}
export type Ctx={msg:string,data:Data,machine:number,setMachine:(n:number)=>void,peers:number[],open:(kind:string,id?:string)=>void,close:()=>void,go:(view:string,id?:string)=>void,save:(body:Record<string,unknown>)=>Promise<boolean>,busy:boolean,say:(msg:string)=>void}
export const Context=createContext<Ctx>(null!)
export const useDesk=()=>useContext(Context)
export const timestamp=(when:number)=>new Date(when).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
export function relative(when:number){
 const n=Math.max(0,Math.floor((Date.now()-when)/60000))
 return n<1?'刚刚':n<60?n+' 分钟前':n<1440?Math.floor(n/60)+' 小时前':timestamp(when)
}
export function dump(title:string,content:unknown){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}))
 el.download=title+'.json'; el.click();setTimeout(()=>URL.revokeObjectURL(el.href),3000)
}
export function Copier({value,title='复制指令'}:{value:string,title?:string}){
 const [done,set]=useState(false);const {say}=useDesk()
 async function copy(){
 try{await navigator.clipboard.writeText(value)}
 catch{
 const t=document.createElement('textarea');t.value=value;(document.querySelector('dialog')||document.body).appendChild(t);t.select()
 const ok=document.execCommand('copy');t.remove()
 if(!ok){say('请选中文字后手动复制');return}
 }
 set(true);setTimeout(()=>set(false),1800)
 }
 return <button className="btn" type="button" onClick={copy}>{done?<Check/>:<Copy/>}{done?'已复制':title}</button>
}
export function Modal({title,close,children,wide=false}:{title:string,close:()=>void,children:ReactNode,wide?:boolean}){
 const {msg}=useDesk();const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal(); document.body.style.overflow='hidden'
 return ()=>{el.close();document.body.style.overflow=''}},[])
 return <dialog className={wide?'wide':''} ref={ref} onCancel={e=>{e.preventDefault();close()}} aria-label={title}>
 <div className="modalhead"><h2>{title}</h2><button className="icon" onClick={close} aria-label="关闭"><X/></button></div><div className="modalbody">{children}</div><div role="status" className={'notice '+(msg?'visible':'')}>{msg}</div></dialog>
}
export function Select({value,on,labels,label,first}:{value:number,on:(n:number)=>void,labels:string[]|readonly string[],label:string,first?:string}){
 return <span className="sel"><select aria-label={label} value={value} onChange={e=>on(+e.target.value)}>{first&&<option value={-1}>{first}</option>}{labels.map((t,i)=><option value={i} key={t+i}>{t}</option>)}</select><ChevronDown/></span>
}
export function Engine({i}:{i:number}){
 return <span className="engine">{i===3?<Workflow size={18}/>:<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
 {i===0?<><path d="M12 23q-4-9 7-21C6 3 1 11 6 18l6 5" fill="#70b6ff"/><path d="M12 23Q10 13 22 8q-1 11-10 15" fill="#8e7af8"/></>:i===1?<path d="M3 2h5v15h14v5H3zm8 0h5v8h6v4H11z" fill="#e2e4e7"/>:<g fill="none" strokeWidth="3.5" strokeLinecap="round"><path d="m2 15 4-6 4 6" stroke="#ff596f"/><path d="m9 14 4-7 4 7" stroke="#e353ba"/><path d="m16 14 3-5 3 6" stroke="#9b7fff"/></g>}</svg>}{engines[i]}{i===1&&<small>本地</small>}</span>
}
export function State({t}:{t:Task}){
 const {data}=useDesk()
 const locked=t.status===0&&missing(t,data.tasks).length>0
 return <span className={'badge b'+t.status}>{locked?<LockKeyhole size={13}/>:<i/>}{locked?'待前序':statuses[t.status]}</span>
}
export function Files({list}:{list:FileRef[]}){
 return <>{list.map(f=><a key={f.key} className="file" download={f.name} href={pic(f.key)+'&file='+encodeURIComponent(f.name)}><File/><span>{f.name}</span><small>{(f.size/1024/1024).toFixed(2)} MB</small><Download/></a>)}</>
}
export function Uploader({label='添加附件',on,image=false}:{label?:string,on:(file:FileRef)=>void,image?:boolean}){
 const [loading,set]=useState(false),[error,report]=useState('')
 async function handle(f:File){
 if(!f.size||f.size>30*1024*1024){report('请选择大小在 30 MB 以内的非空文件');return}
 if(image&&!/^image\/(png|webp|jpeg|avif|gif)$/.test(f.type)){report('请使用 JPG、PNG、WebP、AVIF 或 GIF 格式');return}
 set(true);report('')
 try{const r=await fetch('/api/asset',{method:'POST',headers:{'X-Studio-Upload':'1'},body:f});if(!r.ok)throw Error()
 const {key,size}=await r.json() as FileRef;on({key,size,name:f.name})
 }catch{report('上传未成功，请检查连接并重试')}finally{set(false)}
 }
 return <div className="upload"><label className="btn">{loading?<LoaderCircle className="spin"/>:<Upload/>}{loading?'上传中…':label}<input type="file" disabled={loading} accept={image?'image/jpeg,image/png,image/webp,image/avif,image/gif':undefined} onChange={e=>{const f=e.target.files?.[0];if(f)void handle(f);e.target.value=''}}/></label>{error&&<p className="error">{error}</p>}</div>
}
export function Attachments({list,set}:{list:FileRef[],set:(f:FileRef[])=>void}){
 return <div className="attach">{list.map(f=><div key={f.key} className="line"><Files list={[f]}/><button type="button" className="icon" title="移除此附件" onClick={()=>set(list.filter(x=>x.key!==f.key))}><X/></button></div>)}
 {list.length<8&&<div className="line"><Uploader on={f=>set([...list,f])}/><small>单个文件最多 30 MB</small></div>}</div>
}
export function Feed({events,on}:{events:Entry[],on?:(e:Entry)=>void}){
 return <div className="feed">{events.length===0&&<p className="muted">暂时没有操作记录</p>}{events.map((e,i)=><div className="entry" key={i}>
 <div className="line"><strong>{e.actor} · {e.action}</strong><small>{timestamp(e.when)}</small></div>
 {on&&(e.task?<button className="link" onClick={()=>on(e)}>{e.title}</button>:<p>{e.title}</p>)}{e.note&&<p>{e.note}</p>}<Files list={e.files||[]}/></div>)}</div>
}

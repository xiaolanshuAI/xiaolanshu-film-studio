'use client'
import {Review} from './Review'
import {Receipt,clientKey} from './Receipt'
import {useState,useEffect,useRef,type FormEvent} from 'react'
import {FileJson,Plus,Play,ChevronLeft,ChevronRight,Download,Clapperboard,Check,PenLine,Upload,Pause,Copy,Settings2,TriangleAlert,NotebookPen,MessageSquare,LockKeyhole,Archive,Workflow,Layers3,Clock3} from 'lucide-react'
import {machines,stages,statuses,engines,assignee,missing,type Task,type Data,type Project,type Skill,type FileRef,uid,makeTask,pic,covers,version} from './model'
import {useDesk,Modal,Attachments,Engine,State,Select,Copier,Files,Feed,Uploader,dump,type Panel} from './shared'

function CoverPicker({value,on}:{value:string,on:(v:string)=>void}){
 return <div className="picks">{(covers.includes(value)||!value?covers:[value,...covers]).map(src=><button type="button" aria-label="选择封面" className={value===src?'chosen':''} key={src} onClick={()=>on(src)}><img src={pic(src)} alt=""/>{value===src&&<Check/>}</button>)}<Uploader image label="上传图片" on={f=>on(f.key)}/></div>
}
export function Editors({panel,current}:{panel:Panel,current:Project}){
 const {data,close,open,save,go,busy}=useDesk()
 const {kind,id}=panel
 const old=data.projects.find(p=>p.id===id)
 if(kind==='archive'&&old)return <Modal title="归档项目" close={close}><p>归档《{old.title}》后，该项目将退出工作台和三机队列。记录和附件会保留，可在项目库恢复。</p>
 <div className="footer"><button className="btn" onClick={close}>取消</button><button className="btn primary" disabled={busy} onClick={async()=>{if(await save({mode:'archive',id}))close()}}>确认归档</button></div></Modal>
 if(kind==='history'&&old)return <Modal title={old.title+' · 交接记录'} close={close}><Feed events={data.events.filter(e=>e.pid===id)} on={e=>open('task',e.task)}/></Modal>
 if(kind==='project')return <ProjectEditor old={old}/>
 if(kind==='skill')return <SkillEditor old={data.skills.find(s=>s.id===id)}/>
 return <NodeEditor old={kind==='edit'?data.tasks.find(t=>t.id===id):undefined} project={old||current} initial={Number(kind.slice(4))||0}/>
}
function Footer({cancel,title='保存'}:{cancel:()=>void,title?:string}){
 const {busy}=useDesk()
 return <div className="footer"><button className="btn" type="button" onClick={cancel}>取消</button><button className="btn primary" disabled={busy}>{busy?'保存中…':title}</button></div>
}
function useFresh(obj:unknown){
 const ref=useRef(JSON.stringify(obj))
 return JSON.stringify(obj)===ref.current
}
const warning=<p className="warning">其他设备已修改该记录，请先复制你的改动，再关闭并重新打开。</p>
function ProjectEditor({old}:{old?:Project}){
 const {save,close,go}=useDesk()
 const [p,set]=useState<Project>(()=>old||{id:uid(),title:'',desc:'',ratio:'16:9',genre:'剧情短片',duration:'待定',cover:covers[0],archived:false,demo:false})
 const [preset,mode]=useState(1),[engine,change]=useState(0),fresh=useFresh(old)
 async function submit(e:FormEvent){e.preventDefault();if(fresh&&await save({mode:'project',value:p,preset,engine}))go('项目',p.id)}
 return <Modal title={old?'编辑项目':'新建项目'} close={close}>
 <form onSubmit={submit}>
 <label>项目名称<input required maxLength={80} placeholder="输入片名" autoFocus value={p.title} onChange={e=>set({...p,title:e.target.value})}/></label>
 <div className="cols three">{(['genre','duration','ratio'] as const).map((k,i)=><label key={k}>{['影片类型','目标时长','画幅'][i]}<input required maxLength={30} value={p[k]} onChange={e=>set({...p,[k]:e.target.value})}/></label>)}</div>
 <label>剧本梗概或制作要求<textarea rows={3} maxLength={12000} placeholder="记录角色、场景、画面风格和交付要求" value={p.desc} onChange={e=>set({...p,desc:e.target.value})}/></label>
 <div className="field">项目封面<CoverPicker value={p.cover} on={cover=>set({...p,cover})}/></div>
 {!old&&<><div className="cols"><label>初始流程<Select value={preset} on={mode} label="初始流程" labels={['空白项目','三机视频制作','三机文字演练']}/></label>{preset===1&&<label>初始生成工作流<Select value={engine} on={change} label="初始生成工作流" labels={engines.slice(0,3)}/></label>}</div>
 <p className="muted fine">{preset===1?'自动建立简报、剧本与分镜、镜头生成、剪辑、复核和归档节点。可在每个节点中改派设备或切换模型。':preset===2?'自动建立简报、编剧、文字剪辑单、复核、归档五个节点。':'创建后可手动建立任务与依赖。'}</p></>}
 {!fresh?warning:<Footer cancel={close} title={old?'保存修改':'创建项目'}/>}</form></Modal>
}
function SkillEditor({old}:{old?:Skill}){
 const {close,save}=useDesk()
 const [s,set]=useState<Skill>(()=>old||{id:uid(),name:'',body:'',version:'1.0',enabled:true,macs:[0,1,2],files:[]})
 const fresh=useFresh(old)
 async function submit(e:FormEvent){e.preventDefault();if(fresh&&await save({mode:'skill',value:s}))close()}
 return <Modal title={old?'管理技能':'新增技能'} close={close}><form onSubmit={submit}>
 <div className="cols"><label>技能名称<input maxLength={80} required value={s.name} onChange={e=>set({...s,name:e.target.value})}/></label><label>版本<input maxLength={60} required value={s.version} onChange={e=>set({...s,version:e.target.value})}/></label></div>
 <div className="field">适用设备<div className="checks">{machines.map((m,i)=><label key={m}><input type="checkbox" checked={s.macs.includes(i)} onChange={e=>set({...s,macs:e.target.checked?[...s.macs,i]:s.macs.filter(x=>x!==i)})}/>{m}</label>)}</div></div>
 <label>指令模板<textarea required rows={6} maxLength={10000} value={s.body} onChange={e=>set({...s,body:e.target.value})}/><small>可用变量　{'{项目} {编号} {本地编号} {节点} {设备} {工作流} {提示词}'}</small></label>
 <div className="line"><Copier value={s.body}/><label className="check"><input type="checkbox" checked={s.enabled} onChange={e=>set({...s,enabled:e.target.checked})}/>启用技能</label></div>
 <div className="field">技能包与说明文件<Attachments list={s.files} set={files=>set({...s,files})}/></div>
 <p className="muted fine">启用后可在匹配设备的节点引用该模板。上传的技能包供三台电脑下载，不会自动安装。</p>
 {!s.macs.length?<p className="error">请至少选择一台设备</p>:!fresh?warning:<Footer cancel={close}/>}</form></Modal>
}
function NodeEditor({old,project,initial}:{old?:Task,project:Project,initial:number}){
 const {data,save,open,close}=useDesk()
 const [t,set]=useState<Task>(()=>old||makeTask(project,{engine:initial,skill:initial===3?'studio':'director',stage:initial===3?'策划':'生成'}))
 const p=data.projects.find(p=>p.id===t.pid)!
 const live=data.projects.filter(p=>!p.archived)
 const edit=(patch:Partial<Task>)=>set({...t,...patch})
 const list=data.tasks.filter(k=>k.pid===p.id&&k.id!==t.id)
 const skills=data.skills.filter(s=>s.enabled&&s.macs.includes(t.mac))
 const skill=skills.find(s=>s.id===t.skill)
 const fresh=useFresh(old)
 const cancel=()=>old?open('task',old.id):close()
 async function submit(e:FormEvent){e.preventDefault();if(fresh&&await save({mode:'task',value:{...t,skill:skill?.id||''}}))open('task',t.id)}
 return <Modal title={old?'编辑与改派':'新建节点'} close={cancel} wide><form onSubmit={submit}>
 <div className="cols"><label>所属项目{old?<input disabled value={p.title}/>:<Select label="所属项目" value={live.indexOf(p)} labels={live.map(p=>p.title)} on={i=>edit({pid:live[i].id,deps:[]})}/>}</label>
 <label>节点名称<input required maxLength={90} autoFocus placeholder="例如 灯塔远景" value={t.title} onChange={e=>edit({title:e.target.value})}/></label></div>
 <div className="cols three"><label>工序<Select label="工序" value={stages.indexOf(t.stage)} labels={stages} on={i=>edit({stage:stages[i]})}/></label>
 <label>执行设备<Select label="执行设备" value={t.mac} labels={machines} on={mac=>edit({mac,review:mac===t.review?(mac+1)%3:t.review})}/></label>
 <label>审核设备<Select label="审核设备" value={t.review} labels={machines} on={review=>edit({review})}/></label></div>
 <div className="cols three"><label>工作流<Select label="工作流" value={t.engine} labels={['Seedance','LTX · 本地','MiniMax H3 · 本地','三机协同']} on={engine=>edit({engine})}/></label>
 <label>关联技能<Select label="关联技能" value={skills.findIndex(s=>s.id===t.skill)} labels={skills.map(s=>s.name)} first="不关联" on={i=>edit({skill:skills[i]?.id||''})}/></label>
 <label>镜头时长（秒）<input type="number" min={1} max={3600} required value={t.seconds||''} onChange={e=>edit({seconds:Number(e.target.value)})}/></label></div>
 <label>本地任务编号（可选）<input maxLength={128} value={t.localId||""} placeholder="填写共享区原有编号，方便跨机检索" onChange={e=>edit({localId:e.target.value})}/></label>
 <label>{t.engine===3?'任务要求':'镜头提示词'}<textarea rows={4} maxLength={12000} value={t.prompt} placeholder={['画面主体、动作时序、镜头运动、声音','主体和环境、动作、相机运动、连续性要求','主体身份、参考图分工、场景运动和声音','说明要完成的工作与验收标准'][t.engine]} onChange={e=>edit({prompt:e.target.value})}/></label>
 <div className="cols"><label>参考素材与连续性<input maxLength={2000} value={t.refs} placeholder="角色定妆、场景版本或共享路径" onChange={e=>edit({refs:e.target.value})}/></label><label>参数与交付要求<input maxLength={2000} value={t.params} placeholder={['画幅、运镜、音频要求','帧率、种子、分辨率、尾帧','参考编号、种子、分辨率','版本要求、交付目录'][t.engine]} onChange={e=>edit({params:e.target.value})}/></label></div>
 <div className="field">节点画面<CoverPicker value={t.thumb||p.cover} on={thumb=>edit({thumb})}/></div>
 {list.length>0&&<div className="field">前置节点 · {t.deps.length} 个<div className="checks scroll">{list.map(k=><label key={k.id}><input type="checkbox" checked={t.deps.includes(k.id)} onChange={e=>edit({deps:e.target.checked?[...t.deps,k.id]:t.deps.filter(x=>x!==k.id)})}/>{k.title}</label>)}</div></div>}
 {!fresh?warning:<Footer cancel={cancel} title={old?'保存修改':'创建节点'}/>}</form></Modal>
}
export function Story({tasks,p}:{tasks:Task[],p:Project}){
 const {close,open}=useDesk(),[idx,set]=useState(0),[playing,play]=useState(false)
 const shots=tasks.filter(t=>['生成','分镜'].includes(t.stage))
 const t=shots[idx]
 useEffect(()=>{if(!playing||!t)return;const timer=setTimeout(()=>{if(idx+1===shots.length)play(false);else set(idx+1)},t.seconds*1000);return ()=>clearTimeout(timer)},[playing,t?.id,idx,shots.length])
 return <Modal title={p.title+' · 分镜预览'} close={close} wide>{t?<div className="story">
 <img src={pic(t.thumb||p.cover)} alt={t.title}/><div className="between"><h3>{t.title}</h3><small>{idx+1} / {shots.length}　{t.seconds} 秒</small></div><p>{t.prompt||'该镜头尚未填写提示词'}</p><div className="between">
 <div className="line"><button className="icon" aria-label="上一个分镜" disabled={!idx} onClick={()=>set(idx-1)}><ChevronLeft/></button><button className="btn" onClick={()=>{if(!playing&&idx===shots.length-1)set(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'暂停':'播放分镜'}</button><button className="icon" aria-label="下一个分镜" disabled={idx===shots.length-1} onClick={()=>set(idx+1)}><ChevronRight/></button></div><button className="link" onClick={()=>open('task',t.id)}>查看节点</button></div>
 <div className="reel">{shots.map((shot,i)=><button key={shot.id} className={idx===i?'chosen':''} aria-label={shot.title} onClick={()=>set(i)}><img src={pic(shot.thumb||p.cover)} alt=""/></button>)}</div><small>按节点时长播放静态分镜，未设置画面时使用项目封面。</small></div>:<div className="blank">暂无分镜或生成节点<button className="btn primary" onClick={()=>open('node',p.id)}>新建节点</button></div>}</Modal>
}
function packet(t:Task,p:Project,data:Data){
 const skill=data.skills.find(s=>s.id===t.skill&&s.enabled&&s.macs.includes(t.mac))
 const fields:Record<string,string>={项目:p.title,节点:t.title,编号:t.id,本地编号:t.localId||"未填写，请核对",设备:machines[t.mac],工作流:engines[t.engine],提示词:t.prompt}
 const prompt=skill?.body.replace(/\{(项目|节点|编号|本地编号|设备|工作流|提示词)\}/g,(_,k)=>fields[k])||t.prompt
 const instruction=[p.demo?'【示例项目，仅用于演练】':'',prompt,'项目《'+p.title+'》 · '+t.title+' · '+version(t.rev),t.localId&&"本地任务 "+t.localId,'执行设备 '+machines[t.mac]+'，审核设备 '+machines[t.review],engines[t.engine]+' · '+p.ratio+(t.engine===3?'':' · '+t.seconds+' 秒'),t.refs&&'参考素材 '+t.refs,t.params&&'参数 '+t.params,...data.tasks.filter(x=>t.deps.includes(x.id)).map(x=>'前序「'+x.title+'」'+(x.status===3?x.result||'已完成':'尚未完成'))].filter(Boolean).join('\n')
 return {receipt:t.receipt,history:t.tickets,selected:t.takes?.find(r=>r.decision==='选用')?.label,format:'xls-web-handoff-1',project:p.title,demo:p.demo,node:t.id,localTaskId:t.localId||null,title:t.title,version:version(t.rev),stage:t.stage,engine:engines[t.engine],assignee:machines[t.mac],reviewer:machines[t.review],status:statuses[t.status],skill:skill?.name,skillVersion:skill?.version,aspect:p.ratio,seconds:t.seconds,prompt:t.prompt,references:t.refs,parameters:t.params,instruction}
}
const labels:Record<string,string>={start:'签收并开始',submit:'提交审核',block:'标记阻塞',approve:'审核通过',reject:'退回修改',reopen:'重新开启',comment:'添加记录'}
export function TaskView({t}:{t:Task}){
 const {data,open,close,save,busy,machine,say}=useDesk()
 const p=data.projects.find(p=>p.id===t.pid)!
 const [tab,setTab]=useState(0),[note,set]=useState(''),[files,store]=useState<FileRef[]>([]),[ask,confirm]=useState('')
 const deps=data.tasks.filter(x=>t.deps.includes(x.id)),blocked=missing(t,data.tasks),next=data.tasks.filter(x=>x.deps.includes(t.id))
 const events=data.events.filter(e=>e.task===t.id)
 const info=packet(t,p,data)
 const skill=data.skills.find(s=>s.id===t.skill&&s.enabled&&s.macs.includes(t.mac))
 const actions=[['start','block'],['submit','block'],['approve','reject'],['reopen'],['start'],['start','block']][t.status]
 const [initial,reset]=useState(t.when)
 const stale=initial!==t.when
 async function send(mode:string){
 if(stale||busy)return
 if(['submit','block','reject','comment'].includes(mode)&&!note.trim()&&(!files.length||['block','reject'].includes(mode))){say('请先填写交付内容或处理原因');return}
 if(['reopen','approve','reject'].includes(mode)&&ask!==mode){confirm(mode);return}
 if(mode==='start'&&(t.receipt||t.status===4)&&!window.confirm('已核对历史回执和生成队列，确认不会重复执行？'))return
 if(await save({mode,id:t.id,note,files,client:clientKey(),checked:true})){set('');store([]);confirm('');close()}
 }
 return <Modal title={t.title} close={close} wide>
 <div className="nodelead"><img src={pic(t.thumb||p.cover)} alt=""/><div className="grow"><div className="line"><State t={t}/><span>{version(t.rev)}</span><Engine i={t.engine}/></div><p>{p.title}{p.demo?'（示例）':''} · {t.stage}</p><small>{t.localId?"本地 "+t.localId+" · ":""}{t.id}</small></div>
 {![2,3].includes(t.status)&&!p.archived&&<button className="btn" onClick={()=>open('edit',t.id)}><PenLine/>编辑与改派</button>}</div>
 <div className="tabs">{['节点处理','工作流与指令','交接记录 ('+events.length+')','版本审片'].map((s,i)=><button key={s} className={tab===i?'on':''} onClick={()=>setTab(i)}>{s}</button>)}</div>
 {tab===0&&<div className="stack">
 <div className="assignment"><span>执行设备<strong>{machines[t.mac]}</strong></span><span>审核设备<strong>{machines[t.review]}</strong></span><span>当前操作端<strong>{machines[machine]||'控制台'}</strong></span></div>
 {!p.archived&&<Receipt t={t}/>}
 {t.prompt&&<div><h4>任务要求</h4><p className="copytext">{t.prompt}</p></div>}
 {(t.refs||t.params)&&<p className="muted">{[t.refs,t.params].filter(Boolean).join(' · ')}</p>}
 {deps.length>0&&<div><h4>前置节点</h4>{deps.map(k=><div className="dep" key={k.id}><button className="between" onClick={()=>open('task',k.id)}><span>{k.title}</span><State t={k}/></button>{k.status===3&&<><p>{k.result}</p><Files list={k.files}/></>}</div>)}</div>}
 {blocked.length>0&&<div className="warning"><LockKeyhole/>仍有 {blocked.length} 个前置节点未完成，全部通过后可开始。</div>}
 {(t.result||t.files.length>0)&&<div className="box"><h4>{[2,3].includes(t.status)?'交付内容':'上一版交付'}</h4><p>{t.result}</p><Files list={t.files}/></div>}
 {[4,5].includes(t.status)&&<div className="warning">{events.find(e=>['退回修改','标记阻塞'].includes(e.action))?.note}</div>}
 {next.length>0&&<div className="next"><span>下一步</span>{next.map(n=><button key={n.id} className="link" onClick={()=>open('task',n.id)}>{n.title} · {machines[assignee(n)]}</button>)}</div>}
 {!p.archived&&<><label>处理说明<textarea rows={3} maxLength={12000} value={note} onChange={e=>set(e.target.value)} placeholder="填写交付内容、共享路径、校验结果，或退回与阻塞原因"/></label>
 <Attachments list={files} set={store}/>
 {stale?<div className="warning">节点已更新，请核对后继续。<button onClick={()=>{reset(t.when);confirm('')}}>已核对</button></div>:ask?<div className="footer"><span>确认{labels[ask]}？</span><button className="btn" onClick={()=>confirm('')}>取消</button><button className="btn primary" disabled={busy} onClick={()=>send(ask)}>确认{labels[ask]}</button></div>:
 <div className="footer"><button className="btn" disabled={busy} onClick={()=>send('comment')}><MessageSquare/>添加记录</button>{actions.slice().reverse().map((mode,i)=><button key={mode} className={'btn '+(i===actions.length-1?'primary':'')} disabled={busy||!!blocked.length&&mode==='start'} onClick={()=>send(mode)}>{mode==='start'&&t.status===4?'解除阻塞并继续':labels[mode]}</button>)}</div>}</>}
 </div>}
 {tab===1&&<div className="stack"><div className="between"><h3>{skill?skill.name+' · '+skill.version:'节点执行说明'}</h3><Engine i={t.engine}/></div>
 <pre>{info.instruction}</pre><Files list={skill?.files||[]}/>
 <div className="actions"><Copier value={info.instruction}/>{t.prompt&&<Copier value={t.prompt} title="复制提示词"/>}<button className="btn" onClick={()=>dump(t.title+'-'+info.version,info)}><Download/>交接单</button></div>
 <p className="muted fine">交接单为站内 JSON 记录。请先核对前置任务，再到对应设备执行，完成后回到此处提交结果。</p>
 {(t.engine===1||t.engine===2)&&<Comfy t={t}/>}</div>}
 {tab===3&&<Review key={t.id} locked={p.archived} records={t.takes||[]} brief={t.prompt||t.title} save={(item:any)=>save({mode:"recordTake",id:t.id,item})}/>}
 {tab===2&&<Feed events={events}/>}
 </Modal>
}
function Comfy({t}:{t:Task}){
 const [flow,set]=useState<any>(null),[error,message]=useState(''),[target,change]=useState(-1)
 const inputs=flow?Object.entries(flow).flatMap(([k,v]:[string,any])=>Object.keys(v.inputs).filter(i=>typeof v.inputs[i]==='string').map(i=>({node:k,input:i,label:'#'+k+' · '+v.class_type+' / '+i}))):[]
 async function read(f:File){
 set(null);change(-1);message('')
 try{
 if(f.size>8*1024*1024)throw Error()
 const j=JSON.parse(await f.text())
 if(!j||Array.isArray(j)||!Object.values(j).length||!Object.values(j).every((v:any)=>v&&typeof v.class_type==='string'&&v.inputs&&typeof v.inputs==='object'&&!Array.isArray(v.inputs)))throw Error()
 set(j)
 }catch{message('未识别节点。请使用 ComfyUI 导出的 API 格式 JSON（8 MB 以内）。')}
 }
 return <div className="box stack"><h3>本地 ComfyUI 适配</h3><p className="muted">选择本机的 API 格式工作流，确认提示词输入位置。文件仅在此浏览器解析，导出后由本机执行。</p>
 <label className="btn upload"><FileJson/>选择 JSON<input type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=''}}/></label>
 {error&&<p className="error">{error}</p>}
 {flow&&(inputs.length?<><Select label="提示词输入" value={target} on={change} labels={inputs.map(i=>i.label)} first="选择提示词所在的输入框"/>{inputs[target]&&<><small>原内容</small><pre>{flow[inputs[target].node].inputs[inputs[target].input]||'空'}</pre><p>将替换为以下提示词</p><pre>{t.prompt||'请先在节点中填写提示词'}</pre>
 <button className="btn" disabled={!t.prompt} onClick={()=>{const copy=structuredClone(flow),x=inputs[target];copy[x.node].inputs[x.input]=t.prompt;dump(t.title+'-API',copy)}}>导出适配后的工作流</button></>}</>:<p>未找到可映射的文本输入。</p>)}</div>
}
export function WorkflowHub(){
 const {data,open}=useDesk()
 const [engine,choose]=useState(0)
 const ps=data.projects.filter(p=>!p.archived)
 const list=data.tasks.filter(t=>t.engine===engine&&ps.some(p=>p.id===t.pid))
 return <><div className="pageheading"><h1>工作流</h1>{ps.length>0&&<button className="btn primary" onClick={()=>open('node'+engine,ps[0].id)}><Plus/>新建节点</button>}</div>
 <div className="tabs workflow">{engines.map((s,i)=><button className={i===engine?'on':''} key={s} onClick={()=>choose(i)}><Engine i={i}/></button>)}</div>
 <div className="box guide"><h3>{['Seedance · 即梦','LTX · 本地工作流','MiniMax H3 · 本地工作流','小蓝书 · 三机交接'][engine]}</h3>
 <p>{['在节点的「工作流与指令」中复制提示词，到 Seedance 或即梦绑定素材，核对画幅、时长和声音后生成。','先核对帧率、种子和前镜尾帧。在节点的「工作流与指令」中可将提示词填入本地 ComfyUI 的 API 格式 JSON，再下载执行。','逐项标注角色、场景和道具参考。在节点的「工作流与指令」中复制提示词或映射到已有的 ComfyUI 工作流，再回到本机生成。','选择节点，复制本机指令或导出交接单，核对共享区的原任务编号与版本。执行后在站内提交结果，再由审核设备复核。'][engine]}</p></div>
 <h2 className="section">相关节点</h2><div className="table">{list.map(t=>{const p=ps.find(p=>p.id===t.pid)!;return <button className="flowrow" key={t.id} onClick={()=>open('task',t.id)}><img src={pic(t.thumb||p.cover)} alt=""/><span><strong>{t.title}</strong><small>{p.title}{p.demo?' · 示例':''} · {machines[assignee(t)]}</small></span><State t={t}/><ChevronRight/></button>})}{!list.length&&<div className="blank">暂无对应节点</div>}</div></>
}

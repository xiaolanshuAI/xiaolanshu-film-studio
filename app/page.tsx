'use client'
import {Benchmark} from './Benchmark'
import {useState,useRef,useEffect,useCallback} from 'react'
import {Bell,Search,Plus,Play,Clapperboard,Clock3,Ratio,ChevronLeft,ChevronRight,CloudCheck,CloudOff,RefreshCw,ChevronDown,SlidersHorizontal,Settings2,MonitorCog,Download,PenLine,Archive,RotateCcw,Network,Boxes,Folder,LayoutDashboard,Workflow,PanelTop,Monitor,BookOpen,Film,Ellipsis,TriangleAlert,Layers3,Check,ClipboardList,UserRoundCog} from 'lucide-react'
import {type Data,type Project,type Task,progress,empty,roles,machines,pic,statuses,engines,assignee,missing,version} from './model'
import {type Panel,Context,useDesk,State,Engine,relative,Select,dump,Feed,Modal} from './shared'
import {Editors,TaskView,WorkflowHub,Story} from './panels'

const pages=['工作台','项目库','三机协同','工作流','技能库']
const icons=[LayoutDashboard,Folder,Network,Workflow,Boxes]
const get=(key:string)=>{try{return localStorage.getItem('xls-'+key)||''}catch{return ''}}
const put=(key:string,x:string)=>{try{localStorage.setItem('xls-'+key,x)}catch{}}
export default function Page(){
 const [data,setData]=useState<Data>(empty),[machine,change]=useState(-1),[peers,setPeers]=useState<number[]>([0,0,0])
 const [view,setView]=useState('工作台'),[pid,select]=useState(''),[panel,show]=useState<Panel>({kind:''}),[busy,lock]=useState(false),[fault,bad]=useState(false),[loaded,ready]=useState(false),[msg,toast]=useState(''),[read,mark]=useState(0)
 const rev=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),inflight=useRef(false),saving=useRef(false)
 const say=useCallback((s:string)=>{if(timer.current)clearTimeout(timer.current);toast(s);timer.current=setTimeout(()=>toast(''),3800)},[])
 const live=data.projects.filter(p=>!p.archived)
 const p=live.find(x=>x.id===pid)||live[0]
 const close=()=>show({kind:''})
 function open(kind:string,id?:string){show({kind,id});if(kind==='feed'){mark(Date.now());put('read',String(Date.now()))}}
 function setMachine(n:number){change(n);put('mac',String(n));say(n<0?'已切换到控制台':'当前浏览器已设为 '+machines[n])}
 function choose(id:string){select(id);put('pid',id)}
 function go(page:string,id?:string){if(id)choose(id);setView(page);close();window.scrollTo(0,0)}
 const apply=useCallback((j:any)=>{if(j.data&&j.rev>rev.current){rev.current=j.rev;setData(j.data)}if(j.peers)setPeers(j.peers);bad(false);ready(true)},[])
 const sync=useCallback(async()=>{
 if(inflight.current)return
 inflight.current=true
 try{const r=await fetch('/api/studio?rev='+rev.current,{cache:'no-store'});if(!r.ok)throw Error()
 const j:any=await r.json();if(!j.rev)throw Error();apply(j)}catch{bad(true)}finally{inflight.current=false}
 },[apply])
 useEffect(()=>{
 const n=get('mac');if(['0','1','2'].includes(n))change(+n)
 select(get('pid'));mark(+get('read'));void sync()
 const reload=()=>{if(!document.hidden)void sync()}
 const tick=setInterval(reload,8000);window.addEventListener('focus',reload);document.addEventListener('visibilitychange',reload)
 const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!document.querySelector('dialog'))open('search')}}
 window.addEventListener('keydown',key)
 return ()=>{clearInterval(tick);window.removeEventListener('focus',reload);document.removeEventListener('visibilitychange',reload);window.removeEventListener('keydown',key)}
 },[sync])
 useEffect(()=>{
 if(machine<0)return
 const pulse=()=>{if(!document.hidden)fetch('/api/studio',{method:'POST',body:JSON.stringify({mode:'pulse',machine}),headers:{'Content-Type':'application/json'}}).then(r=>{if(!r.ok)throw Error();setPeers(prev=>prev.map((v,i)=>i===machine?Date.now():v))}).catch(()=>bad(true))}
 pulse();const t=setInterval(pulse,20000);document.addEventListener('visibilitychange',pulse)
 return ()=>{clearInterval(t);document.removeEventListener('visibilitychange',pulse)}
 },[machine])
 async function save(body:Record<string,unknown>){
 if(saving.current)return false
 if(document.querySelector('.upload input:disabled')){say('请等待附件上传完成');return false}
 saving.current=true;lock(true)
 try{
 const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev:rev.current,machine,...body})})
 const j:any=await r.json();if(!r.ok){if(r.status===409)await sync();say(j.error||'操作失败，请重试');return false}
 apply(j);say('已保存并同步到工作台');return true
 }catch{bad(true);say('网络异常，请刷新核对保存结果');return false}finally{lock(false);saving.current=false}
 }
 const group=p?data.tasks.filter(t=>t.pid===p.id):[]
 const all=data.tasks.filter(t=>live.some(p=>p.id===t.pid))
 const task=data.tasks.find(t=>t.id===panel.id)
 const current=pages.includes(view)?view:'项目库'
 const notice=<div role="status" className={'notice '+(msg?'visible':'')}>{msg}</div>
 return <Context.Provider value={{msg,data,machine,setMachine,peers,open,close,go,save,busy,say}}>
 <header><div className="wrap topline">
 <button className="brand" onClick={()=>go('工作台')}><img src="/favicon.svg" alt=""/>小蓝书</button>
 <nav>{pages.map((name,i)=>{const Icon=icons[i];return <button key={name} className={current===name?'active':''} onClick={()=>go(name)}><Icon/>{name}</button>})}</nav>
 <div className="tools"><button className="icon" title="搜索项目和节点 (⌘ K)" aria-label="全局搜索" onClick={()=>open('search')}><Search/></button>
 <button className="icon" aria-label="操作动态" title="操作动态" onClick={()=>open('feed')}><Bell/>{(data.events[0]?.when||0)>read&&<i/>}</button>
 <em/><button className="avatar" title="本机设置" aria-label="本机设置" onClick={()=>open('machine')}><img src="/s3.webp" alt=""/></button></div>
 </div></header>
 <main className="wrap">
 {!loaded?<div className="waiting">{fault?<><CloudOff/>无法加载工作台<button className="btn" onClick={sync}>重新连接</button></>:<><RefreshCw className="spin"/>正在同步工作台</>}</div>:<>
 {fault&&<div className="warning"><TriangleAlert/> 无法同步，当前显示上一次的记录。<button onClick={sync}>重试</button></div>}
 {view==='工作台'&&(p?<><Hero p={p} live={live} group={group} choose={choose}/>
 <div className="section"><div className="line"><h2>三机协同</h2><button className="sync" onClick={()=>{void sync();say('正在获取最新记录')}}>{fault?<><CloudOff/>连接中断</>:<><CloudCheck/>云端已同步</>}</button></div><button className="sub" onClick={()=>open('machine')}><Settings2/>{machine<0?'设备设置':machines[machine]}</button></div>
 <Machines list={group} selected={-1} choose={i=>open('device',String(i))}/><TaskList key={p.id} list={group} p={p}/></>:<EmptyProject/>)}
 {view==='项目库'&&<Projects/>}
 {view==='项目'&&(p?<Detail p={p} list={group} key={p.id}/>:<EmptyProject/>)}
 {view==='三机协同'&&<Collab list={all}/>}
 {view==='技能库'&&<Skills/>}
 {view==='工作流'&&<WorkflowHub/>}
 </>}
 </main>
 {panel.kind&&<div key={panel.kind+panel.id}>
 {panel.kind==='task'&&task?<TaskView t={task}/>:panel.kind==='story'&&p?<Story tasks={group} p={p}/>:panel.kind==='feed'?<Modal title="操作动态" close={close}><Feed events={data.events} on={e=>open('task',e.task)}/></Modal>:panel.kind==='search'?<SearchPanel/>:panel.kind==='machine'?<MachinePanel/>:panel.kind==='device'&&p?<Modal title={machines[Number(panel.id)]+' · '+p.title} close={close} wide><TaskList list={group.filter(t=>assignee(t)===Number(panel.id))} compact p={p}/></Modal>:<Editors panel={panel} current={p}/>}
 </div>}{!panel.kind&&notice}
 </Context.Provider>
}
function Hero({p,live,group,choose}:{p:Project,live:Project[],group:Task[],choose:(id:string)=>void}){
 const {go,open}=useDesk()
 const index=live.findIndex(k=>k.id===p.id)
 const flip=(n:number)=>choose(live[(index+n+live.length)%live.length].id)
 return <section className="hero">
 <img className="backdrop" key={p.id} src={pic(p.cover)} alt=""/>
 <div className="heroText"><div className="kicker"><i/>当前项目{p.demo&&<span>示例</span>}</div><h1>{p.title}</h1>
 <div className="meta"><span><Film/>{p.genre}</span><b/><span><Clock3/>{p.duration}</span><b/><span><Ratio/>{p.ratio}</span></div>
 <div className="cta"><button className="btn primary" onClick={()=>go('项目',p.id)}><Clapperboard/>进入项目</button>
 <button className="btn glass" onClick={()=>open('story')}><Play fill="currentColor"/>分镜预览</button></div></div>
 {live.length>1&&<div className="switcher"><span>{String(index+1).padStart(2,'0')}<b>/</b><em>{String(live.length).padStart(2,'0')}</em></span><button aria-label="上一个项目" onClick={()=>flip(-1)}><ChevronLeft/></button><button aria-label="下一个项目" onClick={()=>flip(1)}><ChevronRight/></button></div>}
 </section>
}
function Machines({list,selected,choose}:{list:Task[],selected:number,choose:(i:number)=>void}){
 const {peers}=useDesk()
 return <div className="machines">{machines.map((m,i)=>{
 const group=list.filter(t=>assignee(t)===i),done=group.filter(t=>t.status===3).length
 const online=Date.now()-peers[i]<55000
 return <button key={m} className={'machine '+(selected===i?'chosen':'')} onClick={()=>choose(i)} aria-label={'查看 '+m+' 的任务'}>
 <img className={'m'+i} src={'/m'+i+'.webp'} alt=""/>
 <div><div className="line"><h3>{m}</h3>{online&&<i className="online" title="网页活跃"/>}<ChevronRight className="tail"/></div>
 <p>{roles[i]}</p>
 <div className="meterline"><div className="meter"><i style={{width:progress(group)+'%'}}/></div><span>{done}<em> / {group.length}</em> 已完成</span></div></div></button>
 })}</div>
}
function Collab({list}:{list:Task[]}){
 const {open,machine,data}=useDesk()
 const [mac,set]=useState(-1),[sample,samples]=useState(false)
 const real=data.projects.some(p=>!p.demo&&!p.archived), demos=data.projects.some(p=>p.demo&&!p.archived)
 const shown=real&&!sample?list.filter(t=>data.projects.some(p=>!p.demo&&p.id===t.pid)):list
 return <><div className="pageheading"><h1>三机协同</h1><button className="btn" onClick={()=>open('machine')}><MonitorCog/>本机设置</button></div>
 <Machines list={shown} selected={mac} choose={i=>set(i===mac?-1:i)}/>
 <div className="summary"><span>{real&&!sample?"正式项目":"全部在制项目"} · {shown.filter(t=>t.status===3).length} / {shown.length} 个节点已完成</span>{real&&demos&&<label className="check"><input type="checkbox" checked={sample} onChange={e=>samples(e.target.checked)}/>包含示例</label>}{machine>=0&&<button className="link" onClick={()=>set(machine)}>只看本机</button>}</div>
 <TaskList key={String(sample)+real} hideDemo={real&&!sample} list={shown} selected={mac} selectMac={set}/></>
}
function MachinePanel(){
 const {close,machine,peers,setMachine,data}=useDesk()
 return <Modal title="设备设置" close={close}>
 <p className="muted">三台电脑用同一账号打开网站，各自选择对应设备。选择会保存在当前浏览器，用于标记操作来源。手机可保留控制台身份。</p>
 {[...machines,'控制台'].map((s,i)=>{const v=i===3?-1:i;return <button className={'choice '+(v===machine?'chosen':'')} key={s} onClick={()=>{setMachine(v);close()}}>
 {i===3?<UserRoundCog/>:<img src={'/m'+i+'.webp'} alt=""/>}
 <span><strong>{s}</strong><small>{i===3?'手机或其他设备':peers[i]?(Date.now()-peers[i]<55000?'网页活跃':'上次活跃 '+relative(peers[i])):'暂无网页连接记录'}</small></span>{machine===v&&<Check/>}</button>})}
 <p className="muted fine">网页活跃仅表示最近收到该设备的页面心跳。站内操作由你确认，不会远程启动本地软件。</p>
 <button className="btn" onClick={()=>dump('小蓝书工作台',data)}><Download/>导出全部记录</button></Modal>
}
function TaskList({list,p,compact=false,selected,selectMac,hideDemo=false}:{hideDemo?:boolean,list:Task[],p?:Project,compact?:boolean,selected?:number,selectMac?:(n:number)=>void}){
 const {data,open}=useDesk()
 const [search,query]=useState(''),[state,status]=useState(-1),[local,set]=useState(-1),[model,engine]=useState(-1),[more,toggle]=useState(false),[project,choose]=useState(-1)
 const mac=selected??local,change=selectMac??set
 const live=data.projects.filter(p=>!p.archived&&(!hideDemo||!p.demo))
 const rows=list.filter(t=>(mac===-1||assignee(t)===mac)&&(state===-1||(t.status===0&&missing(t,data.tasks).length?6:t.status)===state)&&(model===-1||t.engine===model)&&(project===-1||t.pid===live[project]?.id)&&matches(t,search))
 const reset=()=>{query('');status(-1);change(-1);engine(-1);choose(-1)}
 return <section className={'tasks '+(compact?'compact':'')}>
 <div className="section"><div className="line"><h2>任务节点</h2><small className="number">{rows.length}</small></div>
 <div className="filters">{!compact&&<Select label="负责设备" value={mac} on={change} labels={machines} first="全部设备"/>}
 <Select label="节点状态" value={state} on={status} labels={[...statuses,"待前序"]} first="全部状态"/>
 <button className={'icon filter '+(more||model!==-1||search||project!==-1?'chosen':'')} title="搜索与筛选" aria-label="搜索与筛选" onClick={()=>toggle(!more)}><SlidersHorizontal/></button>
 {!compact&&live.length>0&&<button className="btn add" onClick={()=>open('node',p?.id||live[project]?.id||live[0].id)}><Plus/>新建节点</button>}</div></div>
 {more&&<div className="more"><div className="searchbox"><Search/><input placeholder="搜索节点名称、编号、工序或提示词" autoFocus value={search} onChange={e=>query(e.target.value)}/></div>{!p&&<Select label="所属项目" value={project} on={choose} labels={live.map(p=>p.title)} first="全部项目"/>}<Select label="工作流" value={model} on={engine} labels={engines} first="全部工作流"/><button className="sub" onClick={reset}>清除筛选</button></div>}
 <div className="table"><div className="row labels"><span>节点名称</span><span>工作流</span><span>负责设备</span><span>状态</span><span>更新时间</span><span>操作</span></div>
 {rows.map(t=><TaskRow key={t.id} t={t} project={!p}/>)}
 {!rows.length&&<div className="blank">{list.length?'没有符合条件的节点':'暂无任务节点'}{!!list.length&&<button className="link" onClick={reset}>查看全部</button>}</div>}
 </div></section>
}
function matches(t:Task,s:string){return [t.title,t.id,t.localId,t.prompt,t.stage,t.result,t.refs,engines[t.engine],machines[assignee(t)],version(t.rev)].join(' ').toLowerCase().includes(s.trim().toLowerCase())}
function TaskRow({t,project}:{t:Task,project?:boolean}){
 const {data,open}=useDesk()
 const p=data.projects.find(p=>p.id===t.pid)!
 const done=t.status===3||missing(t,data.tasks).length>0
 return <button className="row taskrow" onClick={()=>open('task',t.id)}>
 <span className="taskname"><img src={pic(t.thumb||p.cover)} alt=""/><span><strong>{t.title}</strong><small>{project?p.title+(p.demo?' · 示例':''):(t.localId||t.stage)+'  ·  '+version(t.rev)}</small></span></span>
 <Engine i={t.engine}/><span className="owner">{machines[assignee(t)]}</span><State t={t}/><span className="time">{relative(t.when)}</span>
 <span className={'action '+(done?'quiet':'')}>{done?'查看':t.status===2?'审核':'处理'}<ChevronRight/></span></button>
}
function EmptyProject(){
 const {open,go}=useDesk()
 return <div className="blank big">暂无在制项目<div className="line"><button className="btn primary" onClick={()=>open('project')}>新建项目</button><button className="btn" onClick={()=>go('项目库')}>查看项目库</button></div></div>
}
function Projects(){
 const {open,data,go,save}=useDesk()
 const [archive,set]=useState(false)
 const list=data.projects.filter(p=>p.archived===archive)
 return <><div className="pageheading"><h1>项目库</h1><button className="btn primary" onClick={()=>open('project')}><Plus/>新建项目</button></div>
 <div className="tabs"><button className={!archive?'on':''} onClick={()=>set(false)}>制作中</button><button className={archive?'on':''} onClick={()=>set(true)}>已归档</button></div>
 <div className="cards">{list.map(p=>{const list=data.tasks.filter(t=>t.pid===p.id);return <article key={p.id}>
 <button className="cover" aria-label={p.title} onClick={()=>archive?open('history',p.id):go('项目',p.id)}><img src={pic(p.cover)} alt=""/></button>
 <div className="inner"><div className="between"><h3>{p.title}</h3>{p.demo&&<small>示例</small>}</div><p>{p.genre} · {p.duration} · {p.ratio}</p>
 <div className="meterline"><div className="meter"><i style={{width:progress(list)+'%'}}/></div>{progress(list)}%</div>
 <div className="between"><button className="link" onClick={()=>archive?open('history',p.id):go('项目',p.id)}>{archive?'交接记录':'进入项目'}</button>
 {archive?<button className="sub" onClick={async()=>{if(await save({mode:'archive',id:p.id}))set(false)}}><RotateCcw/>恢复</button>:<button className="sub" onClick={()=>open('archive',p.id)}><Archive/>归档</button>}</div></div>
 </article>})}</div>{!list.length&&<div className="blank">暂无{archive?'归档':'在制'}项目</div>}</>
}
function Detail({p,list}:{p:Project,list:Task[]}){
 const {open,go,data}=useDesk()
 return <><button className="sub back" onClick={()=>go('项目库')}><ChevronLeft/>项目库</button>
 <div className="details"><img src={pic(p.cover)} alt=""/><div><div className="line"><h1>{p.title}</h1>{p.demo&&<small>示例项目</small>}</div><p>{p.genre}　{p.duration}　{p.ratio}　·　已完成 {progress(list)}%</p><p>{p.desc}</p></div></div>
 <div className="actions"><button className="btn" onClick={()=>open('project',p.id)}><PenLine/>编辑项目</button><button className="btn" onClick={()=>open('story')}><Play/>分镜预览</button><button className="btn" onClick={()=>open('history',p.id)}><ClipboardList/>交接记录</button><button className="btn" onClick={()=>dump(p.title,{project:p,tasks:list,events:data.events.filter(e=>e.pid===p.id)})}><Download/>导出项目</button></div>
 <TaskList list={list} p={p}/></>
}
function Skills(){
 const [bench,showBench]=useState(false)
 const {data,open}=useDesk()
 const [filter,set]=useState(-1)
 return <><div className="pageheading"><h1>技能库</h1>{bench&&<Benchmark close={()=>showBench(false)}/>}<button className="btn" onClick={()=>showBench(true)}>技能盲测</button><button className="btn primary" onClick={()=>open('skill')}><Plus/>新增技能</button></div>
 <div className="between skillhead"><p className="muted">管理本机使用的指令模板、技能包和版本。</p><Select label="适用设备" labels={machines} value={filter} on={set} first="全部设备"/></div>
 <div className="cards">{data.skills.filter(s=>filter<0||s.macs.includes(filter)).map(s=><article key={s.id}><div className="inner skill"><div className="between"><Boxes/><small>{s.enabled?'已启用':'已停用'}</small></div><h3>{s.name}</h3><small>{s.version} · {s.macs.length===3?'全部设备':s.macs.map(n=>machines[n]).join('、')}</small><p>{s.body}</p><button className="btn" onClick={()=>open('skill',s.id)}>管理技能</button></div></article>)}</div></>
}
function SearchPanel(){
 const {data,open,go,close}=useDesk()
 const [s,set]=useState('')
 const ps=data.projects.filter(p=>!p.archived&&p.title.includes(s.trim()))
 const tasks=data.tasks.filter(t=>matches(t,s)&&data.projects.find(p=>p.id===t.pid&&!p.archived))
 const skills=data.skills.filter(k=>k.name.toLowerCase().includes(s.trim().toLowerCase()))
 return <Modal title="全局搜索" close={close}><div className="searchbox"><Search/><input autoFocus value={s} onChange={e=>set(e.target.value)} placeholder="搜索在制项目、节点编号、技能或提示词"/></div>
 <div className="results">{ps.map(p=><button key={p.id} onClick={()=>go('项目',p.id)}><Folder/>{p.title}<small>项目</small></button>)}{tasks.map(t=><button key={t.id} onClick={()=>open('task',t.id)}><Workflow/>{t.title}<small>{data.projects.find(p=>p.id===t.pid)?.title}</small></button>)}
 {skills.map(s=><button key={s.id} onClick={()=>open('skill',s.id)}><Boxes/>{s.name}<small>技能</small></button>)}{!ps.length&&!tasks.length&&!skills.length&&<div className="blank">没有找到匹配内容</div>}</div></Modal>
}

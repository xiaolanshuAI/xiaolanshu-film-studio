export const machines=['Mac mini','MacBook Air','ROG 枪神 9']
export const roles=['总控调度 · 归档','剧本策划 · 复核','本地渲染 · 剪辑']
export const engines=['Seedance','LTX','MiniMax H3','三机协同']
export const statuses=['待处理','进行中','待审核','已完成','已阻塞','已退回']
export const stages=['策划','编剧','分镜','生成','剪辑','复核','归档']
export const covers=['/sea.webp','/s5.webp','/s6.webp','/s1.webp','/s2.webp','/s3.webp','/s4.webp']
export type FileRef={key:string,name:string,size:number}
export type Project={id:string,title:string,desc:string,ratio:string,duration:string,genre:string,cover:string,demo:boolean,archived:boolean}
export type Task={lease?:{client:string,machine:number,until:number},receipt?:string,tickets?:string[],takes?:any[],id:string,localId?:string,pid:string,title:string,stage:string,mac:number,review:number,engine:number,status:number,prompt:string,refs:string,thumb:string,deps:string[],skill:string,seconds:number,params:string,rev:number,result:string,files:FileRef[],when:number}
export type Skill={id:string,name:string,version:string,body:string,macs:number[],enabled:boolean,files:FileRef[]}
export type Entry={when:number,actor:string,action:string,task:string,pid:string,title:string,note:string,files?:FileRef[]}
export type Data={trials?:any[],projects:Project[],tasks:Task[],skills:Skill[],events:Entry[]}
export const uid=()=>crypto.randomUUID()
export const pic=(src:string)=>covers.includes(src)?src:('/api/asset?key='+encodeURIComponent(src))
export const assignee=(t:Task)=>t.status===2?t.review:t.mac
export const missing=(t:Task,all:Task[])=>all.filter(j=>t.deps.includes(j.id)&&j.status!==3)
export const progress=(list:Task[])=>Math.round(100*list.filter(t=>t.status===3).length/(list.length||1))
export const version=(n:number)=>'v'+String(n).padStart(3,'0')
export const empty:Data={projects:[],tasks:[],skills:[],events:[]}
export const defaults:Skill[]=[
 {id:'studio',name:'小蓝书三机协同',version:'协作模板',body:'$xls-studio 继续本机。项目《{项目}》，站内节点 {编号}「{节点}」，本机角色 {设备}。本地任务编号 {本地编号}。只执行本机分工，先核对任务状态和前序交付。未匹配本地任务时暂停，不重复开单，不代签收。交付时列出版本、文件路径和校验结果。\n{提示词}',macs:[0,1,2],enabled:true,files:[]},
 {id:'director',name:'AI 影像导演',version:'3.1',body:'$direct-seedance-films 为《{项目}》拆解「{节点}」。分开记录已确认内容与创作提案，锁定角色、场景、动作与相机路径。输出{工作流}提示词、参考素材映射、参数和连续性检查项。\n{提示词}',macs:[1,2],enabled:true,files:[]},
 ...engines.slice(0,3).map((name,i)=>({id:'engine'+i,name:name+[' 镜头设计',' 本地续镜',' 多参考生成'][i],version:'1.0',body:['{提示词}\n按时间顺序描述主体、运镜与环境音。参考素材逐项标明职责，画幅和时长单列。','{提示词}\n核对前镜尾帧、起始帧和运动方向。记录本地工作流版本、种子、帧率和输出路径，检查接缝跳帧。','{提示词}\n分别绑定人物、环境、道具与动作参考，检查动作前后身份与道具的一致性。'][i],macs:i?[2]:[1,2],enabled:true,files:[]}))
]
export function makeTask(p:Project,patch:Partial<Task>={}):Task{
 return {id:uid(),localId:"",pid:p.id,title:'',stage:'生成',mac:2,review:1,engine:0,status:0,prompt:'',refs:'',thumb:'',deps:[],skill:'director',seconds:5,params:'',rev:1,result:'',files:[],when:Date.now(),...patch}
}
export function sequence(p:Project,preset:number,engine:number){
 const list:Task[]=[]
 const add=(title:string,stage:string,mac:number,model=3,prompt='')=>{
 const t=makeTask(p,{title,stage,mac,review:mac===1?0:1,engine:model,prompt,skill:model===3?'studio':'director',deps:list.length?[list[list.length-1].id]:[]})
 list.push(t);return t}
 if(!preset)return list
 add('项目简报','策划',0,3,p.desc)
 add('剧本与分镜','编剧',1)
 if(preset===1)add('镜头生成','生成',2,engine)
 add(preset===1?'剪辑与声音':'文字剪辑单','剪辑',2)
 add('交付复核','复核',1)
 add('版本归档','归档',0)
 return list
}
export function example():Data{
 const projects:Project[]=[
 {id:'ocean',title:'海雾散去时',genre:'剧情短片',duration:'03:40',ratio:'2.39:1',cover:covers[0],desc:'涨潮之前，她来到灯塔下，准备读完一封迟到了十年的信。',demo:true,archived:false},
 {id:'lane',title:'雨巷来信',genre:'叙事短片',duration:'01:30',ratio:'16:9',cover:covers[1],desc:'雨夜的街巷，送信人最后一次走过熟悉的老街。',demo:true,archived:false},
 {id:'geek',title:'末班信号',genre:'科幻短剧',duration:'03:40',ratio:'9:16',cover:covers[2],desc:'竖屏先导片的预演项目，用于演示三台电脑之间的制作交接。',demo:true,archived:false}]
 const p=projects[0]
 const all=sequence(p,1,0)
 const [brief,script,shot,cut,review,archive]=all
 const now=Date.now()
 Object.assign(brief,{status:3,result:p.desc,when:now-86400000})
 Object.assign(script,{status:3,result:'海浪空镜、迎风近景、远处灯塔、信纸特写。',when:now-79200000})
 Object.assign(shot,{title:'海岸空镜 · 破晓',thumb:covers[3],prompt:'黎明前，俯瞰浪花漫过黑色礁石。镜头沿海岸线缓慢向前，海面泛起冷蓝色微光，远处传来低沉的潮声。',status:1,when:now-420000,mac:0,seconds:8,rev:2})
 const face=makeTask(p,{title:'人物近景 · 回眸',prompt:'海风吹起黑发。她轻轻转头看向灯塔，镜头从侧后方推近，焦点落在眼睛上，保留清晨的冷暖反差。',engine:1,status:2,rev:3,result:'示例交付记录，复核发丝和视线方向。',thumb:covers[4],when:now-900000,deps:[script.id],params:'24 fps · 固定种子 42'})
 const light=makeTask(p,{title:'灯塔远景 · 晨雾',prompt:'清晨海雾逐渐散开，远处的灯塔熄灭。长焦固定机位，浪花从左向右掠过画面下方。',engine:2,thumb:covers[5],when:now-1800000,deps:[script.id]})
 const letter=makeTask(p,{title:'道具特写 · 旧信',prompt:'手指轻轻抚过被海水打湿的信纸。背景是虚焦的海面，近处听得到纸张摩擦声。',engine:0,status:3,result:'道具参考已确认（示例）。',thumb:covers[6],when:now-3900000,deps:[script.id],mac:1,review:0})
 cut.deps=[shot,face,light,letter].map(t=>t.id)
 for(const t of [cut,review,archive])t.when=now-86400000
 const tasks=[shot,face,light,letter,brief,script,cut,review,archive,...sequence(projects[1],1,1),...sequence(projects[2],1,2)]
 return {projects,tasks,skills:defaults,events:[shot,face,letter,script,brief].map(t=>({when:t.when,actor:'示例',pid:t.pid,title:t.title,action:statuses[t.status],task:t.id,note:t.result}))}
}

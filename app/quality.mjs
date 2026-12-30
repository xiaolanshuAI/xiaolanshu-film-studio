// Downsampled luminance measurements provide flags, not semantic grades.
export function inspect(frames,w=96,h=54){
 const alerts=[],diffs=[]
 let drift=0,reliable=0
 for(let i=0;i<frames.length;i++){
  const f=frames[i],a=f.data
  const avg=a.reduce((s,x)=>s+x,0)/a.length
  const flag=message=>alerts.push({at:f.at,message})
  if(avg<7||avg>249)flag("近黑或过曝")
  if(!i)continue
  const prev=frames[i-1].data,base=frames[0].data
  const delta=a.reduce((s,x,j)=>s+Math.abs(x-prev[j]),0)/a.length
  diffs.push(delta)
  if(delta<0.6&&diffs.at(-2)<0.6)flag("连续采样近静止")
  if(delta>48)flag("突变或剪切")
  // Require agreement between background patches to suppress subject motion.
  const votes={}
  for(const [x,y] of [[6,5],[w-25,5],[6,h-18],[w-25,h-18],[w/2-10,6]]){
   const scores=[]
   for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
    let d=0
    for(let j=0;j<12;j++)for(let k=0;k<19;k++){
     const pos=(y+j)*w+x+k
     d+=Math.abs(base[pos]-a[pos+dx+w*dy])
    }
    scores.push({dx,dy,d:d/228})
   }
   scores.sort((a,b)=>a.d-b.d)
   const best=scores[0]
   if(best.d>17||scores[1].d-best.d<.45)continue
   const key=best.dx+","+best.dy
   votes[key]=(votes[key]||0)+1
   if(votes[key]===3){reliable++;const shift=Math.hypot(best.dx,best.dy);drift=Math.max(drift,shift);if(shift>=1)flag("疑似构图平移 · "+key+" 格")}
  }
 }
 return {alerts,drift,reliable}
}
export async function probe(url){
 const v=document.createElement('video'),c=document.createElement('canvas')
 c.width=96;c.height=54;const ctx=c.getContext('2d',{willReadFrequently:true})
 const ready=event=>new Promise((ok,bad)=>{
  const end=()=>{clearTimeout(timeout);v.onerror=null;v['on'+event]=null}
  const fail=()=>{end();bad(Error("视频解码失败或超时，请换用浏览器支持的 MP4"))}
  const timeout=setTimeout(fail,12000)
  v.onerror=fail;v['on'+event]=()=>{end();ok()}
 })
 v.muted=true;v.preload='auto'
 try{
  const first=ready('loadeddata');v.src=url;await first
  if(!(v.duration>0&&Number.isFinite(v.duration)))throw Error("视频时长不可读")
  const frames=[],count=Math.min(32,Math.max(5,Math.ceil(v.duration*3)))
  for(let i=0;i<count;i++){
   if(i){const seek=ready('seeked');v.currentTime=(v.duration-Math.min(.04,v.duration/5))*i/(count-1);await seek}
   ctx.drawImage(v,0,0,96,54)
   const a=ctx.getImageData(0,0,96,54).data
   const data=Uint8Array.from({length:96*54},(_,j)=>(a[j*4]+a[j*4+1]*2+a[j*4+2])/4)
   frames.push({at:+v.currentTime.toFixed(3),data})
  }
  return {...inspect(frames),count,duration:+v.duration.toFixed(3),size:v.videoWidth+"×"+v.videoHeight}
 }finally{v.removeAttribute('src');v.load()}
}

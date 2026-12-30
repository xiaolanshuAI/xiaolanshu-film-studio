export const ttl=30*60*1000
export function guard(t,mode,device,client,now,checked=false){
 const l=t.lease
 if(mode==="start"||mode==="claim"){
  if(device!==t.mac)return "请在执行设备的本机设置中选择正确身份"
  if(!client)return "请刷新后签收"
  if(l&&l.until>now)return "该任务已被签收，不能重复领取"
  if((mode==="claim"||t.receipt||t.status===4)&&!checked)return "请先核对已有文件、回执和生成队列，确认不会重复执行"
 }else if(t.status===1&&["renew","submit","block","receipt"].includes(mode)){
  if(!l||l.until<=now)return "签收已到期，请核对输出后重新签收"
  if(l.client!==client||l.machine!==device)return "正在由其他执行窗口处理"
 }
 return ""
}
export function uniqueTicket(tasks,ticket){
 return !tasks.some(t=>t.tickets?.includes(ticket))
}

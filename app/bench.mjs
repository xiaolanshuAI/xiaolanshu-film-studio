export function metrics(sample){
 const {scores,seconds,runs,fails}=sample
 if(!Array.isArray(scores)||scores.length!==4||scores.some(n=>!Number.isInteger(n)||n<1||n>5)||!Number.isFinite(seconds)||seconds<0||!Number.isInteger(runs)||runs<1||!Number.isInteger(fails)||fails<0||fails>runs)throw Error("请填完评分、耗时和有效的失败次数")
 return {mean:scores.reduce((a,b)=>a+b,0)/4,rate:+(100*fails/runs).toFixed(1)}
}
export function mayAdopt(skill,trial,confirmed){
 return !!confirmed&&!!trial&&trial.status==="待决定"&&skill.id===trial.skill&&skill.version===trial.base&&skill.body===trial.previous
}

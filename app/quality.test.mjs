import assert from "node:assert/strict"
import {inspect} from "./quality.mjs"
let seed=12
const data=Uint8Array.from({length:96*54},()=>((seed=(seed*16807)%2147483647)%255))
const moved=data.map((v,i)=>data[i-2]||0)
const at=0
assert.equal(inspect([{at,data},{at:1,data:moved}]).drift,2)
assert.equal(inspect([{at,data},{at:1,data}]).drift,0)
assert.ok(inspect([0,1,2].map(at=>({at,data:new Uint8Array(96*54)}))).alerts.length>=4)
console.log('Quality flags passed')

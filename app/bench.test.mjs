import assert from 'node:assert/strict'
import {metrics,mayAdopt} from './bench.mjs'
assert.deepEqual(metrics({scores:[1,2,3,4],seconds:3,runs:5,fails:1}),{mean:2.5,rate:20})
assert.throws(()=>metrics({scores:[5,5,5,5],seconds:3,runs:1,fails:2}))
const s={id:'a',version:'1',body:'old'},trial={skill:'a',base:'1',previous:'old',status:'待决定'}
assert.ok(!mayAdopt(s,trial,false))
assert.ok(mayAdopt(s,trial,true))
assert.ok(!mayAdopt({...s,body:'changed'},trial,true))
console.log('Blind review guards passed')

import assert from 'node:assert/strict'
import {guard,uniqueTicket,ttl} from './lease.mjs'
const t={status:1,mac:2,lease:{until:ttl,client:"x",machine:2},tickets:["T1"]}
assert.ok(guard(t,"claim",2,"y",55,true))
assert.ok(guard(t,"submit",2,"y",55))
assert.equal(guard(t,"submit",2,"x",55),"")
assert.ok(guard(t,"submit",2,"x",ttl))
assert.ok(guard(t,"claim",2,"y",ttl))
assert.equal(guard(t,"claim",2,"y",ttl,true),"")
assert.ok(guard(t,"claim",1,"y",ttl,true))
assert.equal(uniqueTicket([t],"T1"),false)
assert.equal(uniqueTicket([t],"T2"),true)
console.log('Lease tests passed')

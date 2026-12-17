import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults, valid, shift, quantity} from './search.ts'
const now = Date.parse('2026-12-31T18:50Z')
const f = defaults(now)
test('Kazakhstan midnight and year boundary',()=>{
 assert.equal(f.date,'2027-01-01')
 assert.equal(shift('2028-02-28',1),'2028-02-29')
 assert.ok(valid(f,now))
})
test('reject stale time, impossible dates and unsupported filters',()=>{
 for (const patch of [{date:f.today},{date:'2027-02-29'},{time:'24:00'},{players:0},{duration:90},{city:''},{q:'x'.repeat(121)}])
   assert.equal(valid({...f,...patch},now),false)
})
test('Russian labels',()=>{
 assert.equal(quantity(1,'hours'),'1 час')
 assert.equal(quantity(5,'players'),'5 игроков')
})

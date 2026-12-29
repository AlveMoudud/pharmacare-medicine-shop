import {createServer} from 'vite'
import assert from 'node:assert/strict'
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
globalThis.window={addEventListener:()=>{}}
const vite=await createServer({server:{middlewareMode:true,hmr:false}})
try{
 const {db,sell,find,advance,date,adjust}=await vite.ssrLoadModule('/src/ledger.js')
 assert.equal(find(14).stock,0)
 assert.throws(()=>sell({14:1}))
 assert.throws(()=>sell({1:201}))
 assert.throws(()=>sell({8:1}))
 assert.throws(()=>sell({1:2},{pos:true,tender:1}))
 assert.equal(find(1).stock,200)
 const early={pid:1,id:'early',expiry:date(2),cost:1,qty:1,held:0}
 db.batches.push(early)
 const o=sell({1:201})
 assert.equal(o.alloc[0].batch,'early')
 assert.equal(find(1).stock,0)
 assert.throws(()=>sell({1:1}))
 assert.throws(()=>adjust(early,-1,'recount'))
 advance(o,true)
 assert.equal(find(1).stock,201)
 assert.throws(()=>advance(o,true))
 const next=sell({1:2})
 for(let i=0;i<5;i++)advance(next)
 assert.equal(find(1).stock,199)
 assert.equal(early.qty,0)
 console.log('Inventory scenarios passed')
}finally{await vite.close()}
process.exit(0)

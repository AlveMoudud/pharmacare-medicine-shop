import {randomUUID} from 'node:crypto'
import {guard} from './auth.js'
export const roles=['Owner','Admin','Shopkeeper','Cashier','Pharmacist','Courier','Accountant','Customer']
const rules={
 product:['Shopkeeper'],supplier:['Shopkeeper'],purchase:['Shopkeeper'],receive:['Shopkeeper'],adjust:['Shopkeeper'],transfer:['Shopkeeper'],payment:['Accountant'],expense:['Accountant'],salary:['Accountant'],attendance:['Shopkeeper','Pharmacist','Cashier','Courier','Accountant'],employee:[],settings:[],support:['Shopkeeper'],review:['Pharmacist'],assign:['Shopkeeper'],refund:['Accountant','Shopkeeper'],cancel:['Shopkeeper'],reconcile:['Accountant'],close:['Cashier'],returnVendor:['Shopkeeper']
}
export function can(role,action){
 if(action==='review')return role==='Pharmacist'
 if(action==='employee')return role==='Owner'
 return ['Owner','Admin'].includes(role)||rules[action]?.includes(role)
}
export const today=()=>new Date(Date.now()+21600000).toISOString().slice(0,10)
export const round=n=>Math.round(n*100)/100
const ensure=(ok,msg='Invalid entry')=>{if(!ok)throw Object.assign(Error(msg),{status:400})}
function str(s){ensure(typeof s==='string'&&s.trim()&&s.length<=240);return s.trim()}
function amount(n){ensure(Number.isFinite(n)&&n>0&&n<=1e8);return round(n)}
function units(n){ensure(Number.isSafeInteger(n)&&n>0&&n<=1000000);return n}
export const lots=p=>p.lots||[{code:'Opening',qty:p.stock,cost:0,expiry:'2099-12-31',site:'Main'}]
const valid=b=>b.site==='Main'&&b.expiry>today()
export const stock=p=>lots(p).reduce((v,b)=>v+(valid(b)?b.qty:0),0)
export async function debit(db,session,i){
 const p=await db.collection('products').findOne({_id:i.id},{session})
 if(!p||p.price!==i.price||p.rx||p.archived||stock(p)<i.n)throw Object.assign(Error('Stock changed'),{status:409})
 const rows=lots(p).sort((a,b)=>a.expiry.localeCompare(b.expiry));let left=i.n
 i.batches=[]
 for(const b of rows)if(valid(b)&&left&&b.qty){
 const qty=Math.min(left,b.qty);left-=qty;b.qty-=qty;i.batches.push({code:b.code,qty,cost:b.cost,expiry:b.expiry})
 }
 await db.collection('products').updateOne({_id:i.id},{$set:{lots:rows,stock:stock({...p,lots:rows})}},{session})
}
export function erp(app,db,client){
 const records=db.collection('records'),users=db.collection('users'),products=db.collection('products'),orders=db.collection('orders')
 app.get('/api/history',guard(),async(req,res)=>{
 const customer=req.user._id
 const history=await orders.find({customer,pos:{$ne:true}},{projection:{'lines.batches':0}}).sort({at:-1}).toArray()
 res.json({history,messages:await records.find({customer}).sort({at:-1}).toArray()})
 })
 app.post('/api/contact',guard(),async(req,res)=>{
 const {topic,body}=req.body
 ensure(['support','review','return'].includes(topic))
 await records.insertOne({_id:randomUUID(),customer:req.user._id,topic,body:str(body),at:new Date()})
 res.json({ok:true})
 })
 app.use('/api/erp',guard(...roles.filter(x=>x!=='Customer')))
 app.get('/api/erp',async(req,res)=>{
 const role=req.user.role,finance=can(role,'expense'),inventory=can(role,'adjust')
 const actions=Object.keys(rules).filter(a=>can(role,a))
 const topics=['support','review','return'].filter(x=>can(role,x==='return'?'refund':x))
 const eligible=actions.filter(x=>!['support','review'].includes(x))
 const rows=await records.find({$or:[{topic:{$in:topics}},{type:{$in:eligible}},{type:'settings'}]}).sort({at:-1}).limit(1000).toArray()
 const people=can(role,'employee')||can(role,'assign')||finance?await users.find({}, {projection:{email:1,role:1,disabled:1,created:1}}).toArray():[]
 const catalog=inventory?(await products.find().toArray()).map(p=>({...p,lots:lots(p),stock:stock(p)})):[]
 res.json({actions,rows,people,catalog})
 })
 app.post('/api/erp/:type',async(req,res)=>{
 const type=req.params.type,role=req.user.role,x=req.body
 if(!Object.hasOwn(rules,type)||!can(role,type))return res.status(403).json({error:'Forbidden'})
 const event={_id:randomUUID(),type,actor:req.user.email,at:new Date()}
 await client.withSession(session=>session.withTransaction(async()=>{
 const opt={session}
 const get=async(filter)=>{const row=await records.findOne(filter,opt);ensure(row,'Record unavailable');return row}
 switch(type){
 case 'employee':{
 ensure(roles.includes(x.role)&&x.role!=='Owner'&&x.id!=='owner')
 const id=str(x.id)
 ensure((await users.updateOne({_id:id},{$set:{role:x.role,disabled:!!x.disabled,shift:String(x.shift||'').slice(0,60)}},opt)).matchedCount)
 await db.collection('sessions').deleteMany({uid:id},opt)
 Object.assign(event,{id,role:x.role,disabled:!!x.disabled,shift:x.shift});break}
 case 'supplier':Object.assign(event,{name:str(x.name),contact:str(x.contact)});break
 case 'product':{
 const id=x.pid?units(x.pid):(await products.find({},opt).sort({id:-1}).limit(1).next()).id+1
 ensure(Number.isInteger(x.group)&&x.group>=0&&x.group<6)
 const data={id,name:str(x.name),bn:str(x.bn),brand:str(x.brand),type:str(x.form),price:amount(x.price),group:x.group,rx:!!x.rx,archived:!!x.archived,sku:str(x.sku),rack:str(x.rack),min:units(x.min)}
 ensure(!await products.findOne({sku:data.sku,id:{$ne:id}},opt),'Duplicate SKU')
 await products.updateOne({_id:id},{$set:data,$setOnInsert:{stock:0,lots:[]}},{session,upsert:!x.pid})
 Object.assign(event,{pid:id,name:data.name});break}
 case 'purchase':{
 const supplier=await get({_id:str(x.supplier),type:'supplier'})
 ensure(await products.findOne({_id:units(x.pid)},opt))
 Object.assign(event,{supplier:supplier.name,pid:x.pid,qty:units(x.qty),cost:amount(x.cost),received:0,paid:0,returned:0});break}
 case 'payment':{
 const po=await get({_id:str(x.po),type:'purchase'})
 const value=amount(x.amount)
 ensure(value<=round((po.received-po.returned)*po.cost-po.paid),'Amount exceeds supplier balance')
 await records.updateOne({_id:po._id},{$inc:{paid:value}},opt);Object.assign(event,{amount:value,po:po._id});break}
 case 'receive':case 'adjust':case 'transfer':case 'returnVendor':{
 const po=type==='receive'?await get({_id:str(x.po),type:'purchase'}):null
 const pid=po?.pid||units(x.pid),qty=units(x.qty)
 const p=await products.findOne({_id:pid},opt);ensure(p)
 const rows=lots(p),code=str(x.code)
 if(po){
 ensure(po.received+qty<=po.qty&&/^\d{4}-\d\d-\d\d$/.test(x.expiry)&&x.expiry>today()&&!rows.some(b=>b.code===code),'Check quantity, unique batch and expiry')
 rows.push({code,qty,expiry:x.expiry,cost:po.cost,site:'Main',po:po._id})
 await records.updateOne({_id:po._id},{$inc:{received:qty}},opt)
 event.po=po._id
 }else{
 const b=rows.find(b=>b.code===code);ensure(b&&b.qty>=qty,'Check batch and quantity')
 b.qty-=qty
 event.reason=str(x.reason)
 if(type==='returnVendor'){
 const invoice=await get({_id:str(b.po),type:'purchase'})
 await records.updateOne({_id:invoice._id},{$inc:{returned:qty}},opt)
 }else{
 const site=type==='adjust'?'Quarantine':str(x.site)
 ensure(b.site!=='Quarantine'&&site!==b.site)
 rows.push({...b,site,qty,code:code.slice(0,32)+'-'+event._id.slice(0,6)});event.site=site
 }
 }
 await products.updateOne({_id:pid},{$set:{stock:stock({...p,lots:rows}),lots:rows}},opt)
 Object.assign(event,{pid,code,qty});break}
 case 'salary':case 'expense':case 'close':{
 Object.assign(event,{amount:amount(x.amount),reason:str(x.reason)})
 if(type==='salary'){event.employee=str(x.id);event.month=str(x.month);ensure(!await records.findOne({type,employee:event.employee,month:event.month},opt),'Already paid');event._id='pay-'+event.employee+'-'+event.month}
 break}
 case 'attendance':event.shift=str(x.shift);break
 case 'settings':{
 ensure([x.tax,x.percent].every(n=>Number.isFinite(n)&&n>=0&&n<=100))
 Object.assign(event,{tax:x.tax,percent:x.percent,coupon:str(x.coupon),city:amount(x.city),outside:amount(x.outside)});break}
 case 'review':case 'support':{
 const ticket=await get({_id:str(x.id)})
 ensure(ticket.topic===type||type==='support'&&ticket.topic==='return')
 await records.updateOne({_id:ticket._id},{$set:{reply:str(x.reply),answered:new Date()}},opt);event.id=ticket._id;break}
 default:{
 const o=await orders.findOne({_id:str(x.id)},opt);ensure(o)
 const changes={}
 if(type==='assign'){ensure(o.status!=='Delivered'&&!o.closed);const u=await users.findOne({_id:str(x.driver),role:'Courier',disabled:{$ne:true}},opt);ensure(u);changes.driver=u._id}
 if(type==='reconcile'){ensure(o.status==='Delivered'&&!o.matched);changes.matched=true}
 if(type==='cancel'||type==='refund'){
 ensure(!o.closed&&(type==='cancel'?['Placed','Packed'].includes(o.status):o.status==='Delivered'))
 changes.status=type==='cancel'?'Cancelled':'Refunded';changes.closed=true;event.reason=str(x.reason)
 for(const i of o.lines){
 const p=await products.findOne({_id:i.id},opt),rows=lots(p)
 for(const b of i.batches||[]){
 if(type==='cancel'){const original=rows.find(r=>r.code===b.code);ensure(original);original.qty+=b.qty}
 else rows.push({...b,code:'RET-'+randomUUID(),site:'Quarantine'})
 }
 await products.updateOne({_id:i.id},{$set:{lots:rows,stock:stock({...p,lots:rows})}},opt)
 }
 }
 await orders.updateOne({_id:o._id},{$set:changes},opt);event.id=o._id
 }}
 await records.insertOne({...event},opt)
 }))
 res.json({ok:true})
 })
}

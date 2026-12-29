import React,{useState,useEffect} from 'react'
const schema={
 product:['pid?','name','bn','sku','brand','form','group','price','min','rack','rx','archived'],
 supplier:['name','contact'],purchase:['supplier','pid','qty','cost'],receive:['po','code','qty','expiry'],returnVendor:['pid','code','qty'],adjust:['pid','code','qty','reason'],transfer:['pid','code','qty','site','reason'],payment:['po','amount'],employee:['id','role','shift','disabled'],salary:['id','month','amount','reason'],attendance:['shift'],expense:['reason','amount'],close:['amount','reason'],settings:['coupon','percent','tax','city','outside'],assign:['id','driver'],refund:['id','reason'],cancel:['id','reason'],reconcile:['id'],support:['id','reply'],review:['id','reply']
}
const names={product:'Products',supplier:'Suppliers',purchase:'Purchase orders',receive:'Receive stock',payment:'Supplier payments',adjust:'Quarantine',transfer:'Transfer',returnVendor:'Purchase returns',employee:'People & roles',attendance:'Attendance',expense:'Expenses',salary:'Payroll',close:'Close register',review:'Prescription inquiries',assign:'Assign delivery',refund:'Refund',cancel:'Cancel order',reconcile:'Match payment',settings:'Tax & offers',support:'Support',pos:'Point of sale',stock:'Batch inventory',reports:'Reports',activity:'Activity',overview:'Overview'}
const bangla=['পণ্য','সরবরাহকারী','ক্রয়াদেশ','মজুত গ্রহণ','পরিশোধ','পৃথক রাখুন','স্থানান্তর','ক্রয় ফেরত','কর্মী ও ভূমিকা','উপস্থিতি','খরচ','বেতন','কাউন্টার বন্ধ','প্রেসক্রিপশন অনুরোধ','ডেলিভারি','ফেরত','বাতিল','পেমেন্ট মিলান','কর ও অফার','সহায়তা','বিক্রয় কাউন্টার','ব্যাচ মজুত','প্রতিবেদন','কার্যক্রম','সারসংক্ষেপ']
const labels={pid:'Product',id:'Record',po:'Purchase order',code:'Lot code',min:'Reorder threshold',form:'Product type',bn:'Bangla name',qty:'Units',rx:'Prescription only',city:'Dhaka fee',outside:'Outside Dhaka fee',percent:'Coupon %',tax:'Tax %',site:'Destination',reason:'Description / reason',close:'Cash count'}
const numeric=['price','min','qty','cost','amount','tax','percent','city','outside','group','pid']
const groups=['Medicines','First aid','Devices','Personal care','Hygiene','Daily living']
export default function Workspace({me,config,api,run,orders,products,refresh,t,cash,busy,children}){
 const [data,set]=useState(null),[tab,show]=useState('overview'),[fields,fill]=useState({}),[notice,say]=useState(''),[q,search]=useState(''),[bag,cart]=useState({}),[receipt,print]=useState(null),[ref,reset]=useState(crypto.randomUUID())
 async function reload(){set(await api('erp'))}
 useEffect(()=>{reload().catch(e=>say(e.message))},[orders])
 if(!data)return <p>{notice||'…'}</p>
 const {actions,rows,people,catalog}=data
 const title=k=>t(names[k]||k,bangla[Object.keys(names).indexOf(k)]||k)
 const tabs=['overview',...(['Owner','Admin','Cashier','Shopkeeper'].includes(me.role)?['pos']:[]),...(catalog.length?['stock']:[]),...actions,'reports','activity']
 const entries=k=>rows.filter(r=>r.type===k)
 const invoices=entries('purchase')
 const price=p=>p.cost*(p.received-p.returned)-p.paid
 const product=id=>catalog.find(p=>p.id==id)||products.find(p=>p.id==id)
 const batches=catalog.flatMap(p=>p.lots.map(b=>({name:p.name,rack:p.rack||'—',...b})))
 const options=k=>{
 if(k==='pid')return catalog.map(p=>[p.id,p.name+' · '+p.stock])
 if(k==='supplier')return entries('supplier').map(s=>[s._id,s.name])
 if(k==='po')return invoices.map(p=>[p._id,p._id.slice(0,6)+' · '+product(p.pid)?.name+' · '+p.supplier])
 if(k==='group')return groups.map((g,i)=>[i,g])
 if(k==='role')return ['Customer','Admin','Shopkeeper','Cashier','Pharmacist','Accountant','Courier'].map(x=>[x,x])
 if(k==='driver'||k==='id'&&['employee','salary'].includes(tab))return people.filter(u=>u.role!=='Owner'&&(k!=='driver'||u.role==='Courier')).map(u=>[u._id,u.email+' · '+u.role])
 if(k==='id'&&['review','support'].includes(tab))return rows.filter(r=>r.topic===tab||tab==='support'&&r.topic==='return').map(r=>[r._id,r.body])
 if(k==='id')return orders.filter(o=>!o.closed&&(['refund','reconcile'].includes(tab)?o.status==='Delivered':o.status!=='Delivered')).map(o=>[o._id,o._id.slice(0,8)+' · '+cash(o.total)+' · '+o.status])
 if(k==='code'&&tab!=='receive')return product(fields.pid)?.lots?.map(b=>[b.code,b.code+' · '+b.site+' × '+b.qty])||[]
 }
 function change(k,v){
 if(k==='pid'&&tab==='product'){const p=product(v);fill(p?{...p,pid:p.id,form:p.type,min:p.min||10,sku:p.sku||'PC-'+p.id}:{});return}
 fill({...fields,[k]:v,...(k==='pid'?{code:''}:{})})
 }
 function submit(){
 const body={}
 for(const raw of schema[tab]){
 const k=raw.replace('?',''),v=fields[k]
 if(raw.endsWith('?')&&!v)continue
 body[k]=numeric.includes(k)?Number(v):v
 }
 run(async()=>{await api('erp/'+tab,'POST',body);fill({});say(t('Saved','সংরক্ষিত'));await refresh();await reload()})
 }
 const lines=products.filter(p=>bag[p.id])
 const gross=lines.reduce((n,p)=>n+p.price*bag[p.id],0)
 const net=gross+Math.round(gross*(config.tax||0))/100
 const sales=orders.filter(o=>o.status==='Delivered')
 const costs=rows.filter(r=>['salary','expense'].includes(r.type)).reduce((n,r)=>n+r.amount,0)
 const dataset=tab==='stock'?batches:tab==='reports'?orders.map(o=>({invoice:o._id,date:o.at,status:o.status,total:o.total,tax:o.tax,discount:o.discount,channel:o.pos?'POS':'Web',matched:!!o.matched})):tab==='employee'?people:tab==='activity'?rows:tab==='review'||tab==='support'?rows.filter(r=>r.topic===tab||tab==='support'&&r.topic==='return'):tab==='product'?catalog.map(({lots,...p})=>p):tab==='receive'||tab==='payment'||tab==='purchase'?invoices.map(p=>({...p,due:price(p)})):entries(tab)
 const columns=[...new Set(dataset.flatMap(r=>Object.keys(r)))]
 const visible=dataset.filter(r=>JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
 function csv(){
 const text=[columns,...visible.map(r=>columns.map(k=>r[k]))].map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text]));a.download=tab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return <div className="backoffice"><aside>{tabs.map(k=><button className={tab===k?'active':''} key={k} onClick={()=>{show(k);search('');say('');fill(k==='settings'?config:{})}}>{title(k)}</button>)}</aside><div className="desk">
 {notice&&<p role="status">{notice}</p>}
 {tab==='overview'?children:<><div className="row heading"><h2>{title(tab)}</h2><button onClick={()=>run(refresh)}>{t('Refresh','হালনাগাদ')}</button></div>
 {schema[tab]&&<form className="editor" onSubmit={e=>{e.preventDefault();submit()}}>
 {schema[tab].map(raw=>{const k=raw.replace('?',''),opts=options(k),type=['disabled','archived','rx'].includes(k)?'checkbox':numeric.includes(k)?'number':k==='month'?'month':k==='expiry'?'date':'text'
 return <label key={k}>{labels[k]||k}{opts?<select required={!raw.endsWith('?')} value={fields[k]??''} onChange={e=>change(k,e.target.value)}><option value="">{raw.endsWith('?')?'New product':'—'}</option>{opts.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>:type==='checkbox'?<input type="checkbox" checked={!!fields[k]} onChange={e=>change(k,e.target.checked)}/>:<input required type={type} maxLength={240} min={type==='number'?0:undefined} step="any" value={fields[k]??''} onChange={e=>change(k,e.target.value)}/>}</label>})}
 <button className="primary" disabled={busy}>{t('Save','সংরক্ষণ')}</button></form>}
 {tab==='pos'?<>
 <label><input value={q} placeholder="Search / SKU" onChange={e=>search(e.target.value)}/></label>
 <div className="counter">{products.filter(p=>!p.rx&&p.stock&&[p.name,p.sku,p.bn].join(' ').toLowerCase().includes(q.toLowerCase())).map(p=><button key={p.id} onClick={()=>cart({...bag,[p.id]:Math.min(p.stock,99,(bag[p.id]||0)+1)})}>{p.name} · {cash(p.price)}</button>)}</div>
 {lines.map(p=><div className="row line" key={p.id}>{p.name} × {bag[p.id]}<button onClick={()=>cart({...bag,[p.id]:bag[p.id]-1})}>−</button></div>)}
 <form className="row line" onSubmit={e=>{e.preventDefault();run(async()=>{const o=await api('orders','POST',{pos:true,requestId:ref,zone:'Dhaka',cart:Object.fromEntries(lines.map(p=>[p.id,bag[p.id]])),tender:Number(fields.tender)});print(o);cart({});fill({});reset(crypto.randomUUID());await refresh()})}}><label>Cash<input required type="number" min={net} step=".01" value={fields.tender||''} onChange={e=>change('tender',e.target.value)}/></label><button className="primary" disabled={!lines.length||busy}>Complete · {cash(net)}</button></form>
 {receipt&&<article className="receipt">PharmaCare #{receipt._id.slice(0,8)}{receipt.lines.map(l=><p key={l.id}>{l.name} × {l.n} · {cash(l.price*l.n)}</p>)}<b>Total {cash(receipt.total)} · Change {cash(receipt.change)}</b><button onClick={()=>window.print()}>Print</button></article>}</>:<>
 {tab==='reports'&&<div className="stats">{[['Sales',sales.reduce((a,o)=>a+o.total,0)],['Expenses',costs],['Tax',sales.reduce((a,o)=>a+o.tax,0)],['Supplier balance',invoices.reduce((a,p)=>a+price(p),0)]].map(([k,n])=><article key={k}>{k}<h3>{cash(n)}</h3></article>)}</div>}
 <div className="row heading"><label><input placeholder="Filter records" value={q} onChange={e=>search(e.target.value)}/></label><button onClick={csv}>CSV</button><button onClick={()=>window.print()}>PDF</button></div>
 <div className="scroll"><table><thead><tr>{columns.map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{visible.map((r,i)=><tr key={i}>{columns.map(k=><td key={k}>{String(r[k]??'—')}</td>)}</tr>)}</tbody></table>{!visible.length&&<p>{t('No records','তথ্য নেই')}</p>}</div>
 </>}</>}
 </div></div>
}

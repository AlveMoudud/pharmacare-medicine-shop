import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
const hash=s=>createHash('sha256').update(s).digest('hex')
export function guard(...roles){return(req,res,next)=>req.user&&(!roles.length||roles.includes(req.user.role))?next():res.status(req.user?403:401).json({error:'Sign in with an authorized account'})}
export async function auth(app,db){
 const users=db.collection('users'),sessions=db.collection('sessions'),limits=db.collection('limits')
 await Promise.all([users.createIndex({email:1},{unique:true}),sessions.createIndex({until:1},{expireAfterSeconds:0}),limits.createIndex({until:1},{expireAfterSeconds:0})])
 app.use('/api',async(req,res,next)=>{
 if(req.method!=='GET'&&(!req.is('application/json')||req.get('sec-fetch-site')==='cross-site'))return res.sendStatus(403)
 const token=req.headers.cookie?.match(/(?:^|; *)pcid=([a-f0-9]{64})/)?.[1]
 if(token){
 req.sid=hash(token)
 const s=await sessions.findOne({_id:req.sid,until:{$gt:new Date()}})
 if(s)req.user=await users.findOne({_id:s.uid,disabled:{$ne:true}},{projection:{salt:0,digest:0}})
 }
 next()
 })
 app.get('/api/me',(req,res)=>res.json(req.user||null))
 app.post('/api/logout',async(req,res)=>{if(req.sid)await sessions.deleteOne({_id:req.sid});res.clearCookie('pcid');res.json({ok:true})})
 app.post('/api/auth',async(req,res)=>{
 const {mode,password,bootstrap}=req.body||{},email=String(req.body?.email||'').trim().toLowerCase()
 if(!["login","register","owner"].includes(mode))return res.status(400).json({error:"Invalid action"})
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>180||typeof password!=='string'||password.length<12||password.length>128)return res.status(400).json({error:'Enter a valid email and 12–128 character password'})
 const bucket=Math.floor(Date.now()/600000)
 for(const id of [email,req.ip]){
 const r=await limits.findOneAndUpdate({_id:hash(id+bucket)},{$inc:{count:1},$setOnInsert:{until:new Date(Date.now()+1200000)}},{upsert:true,returnDocument:'after'})
 if(r.count>(id===email?10:80))return res.status(429).json({error:'Try again later'})
 }
 const login=mode==='login',owner=mode==='owner'
 let user=login?await users.findOne({email}):null
 const salt=user?.salt||randomBytes(16).toString('hex')
 const digest=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
 const denied=()=>res.status(401).json({error:'Account or credentials unavailable'})
 if(login){
 if(!user||user.disabled||!timingSafeEqual(Buffer.from(user.digest,'hex'),digest))return denied()
 }else{
 if(owner&&(!process.env.BOOTSTRAP_KEY||process.env.BOOTSTRAP_KEY.length<20||bootstrap!==process.env.BOOTSTRAP_KEY))return denied()
 user={_id:owner?'owner':randomBytes(16).toString('hex'),email,salt,digest:digest.toString('hex'),role:owner?'Owner':'Customer',created:new Date()}
 try{await users.insertOne(user)}catch(e){if(e.code===11000)return denied();throw e}
 }
 const token=randomBytes(32).toString('hex'),maxAge=8*3600000
 if(req.sid)await sessions.deleteOne({_id:req.sid})
 await sessions.insertOne({_id:hash(token),uid:user._id,until:new Date(Date.now()+maxAge)})
 res.cookie('pcid',token,{httpOnly:true,secure:!!process.env.VERCEL||process.env.NODE_ENV==='production',sameSite:'strict',maxAge})
 res.json({email,role:user.role,_id:user._id})
 })
}

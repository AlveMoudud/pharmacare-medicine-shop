import {MongoBinary} from 'mongodb-memory-server-core'
import {MongoClient} from 'mongodb'
import {spawn} from 'node:child_process'
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import path from 'node:path'
const dir=path.resolve('.local-db')
mkdirSync(dir,{recursive:true})
const file=path.join(dir,'owner-key.txt')
if(!existsSync(file))writeFileSync(file,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
const exe=await MongoBinary.getPath()
const proc=spawn(exe,['--dbpath',dir,'--replSet','pharmacy','--bind_ip','127.0.0.1','--port','27843','--logpath',path.join(dir,'mongo.log'),'--logappend'],{windowsHide:true})
process.on('exit',()=>proc.kill())
const uri='mongodb://127.0.0.1:27843/pharmacare'
const client=new MongoClient(uri+'?directConnection=true',{serverSelectionTimeoutMS:25000})
await client.connect()
if(proc.exitCode!==null)throw Error('Local MongoDB failed to start')
const admin=client.db('admin')
try{await admin.command({replSetGetStatus:1})}catch(e){if(e.code!==94)throw e;await admin.command({replSetInitiate:{_id:'pharmacy',members:[{_id:0,host:'127.0.0.1:27843'}]}})}
while(!(await admin.command({hello:1})).isWritablePrimary)await delay(250)
process.env.MONGODB_URI=uri+'?replicaSet=pharmacy'
process.env.BOOTSTRAP_KEY=readFileSync(file,'utf8').trim()
process.env.PORT='4310'
console.log('Local database ready. First owner setup key stored in '+file)
if(process.argv.includes('--check')){
 const records=client.db().collection('health')
 const old=await records.findOne({_id:'restart'})
 console.log('Prior write found:',!!old)
 await records.updateOne({_id:'restart'},{$set:{last:new Date()}},{upsert:true})
 try{await admin.command({shutdown:1,force:true,timeoutSecs:1})}catch{}
 await client.close()
 if(proc.exitCode===null)await new Promise(r=>proc.once('exit',r))
}else{
 await import('./server.js')
 process.once('SIGINT',async()=>{try{await admin.command({shutdown:1,force:true})}catch{}process.exit()})
}

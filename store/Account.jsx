import React,{useState} from 'react'
export default function Account({me,setMe,api,run,open,t,busy}){
 const [mode,change]=useState('login')
 return <section className="panel"><h2>{t('Your account','আপনার অ্যাকাউন্ট')}</h2>
 {me?<><p>{me.email} · {me.role}</p><button className="primary" onClick={()=>run(async()=>{await api('logout','POST',{});setMe(null);localStorage.removeItem('last');open('home')})}>{t('Sign out','বের হন')}</button></>:<form onSubmit={e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));run(async()=>{const user=await api('auth','POST',{mode,...data});setMe(user);open(user.role==='Customer'?'home':'admin')})}}>
 <select value={mode} onChange={e=>change(e.target.value)}><option value="login">{t('Sign in','প্রবেশ')}</option><option value="register">{t('Create account','নিবন্ধন')}</option><option value="owner">{t('First owner setup','প্রথম মালিক নিবন্ধন')}</option></select>
 <label>{t('Email','ইমেইল')}<input name="email" type="email" required/></label>
 <label>{t('Password','পাসওয়ার্ড')}<input name="password" type="password" minLength={12} maxLength={128} placeholder="12+" required/></label>
 {mode==='owner'&&<label>Bootstrap key<input name="bootstrap" type="password" required/></label>}
 <button disabled={busy} className="primary">{t('Continue','এগিয়ে যান')}</button></form>}</section>
}

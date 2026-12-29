'use strict'
const storagePrefix='infopulse-pwa-v1:'
const localPrefs={
 getItem:k=>localStorage.getItem(storagePrefix+k),
 setItem:(k,v)=>localStorage.setItem(storagePrefix+k,v),
 set info(v){this.setItem('info',v)}
}
let directory=[],snapshotData={feeds:{}},feeds=[],custom=[],updating=false,storedStars={}
const standard=[0,13,14,49,54,67,68,97,98,114,138,156,165,178,81]
function keep(){
 try{
  const stars={}
  for(const x of state.items)if(pref.star[x.id]){
   const {id,sid,name,url,title,p,f,m,body}=x
   stars[id]={id,sid,name,url,title,p,f,m,body:body?.slice(0,900)||''}
  }
  localPrefs.setItem('sources',JSON.stringify(feeds))
  localPrefs.setItem('stars',JSON.stringify(stars))
  storedStars=stars
 }catch{toast('存储空间不足，部分设置未保存')}
}
function stored(k,d){try{return JSON.parse(localPrefs.getItem(k))??d}catch{return d}}
function sourceFor(x){return {id:String(x.i),feed_url:x.url,category:x.category,name:x.name,is_enabled:1,priority:2,is_whitelisted:0,fetch_interval_min:30}}
function resolveSource(u){
 const url=checkedURL(u)
 let x=directory.find(x=>x.url===url)
 if(x)return sourceFor(x)
 return {id:crypto.randomUUID(),feed_url:url,category:'自定义',name:new URL(url).hostname,is_enabled:1,priority:2,fetch_interval_min:30}
}
function assemble(){
 const items=new Map()
 for(const s of feeds){
  const group=snapshotData.feeds[s.id]
  if(group){s.last_success_at=group.checked;s.last_error=Date.now()-group.checked>86400000?'当前显示旧缓存':null}
  if(!s.is_enabled)continue
  for(const y of group?.items||custom.filter(y=>y.sid===s.id)){
   let u
   try{u=new URL(y.url);if(!/^https?:$/.test(u.protocol)||u.username||u.password)continue}catch{continue}
   const id=encodeURIComponent(u.href)
   if(!items.has(id))items.set(id,{id,title:y.title,url:u.href,p:y.p||0,f:y.f||group?.checked,m:y.m||0,name:s.name,sid:s.id,body:y.body||'',weight:s.priority,trusted:s.is_whitelisted})
  }
 }
 campusItems(items)
 for(const x of Object.values(storedStars))if(pref.star[x.id]&&!items.has(x.id)&&/^https?:\/\//.test(x.url))items.set(x.id,x)
 return {items:[...items.values()].sort((a,b)=>(b.p||b.f)-(a.p||a.f)),sources:feeds,busy:[]}
}
async function getJSON(path){
 const r=await fetch('./'+path,{cache:'no-cache',signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error('暂时无法读取新闻，请稍后重试')
 if(path.startsWith('headlines.json'))fromCache=r.headers.get('X-InfoPulse-Cache')==='1'||!navigator.onLine
 return r.json()
}
async function direct(u){
 const r=await fetch(checkedURL(u),{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 if(Number(r.headers.get('content-length'))>5242880)throw Error('文件过大')
 return parseMobile(await r.text())
}
async function refreshData(id,manual=false){
 if(updating)throw Error('正在刷新，请稍候')
 updating=true
 el('refresh').setAttribute('aria-busy','true')
 try{
  snapshotData=await getJSON('headlines.json'+(manual?'?refresh='+Date.now():''))
  const tasks=feeds.filter(s=>s.is_enabled&&(!id||s.id===id)&&!snapshotData.feeds[s.id])
  async function worker(){while(tasks.length){
   const s=tasks.shift()
   try{
    let rows=await direct(s.feed_url)
    custom=custom.filter(x=>x.sid!==s.id).concat(rows.slice(0,20).map(x=>({...x,sid:s.id,body:x.body.slice(0,600)}))).slice(-250)
    s.last_error=null;s.last_success_at=Date.now()
   }catch{s.last_error='浏览器无法直连，请检查跨域许可或订阅网址'}
  }}
  await Promise.all([worker(),worker(),worker()])
  try{localPrefs.setItem('custom',JSON.stringify(custom))}catch{}
  keep()
 }finally{updating=false;el('refresh').removeAttribute('aria-busy')}
}
async function mobileData(v={}){
 const s=feeds.find(x=>x.id===v.id)
 if(v.act==='detect'){
  const group=snapshotData.feeds[directory.find(y=>y.url===v.u)?.i]
  const rows=group?.items||await direct(v.u)
  return {result:{count:rows.length,latest:Math.max(...rows.map(x=>x.p)),checked:group?.checked||Date.now()}}
 }
 if(v.act==='add'||v.act==='subscribe'){
  const entries=v.entries||[{url:v.u,name:v.name}]
  const rows=entries.map(x=>{let r=resolveSource(x.url);r.name=x.name||r.name;return r})
  let added=0
  for(const r of rows){
   const old=feeds.find(x=>x.feed_url===r.feed_url)
   if(old?.is_enabled)continue
   if(old)old.is_enabled=1;else feeds.push(r)
   added++
  }
  keep()
  if(rows.some(r=>!snapshotData.feeds[r.id]))await refreshData()
  if(v.act==='subscribe')return {added}
  toast(added?'已添加，请查看来源状态':'已在订阅列表中')
 }
 if(s){
  if(v.act==='disable'||v.act==='toggle')s.is_enabled=Number(v.act==='toggle'&&!s.is_enabled)
  if(v.act==='remove')feeds=feeds.filter(x=>x!==s)
  if(v.act==='rank'){s.priority=v.priority;s.is_whitelisted=v.trust}
 }
 if(v.act==='refresh'||v.act==='sync'){
  await refreshData(v.id,v.act==='refresh')
 }
 const data=assemble()
 if(v.act)keep()
 return data
}
async function boot(){
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('本次未开启离线缓存'))
 try{
  ;[directory,snapshotData]=await Promise.all([getJSON('catalog.json'),getJSON('headlines.json')])
  feeds=stored('sources',directory.filter(x=>standard.includes(x.i)).map(sourceFor))
  custom=stored('custom',[]);storedStars=stored('stars',{})
  libraryItems=directory
  for(const x of directory){
   let g=snapshotData.feeds[x.i]
   if(g){x.latest=Math.max(...g.items.map(y=>y.p));x.checked=g.checked;x.count=g.items.length}
  }
  if(location.hash==='#freshman')page=campusName
  update(assemble())
  let last=Date.now()
  const sync=()=>{if(!document.hidden&&navigator.onLine&&Date.now()-last>300000){last=Date.now();api('sync')}}
  setInterval(sync,60000);document.addEventListener('visibilitychange',sync)
  if(feeds.some(x=>x.is_enabled&&!snapshotData.feeds[x.id]))api('sync')
 }catch(e){el('list').innerHTML='<div class="blank">未能读取资讯。请检查网络，首次使用需要联网。<br><br><button id="retry">重试</button></div>';el('retry').onclick=()=>location.reload()}
}

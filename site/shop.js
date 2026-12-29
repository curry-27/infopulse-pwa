let libraryItems=[],category='全部分类',filter='近期有更新',loadingShop=false
const starter=[0,13,49,54,138,156,178,165]
const offline=!!window.snapshot,checking=new Set()
const isSource=x=>state.sources.find(s=>s.feed_url===x.url)
function statusOf(x){
 if(x.error||!x.count)return '未通过'
 if(!x.latest||x.checked-x.latest>30*86400000||x.latest>x.checked+86400000)return '更新较慢'
 return '近期有更新'
}
function available(){
 const q=el('query').value.toLowerCase().trim()
 return libraryItems.filter(x=>(category==='全部分类'||x.category===category)&&
 (filter==='全部状态'||(filter==='已订阅'?isSource(x)?.is_enabled:filter==='两次通过'?x.second&&statusOf(x)==='近期有更新':statusOf(x)===filter))&&
 (x.name+x.category+x.url).toLowerCase().includes(q))
}
async function shopCall(data){return data?mobileData(data):directory}
async function loadShop(){
 if(loadingShop||libraryItems.length)return
 loadingShop=true
 try{libraryItems=offline?window.snapshot.catalog:await shopCall()
 if(!Array.isArray(libraryItems))throw Error('目录不可用')
 }catch(e){libraryItems=[];toast(e.message)}
 finally{loadingShop=false;if(page==='信息源商店')draw()}
}
function drawShop(){
 const rows=available(),visible=rows.filter(x=>statusOf(x)==='近期有更新'&&!isSource(x)?.is_enabled)
 const select=(id,values,current)=>'<select aria-label="'+id+'" id="'+id+'">'+values.map(v=>'<option '+(current===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'
 el('bar').innerHTML='<b>信息源商店 <small>'+rows.length+' / '+libraryItems.length+'</small></b>'+(offline?'<small>离线目录</small>':btn('mix','综合精选','primary')+btn('opmlin','导入 OPML')+btn('opmlout','导出 OPML'))
 const cats=['全部分类',...new Set(libraryItems.map(x=>x.category))]
 el('list').innerHTML='<div class="shop-tools">'+select('分类',cats,category)+select('状态',['近期有更新','两次通过','已订阅','更新较慢','未通过','全部状态'],filter)+
 (!offline&&category!=='全部分类'&&visible.length?btn('batch','订阅筛选结果 ('+visible.length+')','primary'):'')+'</div>'+
 '<div class="shop-note">'+(offline?'离线模式可浏览和搜索目录，订阅请打开本机预览。':'在顶部搜索媒体、类别或域名。仅统计可解析文章，部分媒体只提供摘要。')+' 近期指检测时 30 天内有更新。'+(category!=='全部分类'&&filter==='未通过'?btn('alternatives','查看同类可用来源'):'')+'</div>'+
 '<div class="cards">'+rows.map(x=>{
 const source=isSource(x),sub=!!source?.is_enabled,st=statusOf(x),ok=st==='近期有更新'
 return '<div class="source-card"><div class="row"><small>'+esc(x.category)+'</small><em class="'+(ok?'good':'muted')+'">'+(checking.has(x.i)?'检测中…':ok&&x.second?'两次通过':st)+'</em></div><h3>'+esc(x.name)+'</h3><small class="host">'+esc(new URL(x.url).hostname)+'</small><p>'+esc(x.error||(!x.count?'未返回可读条目':x.count+' 条 · '+(x.latest?'最近 '+stamp(x.latest).split(' ')[0]:'无发布时间')))+'</p>'+
 '<div class="row">'+(offline?(sub?'<em class="good">已订阅</em>':''):sub?btn('leave:'+x.i,'已订阅 · 停用'):x.count&&!x.error?btn('join:'+x.i,'订阅','primary'):'')+
 (!offline&&!checking.has(x.i)?btn('check:'+x.i,'检查'):'')+btn('address:'+x.i,'详情')+'</div></div>'
 }).join('')+'</div>'+(!rows.length?'<div class="blank">'+(loadingShop?'正在读取目录…':'暂无匹配，请调整关键词或状态')+'</div>':'')
 el('分类').onchange=e=>{category=e.target.value;el('list').scrollTop=0;drawShop()}
 el('状态').onchange=e=>{filter=e.target.value;el('list').scrollTop=0;drawShop()}
}
async function subscribe(items,ask=false){
 let unique=[...new Map(items.map(x=>[x.url,x])).values()].filter(x=>!isSource(x)?.is_enabled)
 if(!unique.length)return toast('已全部订阅')
 if(ask&&!confirm('启用以下 '+unique.length+' 个来源并开始采集？\n'+unique.slice(0,24).map(x=>x.name).join('、')+(unique.length>24?'…':'')))return
 let added=0
 try{for(let i=0;i<unique.length;i+=32){
 const entries=unique.slice(i,i+32).map(({url,name})=>({url,name}))
 added+=(await shopCall({act:'subscribe',entries})).added
 }}finally{await api()}
 toast('已启用 '+added+' 个来源')
}
function opmlOut(){
 const xml='<?xml version="1.0" encoding="UTF-8"?><opml version="2.0"><head><title>InfoPulse</title></head><body>'+state.sources.filter(s=>s.is_enabled).map(s=>'<outline type="rss" text="'+esc(s.name)+'" xmlUrl="'+esc(s.feed_url)+'"/>').join('')+'</body></opml>'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));a.download='InfoPulse.opml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function opmlIn(){
 let f=document.createElement('input');f.type='file';f.accept='.xml,.opml'
 f.onchange=async()=>{try{
 const file=f.files[0];if(!file||file.size>1048576)throw Error('文件过大')
 const s=await file.text();if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('拒绝外部实体')
 const d=new DOMParser().parseFromString(s,'application/xml')
 if(d.querySelector('parsererror')||!d.querySelector('opml'))throw Error('OPML 无效')
 const rows=[...d.querySelectorAll('outline[xmlUrl]')].map(n=>{
 const u=new URL(n.getAttribute('xmlUrl'))
 if(!/^https?:$/.test(u.protocol)||u.port||u.username||u.password||u.href.length>1000)throw Error('存在不支持的订阅地址')
 return {url:u.href,name:(n.getAttribute('text')||n.getAttribute('title')||u.host).slice(0,120)}
 })
 if(!rows.length||rows.length>200)throw Error('需包含 1–200 个订阅源')
 await subscribe(rows,true)
 }catch(e){toast(e.message)}}
 f.click()
}
async function shopAction(a,id){
 const x=libraryItems.find(r=>r.i===Number(id))
 try{
 if(a==='mix')return await subscribe(libraryItems.filter(y=>starter.includes(y.i)&&statusOf(y)==='近期有更新'&&!isSource(y)),true)
 if(a==='rank'){if(!libraryItems.length)await loadShop();
 const s=state.sources.find(v=>v.id===id)
 const choices=(name,values,chosen)=>'<select name="'+name+'">'+values.map(([k,v])=>'<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+v+'</option>').join('')+'</select>'
 const proxy=s.proxy_mode?.split(':')||[]
 return modal('来源偏好','<label>优先级'+choices('priority',[[1,'低'],[2,'正常'],[3,'高']],s.priority)+'</label><label>个人信任标记'+choices('trust',[[0,'普通'],[1,'我信任此来源']],s.is_whitelisted)+'</label><p class="muted">影响每日简报的同级排序，信任标记仅代表你的判断。</p>'+
 '<small>此偏好只保存在本机。</small>',v=>{
 return api('rank',id,{trust:+v.trust,priority:+v.priority})})
 }
 if(a==='opmlin')return opmlIn()
 if(a==='opmlout')return opmlOut()
 if(a==='alternatives'){category=id||category;go('信息源商店');filter='近期有更新';el('query').value='';drawShop();return}
 if(a==='batch')return await subscribe(available().filter(y=>statusOf(y)==='近期有更新'),true)
 if(a==='join')return await subscribe([x])
 if(a==='leave')return await api('disable',isSource(x).id)
 if(a==='check'){
 if(checking.has(x.i))return
 checking.add(x.i);drawShop()
 try{let {result}=await shopCall({act:'detect',u:x.url});Object.assign(x,result,{error:null,second:x.count&&result.count,retested:Date.now()});toast(result.count?'可读标题 '+result.count+' 条':'本次没有可读文章')}
 catch(e){x.error=e.message;x.checked=Date.now();x.second=0;toast(x.error)}
 finally{checking.delete(x.i);if(page==='信息源商店')drawShop()}
 }
 if(a==='address'){
 let d=$('dialog')
 d.innerHTML='<form method="dialog"><h2>'+esc(x.name)+'</h2><div class="fields"><p style="overflow-wrap:anywhere">'+esc(x.url)+'</p><p>检测时间 '+stamp(x.checked)+'</p><p>'+esc(x.error||'最近文章时间 '+stamp(x.latest))+'</p><small>检测结果只反映当时的网络和内容，检查读取最近公开索引或直接连接。</small></div><div class="row">'+btn('cancel','关闭')+'</div></form>';d.showModal()
 }
 }catch(e){toast(e.message)}
}

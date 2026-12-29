function cluster(items){
const idx=new Map()
for(let x of items){
x.related=[];x.hot=false
const title=x.title.toLowerCase().replace(/[^\p{L}\d]+/gu,'')
const tokens=new Set(Array.from({length:Math.max(0,title.length-2)},(_,i)=>title.slice(i,i+3)))
const hits=new Map(),entry={x,len:tokens.size}
for(let t of tokens){
if(!idx.has(t))idx.set(t,[])
let prev=idx.get(t)
for(let y of prev)if(Math.abs((x.p||x.f)-(y.x.p||y.x.f))<86400000)hits.set(y,(hits.get(y)||0)+1)
prev.push(entry)}
for(let [y,n] of hits)if(n>=4&&2*n/(y.len+entry.len)>=.53){x.related.push(y.x.id);y.x.related.push(x.id)}
}
let map=new Map(items.map(x=>[x.id,x]))
for(let x of items){let related=x.related.map(k=>map.get(k)).filter(y=>!y.block)
x.related=related.map(y=>y.id)
let group=[x,...related].filter(y=>Math.abs((x.p||x.f)-(y.p||y.f))<=1800000)
x.hot=new Set(group.map(y=>new URL(y.url).hostname.replace(/^www\./,''))).size>=3}}
function related(x){return x.related.length?'<div class="related-box"><h3>相关报道 · '+x.related.length+'</h3>'+(x.hot?'<small style="display:block;margin-bottom:8px">突发候选 · 热度聚合，非事实核验</small>':'')+state.items.filter(y=>x.related.includes(y.id)).map(y=>btn('related:'+y.id,y.name+' · '+cleanText(y.title))).join(' ')+'</div>':''}
function exportPrefs(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(pref)],{type:'application/json'}));a.download='InfoPulse-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function restorePrefs(){let f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{let s=JSON.parse(await f.files[0].text());if(!validPrefs(s))throw Error()
if(confirm('用备份替换本浏览器的规则、收藏和阅读记录？')){s.notify=false;localPrefs.info=JSON.stringify(s);location.reload()}}catch{toast('备份格式错误')}};f.click()}

const NAMED_ENT={amp:'&',quot:'"',lt:'<',gt:'>',nbsp:' ',apos:"'",lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',mdash:'—',ndash:'–',hellip:'…',middot:'·',copy:'©',reg:'®'}
const cleanText=s=>String(s??'').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,k)=>{
  if(k[0]==='#'){const n=k[1]==='x'||k[1]==='X'?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>0&&n<=0x10FFFF?String.fromCodePoint(n):m}
  return NAMED_ENT[k.toLowerCase()]??m
})
const $=s=>document.querySelector(s),el=s=>document.getElementById(s),esc=s=>String(s??'').replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';'),btn=(a,t,c='')=>'<button class="'+c+'" data-act="'+esc(a)+'">'+esc(t)+'</button>',stamp=t=>t?new Date(t).toLocaleString('zh-CN',{hour12:false}):'未提供'
const SVG_PATHS={
 '大一专栏':'<path d="M2 9l10-5 10 5-10 5L2 9zm4 2v6q6 5 12 0v-6m4-2v8"/>',
  '全部资讯':'<path d="M4 6h16M4 12h16M4 18h10"/>',
  '快讯':'<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  '我的关注':'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  '收藏':'<path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z"/>',
  '未读':'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
  '阅读历史':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  '每日简报':'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  '已过滤':'<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  '信息源商店':'<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>',
  '信息源':'<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.5" fill="currentColor"/>',
  '监控规则':'<path d="M4 7h16M7 12h10M10 17h4"/>',
  '热点聚合':'<path d="M12 3 4 9l8 6 8-6-8-6z"/><path d="m4 15 8 6 8-6"/>',
  'star-filled':'<path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z" fill="currentColor"/>',
  'plus':'<path d="M12 5v14M5 12h14"/>',
  'back':'<path d="m15 18-6-6 6-6"/>',
  'ext':'<path d="M14 4h6v6M10 14 20 4M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>'
}
const ico=(k,sz=15)=>SVG_PATHS[k]?'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+SVG_PATHS[k]+'</svg>':''
const navBtn=(a,iconKey,label,cls='')=>'<button class="'+cls+'" data-act="'+esc(a)+'">'+(iconKey?ico(iconKey,16):'')+'<span>'+esc(label)+'</span></button>'

function validPrefs(s){
 const record=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype
 const mapOf=(x,test)=>record(x)&&Object.values(x).every(test)
 const str=x=>typeof x==='string'
 return record(s)&&mapOf(s.star,x=>typeof x==='boolean')&&mapOf(s.read,x=>Number.isFinite(x)&&x>=0)&&
 mapOf(s.saved,x=>Array.isArray(x)&&x.every(str))&&Array.isArray(s.rules)&&
 s.rules.every(r=>record(r)&&['name','any','all','not','source','field','level','key'].every(k=>str(r[k]))&&
 ['频道','追踪','屏蔽','重要','紧急','关注'].includes(r.level)&&['标题与正文','标题','正文'].includes(r.field))&&
 ['notify','dark'].every(k=>!(k in s)||typeof s[k]==='boolean')&&(!('size' in s)||Number.isFinite(s.size)&&s.size>=14&&s.size<=22)
}
function loadPrefs(){
 const defaults={read:{},star:{},rules:[],saved:{},dark:false}
 try{const raw=localPrefs.getItem('info');if(raw===null)return defaults
   try{const data=JSON.parse(raw);if(validPrefs(data))return data}catch{}
   localPrefs.setItem('info.corrupt.'+Date.now(),raw)
   localPrefs.setItem('info',JSON.stringify(defaults))
   toast('偏好数据损坏，已保留原始副本并恢复默认设置')
 }catch{temporary=true;toast('无法读取或备份偏好，本次使用临时设置')}
 return defaults
}
let temporary=false,timer
let pref=loadPrefs(),state={items:[],sources:[],busy:[]},page='全部资讯',selected='',pending,paused=false,compact=false,known=new Set(),initialized=false
const save=()=>{if(temporary)return;try{localPrefs.info=JSON.stringify(pref);keep()}catch{toast('偏好保存失败，请导出备份')}},opts=['全部资讯','快讯','我的关注','收藏','大一专栏','管理'],menus=['全部资讯','大一专栏','快讯','我的关注','收藏','未读','阅读历史','每日简报','已过滤','信息源商店','信息源','监控规则'],levels=['屏蔽','关注','重要','紧急','频道','追踪']
function toast(t){el('toast').textContent=t;el('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>el('toast').hidden=true,3000)}
const words=t=>t.toLowerCase().split(/[,，、\n]/).map(x=>x.trim()).filter(Boolean)
function match(r,x){const s=(r.field==='标题'?x.title:r.field==='正文'?x.body:x.title+' '+x.body).toLowerCase(),has=w=>w.split('|').some(v=>s.includes(v.trim())||({'英伟达':'nvidia','苹果':'apple','人工智能':'artificial intelligence','微软':'microsoft'}[v]&&s.includes({'英伟达':'nvidia','苹果':'apple','人工智能':'artificial intelligence','微软':'microsoft'}[v])))
return (!r.source||x.sid===r.source)&&(!words(r.any).length||words(r.any).some(has))&&words(r.all).every(has)&&!words(r.not).some(has)}
function update(data){
state=data
for(let x of data.items){
x.rules=pref.rules.filter(r=>match(r,x));x.block=x.rules.find(r=>r.level==='屏蔽'&&!pref.saved[x.id]?.includes(r.key));x.rank=Math.max(0,...x.rules.filter(r=>r.level!=='频道').map(r=>r.level==='追踪'?1:levels.indexOf(r.level)))
if(initialized&&!known.has(x.id)&&!x.block&&x.rank>=2&&pref.notify&&globalThis.Notification?.permission==='granted')try{new Notification(x.name+' · '+levels[x.rank],{body:cleanText(x.title),tag:x.id})}catch{}
known.add(x.id)}
cluster(data.items);initialized=true;draw()}
async function api(act,id,extra={}){
try{const before=act==='refresh'?new Set(state.items.map(x=>x.id)):null;const data=await mobileData({act,id,...extra})
if(data.error)throw Error(data.error)
if(!act&&initialized&&!state.busy.length&&!data.busy.length&&data.items.length===state.items.length&&data.items[0]?.id===state.items[0]?.id&&JSON.stringify(state.sources)===JSON.stringify(data.sources))return;if((!act||act==='sync')&&paused&&page==='快讯'){pending=data;bar();return}
pending=null;update(data)
if(before){const rows=page===campusName?list():data.items.filter(x=>!x.campusOnly&&!x.block&&(!id||x.sid===id));const count=rows.filter(x=>!before.has(x.id)).length;toast((fromCache?'当前为离线缓存':(page===campusName?'本栏':'订阅')+'新增 '+count+' 条')+' · 索引 '+stamp(snapshotData.generated))}
}catch(e){toast(e.message)}}
function list(){const q=el('query').value.trim().toLowerCase()
let a=state.items.filter(x=>(page==='已过滤'?x.block:!x.block)&&(!q||(x.title+' '+x.body+' '+x.name).toLowerCase().includes(q)))
if(page!=='收藏')a=a.filter(x=>!x.archived)
if(page===campusName)return campusList(a)
if(!['收藏','阅读历史'].includes(page))a=a.filter(x=>!x.campusOnly)
if(page==='热点聚合')a=a.filter(x=>x.related.length).sort((x,y)=>y.related.length-x.related.length);if(page==='收藏')a=a.filter(x=>pref.star[x.id])
if(page==='未读')a=a.filter(x=>!pref.read[x.id])
if(page==='我的关注')a=a.filter(x=>x.rank)
if(page==='阅读历史')a=a.filter(x=>pref.read[x.id]).sort((x,y)=>pref.read[y.id]-pref.read[x.id])
if(page==='每日简报')a=a.filter(x=>Date.now()-(x.p||x.f)<86400000).sort((x,y)=>y.rank-x.rank||(y.weight||2)-(x.weight||2)||(y.trusted||0)-(x.trusted||0)).slice(0,20)
if(page.startsWith('s:'))a=a.filter(x=>x.sid===page.slice(2))
if(page.startsWith('r:'))a=a.filter(x=>x.rules.some(r=>r.key===page.slice(2)))
return a}
function label(){return pref.rules.find(r=>'r:'+r.key===page)?.name||state.sources.find(s=>'s:'+s.id===page)?.name||page}
function bar(){if(page===campusName)return campusBar();let manage=['信息源','监控规则','管理'].includes(page)
el('bar').innerHTML='<b>'+esc(label())+(manage?'':' <small>'+list().length+'</small>')+'</b>'+(page==='信息源'?btn('go:信息源商店','信息源商店')+' '+btn('add','添加订阅','primary'):page==='监控规则'?btn('rule','添加规则','primary'):page==='管理'?'':(page==='快讯'?btn('pause',paused?'恢复 · '+(pending?.items.filter(x=>!known.has(x.id)).length||0)+' 条新消息':'暂停更新'):'')+btn('compact',compact?'展开':'紧凑')+btn('rule','新建规则'))}
function sidebar(){
const nav=(p,t,iconKey='')=>navBtn('go:'+p,iconKey,t,page===p?'on':'')
$('aside').innerHTML=menus.map(m=>nav(m,m,m)).join('')+nav('热点聚合','热点聚合','热点聚合')+'<small>自定义频道与追踪</small>'+pref.rules.filter(r=>r.level!=='屏蔽').map(r=>nav('r:'+r.key,r.name,'')).join('')+navBtn('rule','plus','创建频道')+'<small>已启用来源</small>'+state.sources.filter(s=>s.is_enabled).map(s=>nav('s:'+s.id,s.name,'')).join('')
$('nav').innerHTML=opts.map(m=>btn('go:'+m,m==='全部资讯'?'首页':m==='我的关注'?'关注':m==='管理'?'我的':m===campusName?'大一':m,page===m?'on':'')).join('')}
function draw(){
document.body.classList.toggle('dark',pref.dark);el('status').textContent=state.busy.length?'更新中 · '+state.busy.length+' 个源':'站内阅读 · '+state.items.filter(x=>!x.campusOnly).length+' 条'
sidebar();$('main').classList.toggle('campus',page===campusName);const shopping=page==='信息源商店';$('main').classList.toggle('shopping',shopping);el('query').placeholder=shopping?'搜索媒体、类别或域名':'搜索新闻标题、正文或媒体来源    Ctrl K';if(shopping){if(!libraryItems.length&&!loadingShop)loadShop();drawShop();return}bar()
let a=list(),html=''
if(page==='管理')html='<div class="mobile-menu"><small>公开索引 '+stamp(snapshotData.generated)+' · 设置保存在本机</small>'+$('aside').innerHTML+'</div>'
else if(page==='信息源')html=state.sources.map(s=>'<div class="box"><b>'+esc(s.name)+'</b>　<small>'+esc(state.busy.includes(s.id)?'更新中':s.last_error||(s.last_success_at?'上次成功 '+stamp(s.last_success_at):'尚未更新'))+'</small><p class="muted">'+esc(s.feed_url)+'</p><div class="row">'+btn('toggle:'+s.id,s.is_enabled?'停用':'启用')+btn('refresh:'+s.id,'刷新')+btn('rank:'+s.id,(s.is_whitelisted?'已信任 · ':'')+['','低','正常','高'][s.priority||2]+'优先级')+(s.last_error?btn('alternatives:'+(s.category==='综合'?'全部分类':s.category),'查找替代'):'')+btn('remove:'+s.id,'移除')+'</div></div>').join('')
else if(page==='监控规则')html='<div class="box">'+btn('export','导出偏好')+' '+btn('import','恢复偏好')+' '+'<p class="muted">本机筛选资讯，暂不提供锁屏通知。</p></div>'+pref.rules.map(r=>'<div class="box"><b>'+esc(r.level+' · '+r.name)+'</b><p class="muted">'+esc([r.any,r.all,r.not&&'排除 '+r.not].filter(Boolean).join(' / '))+'</p><div class="row">'+btn('edit:'+r.key,'编辑')+btn('del:'+r.key,'删除')+'</div></div>').join('')
else{
const reading=$('main').classList.contains('reading')
if(!a.some(x=>x.id===selected)&&!(page==='未读'&&reading&&state.items.some(x=>x.id===selected&&!x.block))){
 $('main').classList.remove('reading');selected=a[0]?.id||'';$('article').scrollTop=0
}
html=(page==='每日简报'?'<div class="box muted">近 24 小时 · 按关注等级及时间选取前 20 条</div>':'')+a.map(x=>{
 const t=cleanText(x.title),b=cleanText(x.body)
 return '<button data-act="open:'+x.id+'" class="item '+(pref.read[x.id]?'read ':'')+(selected===x.id?'on':'')+'"><div class="row">'+(!pref.read[x.id]?'<i class="dot"></i>':'')+'<em>'+esc(x.name)+'</em>'+(page===campusName?'<span class="camp-label">'+esc(x.channel)+'</span>':'')+(x.rank?'<em class="rank-tag">'+levels[x.rank]+'</em>':'')+(pref.star[x.id]?'<span class="star-mark" aria-label="已收藏">'+ico('star-filled',13)+'</span>':'')+'<time>'+(page===campusName?campusTime(x):(x.p?'':'采集 ')+stamp(x.p||x.f).slice(5))+'</time></div><b>'+(x.translation?'<span class="zh-badge">EN</span>':'')+esc(t)+'</b>'+(!compact&&b?'<p>'+esc(b.slice(0,130))+'</p>':'')+'</button>'
}).join('')}
el('list').innerHTML=html||(page===campusName?'<div class="blank">暂无匹配新闻</div>':'<div class="blank">暂无匹配资讯<br><br>'+btn('go:全部资讯','查看全部')+' '+btn('go:信息源商店','信息源商店')+'</div>')
detail()}
let renderedId='',chinese=null,languageRequest=0
function resetLanguage(){chinese=null;languageRequest++}
async function changeLanguage(x){
 if(chinese){resetLanguage();detail();$('article').scrollTop=0;return}
 if(!/^[a-f0-9]{24}$/.test(x.translation))return
 const request=++languageRequest
 const button=$('article [data-act=language]')
 if(button){button.disabled=true;button.textContent='正在获取译文…'}
 try{
  const data=await getJSON('zh/'+x.translation+'.json')
  if(!data.title||!data.body)throw Error()
  if(request!==languageRequest||selected!==x.id)return
  chinese=data;detail();$('article').scrollTop=0
 }catch{
  if(request!==languageRequest||selected!==x.id)return
  detail();toast(navigator.onLine?'译文暂时不可用，请稍后重试':'此篇译文尚未缓存，请联网后再试')
 }
}

function detail(){
let x=state.items.find(x=>x.id===selected),a=$('article')
if(!x){a.innerHTML='<div class="blank">选择一条资讯阅读</div>';return}
if(renderedId!==x.id){resetLanguage();renderedId=x.id}
const t=cleanText(chinese?.title||x.title),b=cleanText(chinese?.body||x.body)||'这是旧版保存的标题，暂时没有可读正文。'
const language=x.translation?'<div class="language"><span>'+(chinese?'中文 · 机器翻译':'英文原文')+'</span>'+btn('language',chinese?'查看英文原文':'翻译成中文')+'</div>':''
a.lang=x.translation&&!chinese?'en':'zh-CN'
a.innerHTML='<div class="article-wrap"><div class="kicker">'+navBtn('back','back','返回','back')+'<em>'+esc(x.name)+'</em><time style="margin-left:auto">'+(x.channel?campusTime(x):'发布 '+stamp(x.p))+'</time></div><h1>'+esc(t)+'</h1>'+language+'<footer>'+navBtn('star',pref.star[x.id]?'star-filled':'收藏',pref.star[x.id]?'已收藏':'收藏')+btn('read',pref.read[x.id]?'设为未读':'标为已读')+btn('track','追踪')+btn('font','字号 Aa')+'</footer>'+(x.block?'<div style="margin-bottom:14px">'+btn('restore','恢复 · '+x.block.name,'primary')+'</div>':'')+(x.rules.length?'<em class="rule-hits">命中规则：'+esc(x.rules.map(r=>r.name).join(' · '))+'</em>':'')+b.split(/\n+/).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('')+'<small class="source-footnote">'+(x.kind?esc(x.kind)+' · ':'')+'来源 · '+esc(x.name)+(chinese?'　机器翻译仅供参考':'')+'</small>'+related(x)+'</div>'}
function modal(title,body,cb){let d=$('dialog');d.innerHTML='<form><h2>'+title+'</h2><div class="fields">'+body+'</div><div class="row">'+btn('cancel','取消')+'<button type="submit" class="primary">保存</button></div></form>';d.querySelector('form').onsubmit=e=>{e.preventDefault();let data=Object.fromEntries(new FormData(e.target));if(cb(data)!==false)d.close()};d.showModal()}
const input=(t,n,v='',required=false)=>'<label>'+t+'<input maxlength="500" name="'+n+'" value="'+esc(v)+'" '+(required?'required':'')+'></label>'
function rule(r={}){
const select=(n,items)=>'<select name="'+n+'">'+items.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===r[n]?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'
modal('频道与监控规则',input('名称','name',r.name,true)+'<label>类型'+select('level',['频道','追踪','关注','重要','紧急','屏蔽'].map(v=>[v,v]))+'</label>'+input('任一关键词（逗号分隔，别名用 |）','any',r.any)+input('必须全部包含','all',r.all)+input('排除关键词','not',r.not)+'<label>匹配范围'+select('field',['标题与正文','标题','正文'].map(v=>[v,v]))+'</label><label>来源'+select('source',[['','全部来源'],...state.sources.map(s=>[s.id,s.name])])+'</label>',data=>{
if(!data.any.trim()&&!data.all.trim()&&!data.source){alert('请填写关键词或选择来源');return false}
data.key=r.key||crypto.randomUUID();pref.rules=pref.rules.filter(x=>x.key!==data.key).concat(data);save();update(state);go(data.level==='屏蔽'?'已过滤':'r:'+data.key)})}
function go(p){resetLanguage();if(p===campusName||location.hash==='#freshman')history.replaceState(null,'',location.pathname+location.search+(p===campusName?'#freshman':''));page=p;selected='';paused=false;el('query').value='';$('main').classList.remove('reading');el('list').scrollTop=0;$('article').scrollTop=0;if(pending){let next=pending;pending=null;update(next)}else draw()}
async function action(cmd){
if(cmd.startsWith('topic:')){resetLanguage();topic=cmd.slice(6);selected='';$('main').classList.remove('reading');el('list').scrollTop=0;draw();return}
let [a,...rest]=cmd.split(':'),id=rest.join(':'),x=state.items.find(x=>x.id===selected)
if(['opmlin','opmlout','findfeed','join','leave','batch','address','check','alternatives','rank','mix'].includes(a))return shopAction(a,id);if(a==='export')return exportPrefs();if(a==='import')return restorePrefs();if(a==='related'){go('全部资讯');return action('open:'+id)};if(a==='go')return go(id)
if(a==='cancel')return $('dialog').close()
if(a==='language'&&x?.translation)return changeLanguage(x)
if(a==='open'||a==='back')resetLanguage()
if(a==='open'){selected=id;pref.read[id]=Date.now();$('main').classList.add('reading');$('article').scrollTop=0}
if(a==='back')$('main').classList.remove('reading')
if(a==='theme')pref.dark=!pref.dark
if(a==='compact')compact=!compact
if(a==='pause'){paused=!paused;if(!paused){bar();if(pending){const next=pending;pending=null;return update(next)}return api()}}
if(a==='star'&&x)pref.star[x.id]=!pref.star[x.id]
if(a==='read'&&x)pref.read[x.id]=pref.read[x.id]?0:Date.now()
if(a==='font'){pref.size=(pref.size||17)>=21?15:(pref.size||17)+2;document.body.style.setProperty('--size',pref.size+'px')}
if(a==='restore'&&x){pref.saved[x.id]=x.rules.filter(r=>r.level==='屏蔽').map(r=>r.key);$('main').classList.remove('reading')}
if(a==='add')return modal('添加订阅',input('来源名称','name','',true)+'<p>仅限公开 HTTPS 地址。自定义来源需允许跨域读取，推荐优先使用信息源商店。</p>'+input('RSS / Atom / JSON Feed 地址','u','https://',true),v=>api('add','',v))
if(a==='interval')return modal('刷新周期',input('分钟（5–1440）','min',state.sources.find(s=>s.id===id)?.fetch_interval_min??30,true),v=>api(a,id,v))
if(a==='remove'&&!confirm('移除此来源并隐藏其文章？重新添加可以恢复。'))return
if(['toggle','remove','refresh'].includes(a)){if(!id&&paused){toast('请先恢复更新');return}return api(a,id)}
if(a==='track'&&x)return rule({name:cleanText(x.title).slice(0,24),level:'追踪',any:cleanText(x.title).slice(0,8)})
if(a==='rule'||a==='edit')return rule(pref.rules.find(r=>r.key===id))
if(a==='del'&&confirm('删除该规则？'))pref.rules=pref.rules.filter(r=>r.key!==id)
if(a==='notify'){pref.notify=!pref.notify&&!!globalThis.Notification&&await Notification.requestPermission()==='granted';if(!pref.notify)toast('浏览器提醒未开启')}
save();update(state)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){e.preventDefault();action(b.dataset.act)}})
for(let k of ['theme','refresh'])el(k).dataset.act=k
el('query').oninput=()=>{if(['管理','信息源','监控规则'].includes(page))page='全部资讯';$('main').classList.remove('reading');el('list').scrollTop=0;draw()}
document.onkeydown=e=>{if($('dialog').open)return;if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();el('query').focus();return}if(['INPUT','SELECT'].includes(e.target.tagName))return
let k=e.key.toLowerCase(),cmd={s:'star',m:'read',r:'refresh',escape:'back'}[k];if(cmd)action(cmd);
if(k==='j'||k==='k'){let a=list(),x=a[a.findIndex(x=>x.id===selected)+(k==='j'?1:-1)];if(x){action('open:'+x.id);$('.item.on')?.scrollIntoView({block:'nearest'})}}}
boot()


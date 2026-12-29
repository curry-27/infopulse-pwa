const campusName='大一专栏'
const sections=['推荐','高校','编程','AI','竞赛','四六级']
let topic='推荐',fromCache=false
function classify(key,title){
 if(key==='116'&&/claude|gpt-|gemini|openai/i.test(title))return 'AI'
 if(key==='116'&&/preview|adds|released|notification fixes|copilot/i.test(title))return '编程'
 if(key==='130'||/诚招代理|租赁|限时优惠|优惠码|拼车|推广码|免费试用|抽奖|有奖转发|折扣码|赞助商广告/.test(title))return
 if(!['cet','moe','mcm','atcoder'].includes(key)&&/题解|刷题|教程|入门|实战|手把手|一文读懂|保姆级|从零|面试题|练习题|每日一题|如何|教你|攻略|指南|\b(how to|tutorial|walkthrough|getting started|beginner.s guide|tips and tricks|step.by.step)\b/i.test(title))return
 if(key==='cet'||/英语四、六级|大学英语四六级|CET-[46]\b/i.test(title))return '四六级'
 if(['atcoder','mcm'].includes(key)||/大学生.{0,12}(大赛|竞赛|挑战杯)|挑战杯.{0,15}(大学生|创业|学术)|职规赛|蓝桥杯|数学建模竞赛|程序设计竞赛|\b(ICPC|CCPC|hackathon)\b/i.test(title))return '竞赛'
 if(key==='moe'||/高校|大学生|本科|高等教育|数字教材|慕课|大学成立|奖学金|人工智能学院|编程教育|教育教学|在线课程|高等数学|大学英语/.test(title)&&!/联合高校/.test(title))return '高校'
 if(/人工智能|大模型|\bAI\b|开源模型/i.test(title)&&/转向|发布|启动|推出|训练|宣布|升级|推出|workers/i.test(title))return 'AI'
 if(key!=='vscode'&&!/发布|推出|更新|开源|上线|宣布|启动|新增|支持|突破|研发|获奖|开放|升级|停用|停止|修复|公测|首次|首发|首个|适配|收购|融资|大会|亮相|正式|实装|预览|版本|上线|\b(releases?|released|announc\w*|available|launch\w*|introduc\w*|updates?|preview|new|beta|support|deprecated|unveil\w*)\b/i.test(title))return
 if(['cpp','mscpp','vscode','115','116','123','136'].includes(key)||/C\+\+|数据结构|编译器|开源项目|开发者工具|编程语言|\b(python|compiler|vscode|programming|algorithms?)\b/i.test(title))return '编程'
 if(['97','101','102','103','105','230'].includes(key)||/人工智能|大模型|生成式AI|机器学习|\b(chatgpt|deepseek|claude|gemini|openai|llm)\b/i.test(title))return 'AI'
}
function campusItems(map){
 const seen=new Set()
 const pool=[...Object.entries(snapshotData.campus||{}),...directory.filter(x=>['科技数码','人工智能','开源开发','科学探索','国内与中文'].includes(x.category)).map(x=>[String(x.i),{...snapshotData.feeds[x.i],name:x.name}])]
 for(const [key,g] of pool){
  if(feeds.some(s=>s.id===key&&!s.is_enabled))continue
  for(const y of g.items||[]){
   const channel=classify(key,y.title)
   if(!y.body?.trim()||!channel||seen.has(y.title)||y.p>Date.now()+3600000||(y.start&&y.start<Date.now()))continue
   let u
   try{u=new URL(y.url)}catch{continue}
   if(!/^https?:$/.test(u.protocol)||u.username||u.password)continue
   seen.add(y.title)
   const id=encodeURIComponent(u.href)
   const x=map.get(id)||{id,title:y.title,url:u.href,p:y.p||0,f:g.checked,m:0,name:g.name,sid:key,body:y.body,kind:y.kind,translation:y.translation,campusOnly:true}
   Object.assign(x,{channel,start:y.start,date:y.date})
   map.set(id,x)
  }
 }
}
function campusList(rows){
 const a=rows.filter(x=>x.channel&&(topic==='推荐'||topic===x.channel))
 if(topic!=='推荐')return a.sort((x,y)=>x.start&&y.start?x.start-y.start:Number(!!y.start)-Number(!!x.start)||y.p-x.p)
 const groups=Object.fromEntries(sections.slice(1).map(k=>[k,a.filter(x=>x.channel===k).sort((x,y)=>y.p-x.p)]))
 const order=['高校','编程','AI','竞赛','编程','高校','四六级'],result=[]
 // Keep older announcements in the subject view, out of the recent mix.
 for(const k of order){
  const recent=x=>x.start||x.p>Date.now()-30*86400000
  let index=groups[k].findIndex(x=>recent(x)&&/大学生|本科|高校|课程|发布|上线|开源|推出|更新|\b(release[ds]?|announcing|announces?|available)\b/i.test(x.title))
  if(index<0)index=groups[k].findIndex(recent)
  if(index>=0)result.push(...groups[k].splice(index,1))
 }
 return result.concat(Object.values(groups).flat().sort((x,y)=>y.p-x.p))
}
function campusTime(x){
 if(x.start)return '开赛 '+stamp(x.start)
 if(x.date)return x.date
 if(!x.p)return '原站未标日期'
 return stamp(x.p).split(' ')[0]
}
function campusBar(){
 const note=topic==='四六级'?'历史公告按发布日期排列，报名状态请核对原文。':topic==='竞赛'?'开赛时间按设备时区显示。':'按主题筛选公开新闻与官方公告。'
 el('bar').innerHTML='<div class="camp-heading"><b>大一专栏</b><small>'+(fromCache?'缓存':'索引')+' · '+esc(stamp(snapshotData.generated))+'</small></div><div class="camp-tabs">'+sections.map(t=>btn('topic:'+t,t,t===topic?'on':'')).join('')+'</div><small>'+note+'</small>'
}
function campusRoute(){
 if(location.hash==='#freshman'&&page!==campusName)go(campusName)
 else if(!location.hash&&page===campusName)go('全部资讯')
}
window.addEventListener('hashchange',campusRoute)

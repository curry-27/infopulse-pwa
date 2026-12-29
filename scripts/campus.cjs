// Official public announcements. Keep publication and contest start times distinct.
const sources=[
 ['cet','四六级考试网','https://cet.neea.edu.cn/html1/category/16093/1124-1.htm','cet.html'],
 ['mcm','全国大学生数学建模竞赛','https://www.mcm.edu.cn/','1.txt'],
 ['atcoder','AtCoder','https://atcoder.jp/contests/?lang=en','add1.txt'],
 ['moe','教育部','https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/','3.txt'],
 ['edu','中新网教育','https://www.chinanews.com.cn/rss/edu.xml','6.txt'],
 ['cpp','Standard C++','https://isocpp.org/blog/rss','add6.txt'],
 ['mscpp','微软 C++ 团队','https://devblogs.microsoft.com/cppblog/feed/','add7.txt'],
 ['vscode','VS Code','https://code.visualstudio.com/feed.xml','add8.txt']
]
function notices(id,base,html,parse){
 if(!['moe','cet','mcm','atcoder'].includes(id))return parse(html)
 const rows=[],links=new Set()
 function add(href,label,date,extra={}){
  const u=new URL(href,base)
  if(u.origin!==new URL(base).origin||links.has(u.href))return
  const title=label.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').trim()
  if(!title)return
  links.add(u.href)
  rows.push({title,url:u.href,p:date?Date.parse(date+'T00:00:00+08:00'):0,...extra})
 }
 if(id==='atcoder'){
  for(const [tr] of html.matchAll(/<tr\b[^>]*>[^]*?<\/tr>/gi)){
   const m=tr.match(/<time[^>]*>([\d-]+) ([\d:]+)\+0900<\/time>[^]*?href="(\/contests\/abc\d+)"[^>]*>([^<]+)<\/a>/)
   if(!m)continue
   const start=Date.parse(m[1]+'T'+m[2]+'+09:00')
   if(start>Date.now())add(m[3],m[4],null,{start})
  }
 }else if(id==='mcm'){
  for(const m of html.matchAll(/<a href="(\/html_cn\/node\/[a-f0-9]+\.html)">([^<]+)<\/a>/g))
   if(/竞赛|建模|参赛|评奖|获奖|CUMCM/.test(m[2]))add(m[1],m[2])
 }else{
  for(const [li] of html.matchAll(/<li\b[^>]*>[^]*?<\/li>/gi)){
   const m=li.replace(/&#60;br>/gi," ").match(/<a[^>]+href=['"]([^'"]+)['"][^>]*>([^]*?)<\/a>/i)
   const date=li.match(/>(20\d\d-\d\d-\d\d)</)
   if(!m||!date)continue
   if(id==='cet'&&!/四、六级|CET|英语六级|英语四级/.test(m[2]))continue
   if(id==='moe'&&!/高校|大学生|本科|高等教育|高等学校|创新创业|慕课/.test(m[2]))continue
   add(m[1],m[2],date[1],{date:date[1]})
  }
 }
 if(!rows.length)throw Error('No matching notices')
 return rows.slice(0,id==='cet'?5:10)
}
async function collect(result,read,parse,fixtures){
 result.campus??={}
 for(const [id,name,url,file] of sources){
  try{
   const html=fixtures?require('fs').readFileSync(fixtures+'/'+file,'utf8'):await read(url)
   const items=notices(id,url,html,parse)
   result.campus[id]={name,checked:Date.now(),items}
   console.log(id,items.length)
  }catch(e){console.log('Retaining previous campus index',id,e.message.slice(0,70))}
 }
}
module.exports={collect}

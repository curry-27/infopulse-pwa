const fs=require('node:fs'),base=__dirname+'/../site/'
const read=name=>JSON.parse(fs.readFileSync(base+name+'.json','utf8'))
const d=read('headlines'), articles=read('articles'), news=require('./dispatches.json')
const direct=new Set(['www.chinanews.com.cn','cn.nytimes.com','www.dw.com'])
fs.mkdirSync(base+'zh',{recursive:true})
let ready=0
for(const [key,g] of Object.entries({...d.feeds,...d.campus})){
 g.items=g.items.flatMap(row=>{
  const a=articles[row.url]
  if(a?.body?.trim()){
   ready++
   if(a.originalBody){
    const translation=require('node:crypto').createHash('sha256').update(row.url+a.title+a.body).digest('hex').slice(0,24)
    fs.writeFileSync(base+'zh/'+translation+'.json',JSON.stringify({title:a.title,body:a.body}))
    return [{...row,title:a.originalTitle,body:a.originalBody,translation,kind:'公告正文'}]
   }
   return [{...row,...a,kind:a.notice?'赛程公告':'公告正文'}]
  }
  if(news[row.url])return [{...row,body:news[row.url],kind:'InfoPulse 编写'}]
  if(direct.has(new URL(row.url).hostname))return [row]
  return []
 })
}
if(!ready)throw Error('Empty reading edition')
d.edition='reader-6'
fs.writeFileSync(base+'reader.json',JSON.stringify(d))
console.log(ready,'announcements')

// Only public titles, timestamps and outbound links are published.
const fs=require('node:fs'),{xml2js}=require('xml-js')
const catalog=require('../site/catalog.json')
const defaults=[0,13,14,49,54,67,68,97,98,114,138,156,165,178,81]
const prior='https://curry-27.github.io/infopulse-pwa/headlines.json'
const result={generated:Date.now(),feeds:{}}
const tidy=t=>t.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,350)
function parse(s){
 if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('invalid XML')
 const tree=xml2js(s,{ignoreComment:true})
 const kids=n=>n?.elements||[], child=(n,k)=>kids(n).find(x=>x.name===k)
 const txt=n=>n?.text||n?.cdata||kids(n).map(txt).join(''), get=(n,k)=>txt(child(n,k))
 const root=child(tree,'rss')||child(tree,'feed')||child(tree,'rdf:RDF')
 const stories=[]
 for(const n of kids(child(root,'channel')||root).filter(n=>['item','entry'].includes(n.name))){
  try{
   const title=tidy(get(n,'title'))
   const u=new URL(kids(n).find(y=>y.name==='link'&&(!y.attributes?.rel||y.attributes.rel==='alternate'))?.attributes?.href||get(n,'link')||get(n,'guid'))
   if(!title||!/^https?:$/.test(u.protocol)||u.username||u.password||u.href.length>1500)continue
   const p=Date.parse(get(n,'pubDate')||get(n,'published')||get(n,'dc:date')||get(n,'updated'))||0
   stories.push({title,url:u.href,p})
   if(stories.length===15)break
  }catch{}
 }
 if(!stories.length)throw Error('no articles')
 return stories
}
async function read(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{'User-Agent':'InfoPulse RSS reader (+https://github.com/curry-27/infopulse-pwa)'}})
 if(!r.ok)throw Error(String(r.status))
 let size=0,buf=[]
 for await(const b of r.body){if((size+=b.length)>5242880)throw Error('oversized');buf.push(b)}
 return Buffer.concat(buf).toString('utf8')
}
async function main(){
 if(process.argv[2]==='--campus-only'){const snapshot=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));await require('./campus.cjs').collect(snapshot,read,parse,process.argv[4]);fs.writeFileSync('site/headlines.json',JSON.stringify(snapshot));return}
 const seed=process.argv[2]
 if(!seed){
  const fallback=JSON.parse(fs.readFileSync('site/headlines.json','utf8'));result.campus=fallback.campus||{}
  try{const prev=JSON.parse(await read(prior));result.feeds=prev.feeds||{};result.campus={...result.campus,...prev.campus}}catch{
   if(fs.existsSync('site/headlines.json'))result.feeds=JSON.parse(fs.readFileSync('site/headlines.json')).feeds
  }
 }
 const jobs=catalog.filter(x=>!x.error&&(seed||defaults.includes(x.i)||!result.feeds[x.i]||Date.now()-result.feeds[x.i].checked>=4*3600000))
 const busy=new Set()
 let success=0
 async function worker(){
  while(jobs.length){
   let i=jobs.findIndex(x=>!busy.has(new URL(x.url).host))
   if(i<0)return
   let [x]=jobs.splice(i,1),h=new URL(x.url).host;busy.add(h)
   try{
    const raw=seed?fs.readFileSync(seed+'/'+x.i+'.xml','utf8'):await read(x.url)
    result.feeds[x.i]={checked:seed?x.checked:Date.now(),items:parse(raw)}
    success++
   }catch(e){console.log('Skipped',x.i,e.message.slice(0,45))}
   finally{busy.delete(h)}
  }
 }
 await Promise.all(Array.from({length:6},worker))
 if(!seed)await require('./campus.cjs').collect(result,read,parse)
 if(!success)throw Error('No new data. Preserve previous deployment.')
 fs.writeFileSync('site/headlines.json',JSON.stringify(result))
 console.log('Refreshed',success,'feeds, total',Object.keys(result.feeds).length)
}
main().catch(e=>{console.error(e);process.exitCode=1})

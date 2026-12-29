function checkedURL(raw){
 const u=new URL(raw)
 if(u.protocol!=='https:'||u.username||u.password||u.port||!u.host.includes('.')||/^[\d.]+$|\.local$|\.internal$/.test(u.hostname))throw Error('请使用公开的 HTTPS 订阅地址')
 u.hash='';return u.href
}
function parseMobile(raw){
 if(!raw||raw.length>5242880||/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('格式无效或超过 5 MB')
 let data=[]
 if(raw.trimStart().startsWith('{'))data=JSON.parse(raw).items.map(x=>[x.title,x.url,x.content_text||x.content_html||x.summary,x.date_published,x.date_modified])
 else{
 const doc=new DOMParser().parseFromString(raw,'application/xml')
 if(doc.querySelector('parsererror'))throw Error('无法解析订阅')
 for(let x of [...doc.querySelectorAll('item,entry')].slice(0,80)){
 const children=[...x.children],get=k=>children.find(y=>y.localName===k)?.textContent?.trim()
 const link=children.find(y=>y.localName==='link'&&(!y.getAttribute('rel')||y.getAttribute('rel')==='alternate'))
 data.push([get('title'),link?.getAttribute('href')||link?.textContent||get('guid'),get('encoded')||get('content')||get('description')||get('summary'),get('pubDate')||get('published')||get('date'),get('updated')])
 }}
 function plain(s){const t=document.createElement('template');t.innerHTML=String(s||'').replace(/<\/(p|div)>|<br\s*\/?>/gi,'\n');t.content.querySelectorAll('script,style,iframe,object').forEach(n=>n.remove());return t.content.textContent.trim()}
 let rows=[]
 for(let [title,link,body,p,m] of data.slice(0,60)){
 try{
 const u=new URL(link)
 if(!/^https?:$/.test(u.protocol)||u.username||u.password||!title)continue
 u.hash=''
 for(const k of [...u.searchParams.keys()])if(/^utm_|^fbclid$/i.test(k))u.searchParams.delete(k)
 rows.push({id:encodeURIComponent(u.href),url:u.href,title:plain(title).slice(0,500),body:plain(body).slice(0,4800),p:Date.parse(p)||0,m:Date.parse(m)||0,f:Date.now()})
 }catch{}
 }
 if(!rows.length)throw Error('未返回可读文章')
 return rows
}

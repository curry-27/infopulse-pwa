"""Build the device-independent reading index from public bulletin sources."""
import datetime as dt
import json, os, re, tempfile, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
from lxml import html, etree
from translate_local import translate

root=Path(__file__).resolve().parents[1]
site=root/'site'
out=site/'articles.json'
index=json.loads((site/'headlines.json').read_bytes())
groups=index['feeds'] | index.get('campus',{})
sources={
    '54':('www.federalreserve.gov','//*[@id="article"]//p',5),
    'cet':('cet.neea.edu.cn','//*[@id="ReportIDtext"]//p',5),
    'moe':('www.moe.gov.cn','//*[contains(@class,"TRS_Editor")]//p',5),
}
def fetch(url):
    return subprocess.run(['curl','--proto','=https','--compressed','-fsS','--max-time','22','--max-filesize','5242880',url],check=True,stdout=subprocess.PIPE).stdout

def clean(nodes):
    paragraphs=[]
    for node in nodes:
        text=' '.join(node.text_content().split())
        if text and text not in paragraphs:paragraphs.append(text)
    result='\n\n'.join(paragraphs)
    if len(paragraphs)>1 and 130<=len(result)<=18000:return result

def bulletin(job):
    key,row=job
    host,xpath,_=sources[key]
    u=urlsplit(row['url'])
    if u.scheme!='https' or u.netloc!=host:return
    try:
        doc=html.fromstring(fetch(row['url']).decode('utf8'))
        return clean(doc.xpath(xpath))
    except Exception as error:print(key,type(error).__name__)

def changelog():
    raw=fetch('https://blog.github.com/changelog/feed/')
    tree=etree.fromstring(raw,parser=etree.XMLParser(no_network=True,resolve_entities=False))
    for item in tree.xpath('//item')[:10]:
        link=item.findtext('link','')
        content=item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded','')
        if not content or not link.startswith(('https://github.blog/changelog/','https://blog.github.com/changelog/')):continue
        doc=html.fromstring('<div>'+content+'</div>')
        for el in doc.xpath('//script|//style|//form|//footer|//p[contains(.,"appeared first on")]'):el.drop_tree()
        body=clean(doc.xpath('.//p|.//li[not(.//p)]|.//h2|.//h3|.//tr'))
        if body:yield link,body

def build(cache):
    old=json.loads(out.read_bytes()) if out.exists() else {}
    if '--prior' in sys.argv:
        try:old.update(json.loads(fetch('https://curry-27.github.io/infopulse-pwa/articles.json')))
        except Exception:print('No previous online reading index')
    current={r['url']:r for g in groups.values() for r in g.get('items',[])}
    articles={k:v for k,v in old.items() if k in current and isinstance(v,dict) and v.get('body')}
    def store(row,body,english=False):
        if not body:return
        if not english:
            articles[row['url']]={'body':body}
            return
        try:
            title,zh=translate(row['title'],body,cache)
            for line in body.splitlines():
                if line.startswith('For release at '):
                    zh=re.sub(r'(?m)^.*(?:释放|放人).*$',line.replace('For release at ','发布时间 '),zh)
            articles[row['url']]={'title':title,'body':zh,'originalBody':body,'originalTitle':row['title']}
        except Exception as exc:print('Skipped untranslated item:',type(exc).__name__)
    jobs=[(key,r) for key,(_,_,limit) in sources.items() for r in groups.get(key,{}).get('items',[])[:limit] if r['url'] not in articles]
    with ThreadPoolExecutor(5) as pool:
        for (key,row),body in zip(jobs,pool.map(bulletin,jobs)):store(row,body,key=='54')
    try:
        bypath={urlsplit(r['url']).path:r for r in groups.get('116',{}).get('items',[])}
        for url,body in changelog():
            row=bypath.get(urlsplit(url).path)
            if row and row['url'] not in articles:store(row,body,True)
    except Exception as exc:print('Changelog unavailable:',type(exc).__name__)
    for row in groups.get('atcoder',{}).get('items',[]):
        if not row.get('start'):continue
        date=dt.datetime.fromtimestamp(row['start']/1000,dt.timezone(dt.timedelta(hours=8)))
        no=re.search(r'abc(\d+)$',row['url'])
        if no:
            articles[row['url']]={'title':'AtCoder 入门编程赛第 '+no[1]+' 场开赛时间公布','body':f'AtCoder 已公布第 {no[1]} 场 Beginner Contest 的赛程。比赛将于北京时间 {date:%Y 年 %m 月 %d 日 %H:%M} 在线开始。\n\n列表中的开赛时间根据设备时区显示。比赛开始后，本条赛程会自动从待开赛列表移除。','notice':True}
    if not any(x.get('originalBody') for x in articles.values()):raise RuntimeError('No bilingual data')
    print('Readable entries',len(articles),'bilingual',sum('originalBody' in x for x in articles.values()))
    tmp=out.with_suffix('.tmp')
    tmp.write_text(json.dumps(articles,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    os.replace(tmp,out)
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as folder:build(Path(folder))

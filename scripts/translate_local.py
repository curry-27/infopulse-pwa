"""Translate public English bulletins on CPU with an extracted Argos en_zh package."""
import os, re, hashlib, json
from pathlib import Path
from functools import lru_cache

def polish(text):
    text=text.replace('▁',' ').replace(' (中文(简体) ).','').strip()
    text=re.sub(r'(?<=\d)\. +(?=\d)','.',text).replace('Python 3.1.6.0','Python 3.16.0')
    for source,target in [('秘密扫描器','密钥扫描'),('秘密扫描','密钥扫描'),('GitHub副驾驶','GitHub Copilot'),('扣动扳机','触发'),('人群干扰','CrowdStrike'),('克劳德·奥普斯','Claude Opus'),('克劳德·索内','Claude Sonnet')]:
        text=text.replace(source,target)
    text=text.replace('按下保护','推送保护').replace('寄存器','代码仓库').replace('GitHub 副驾驶','GitHub Copilot')
    return re.sub(r'(?<=[一-鿿]),\s*','，',text)

@lru_cache(maxsize=1)
def engine():
    import ctranslate2, sentencepiece
    root=Path(os.environ['INFOPULSE_MODEL'])
    folder=next(root.rglob('model.bin')).parent
    sp=sentencepiece.SentencePieceProcessor(model_file=str(next(root.rglob('sentencepiece.model'))))
    model=ctranslate2.Translator(str(folder),device='cpu',compute_type='int8',intra_threads=4)
    return sp,model

def translate(title,body,cache):
    key=hashlib.sha256(('zh-v2'+title+body).encode()).hexdigest()
    dest=cache/(key+'.json')
    if dest.exists():return json.loads(dest.read_bytes())
    sp,model=engine()
    paragraphs=[title]+body.split('\n\n')
    parts=[]
    for index,p in enumerate(paragraphs):
        for sent in re.split(r'(?<=[.!?])\s+(?=[A-Z0-9])',p):
            tokens=sp.encode(sent,out_type=str)
            while tokens:
                end=len(tokens)
                if end>180:
                    end=next((j for j in range(180,100,-1) if tokens[j].startswith('▁')),180)
                parts.append((index,tokens[:end]))
                tokens=tokens[end:]
    outputs=model.translate_batch([s for _,s in parts],beam_size=2,max_batch_size=12,max_decoding_length=400,max_input_length=0)
    result=['']*len(paragraphs)
    for (i,_),out in zip(parts,outputs,strict=True):
        words=out.hypotheses[0]
        if not words or len(words)>=400:raise ValueError('incomplete translation')
        result[i]+=polish(sp.decode(words))
    if not all(result) or not re.search('[一-鿿]',''.join(result)):raise ValueError('no Chinese text')
    reviewed=Path(__file__).with_name('titles.json')
    titles=json.loads(reviewed.read_bytes()) if reviewed.exists() else {}
    pair=(titles.get(hashlib.sha256(title.encode()).hexdigest()[:12],result[0]),'\n\n'.join(result[1:]))
    dest.write_text(json.dumps(pair,ensure_ascii=False),encoding='utf8')
    return pair

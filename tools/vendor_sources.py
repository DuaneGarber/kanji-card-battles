#!/usr/bin/env python3
"""Cut the open datasets down to the slices this game uses.
usage: vendor_sources.py <kanjivg/kanji dir> <ids.txt> <jamdict.db>
Writes sources/kanjivg.json, sources/ids.txt, sources/dict.json (commit them)."""
import json,sys,sqlite3,collections,os,xml.etree.ElementTree as E
from pathlib import Path
S=Path(__file__).resolve().parent.parent/'sources'
KVG,IDS,DB=sys.argv[1:4]
L=json.loads((S/'levels.json').read_text()); ALL=set(''.join(L.values()))
B=json.loads((S/'bosses.json').read_text())
K='{http://kanjivg.tagaini.net}'
ids={}
for l in open(IDS,encoding='utf8'):
    if l.startswith('#'):continue
    f=l.rstrip('\n').split('\t')
    if len(f)>=3: ids[f[1]]=f
need=set(); todo=list(ALL)
while todo:
    c=todo.pop()
    if c in need: continue
    need.add(c)
    if c in ids: todo+= [x for v in ids[c][2:] for x in v.split('[')[0] if x!=c and not '⿰'<=x<='⿻']
(S/'ids.txt').write_text(''.join('\t'.join(ids[c])+'\n' for c in sorted(need) if c in ids),encoding='utf8')
def node(g):
    o={'e':g.get(K+'element') or ''}
    for a,b in(('original','o'),('number','n'),('part','p')):
        if g.get(K+a): o[b]=g.get(K+a)
    o['c']=[[c.get(K+'type') or '',c.get('d')] if c.tag.endswith('path') else node(c) for c in g]
    return o
kv={}
for c in sorted(need|{x for v in ids.values() if v[1] in need for x in v[1]}):
    p=f'{KVG}/{ord(c):05x}.svg'
    if os.path.exists(p): kv[c]=node(E.parse(p).getroot()[0][0])
(S/'kanjivg.json').write_text('{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in kv.items())+'\n}\n',encoding='utf8')
db=sqlite3.connect(DB); q=lambda s,*a:db.execute(s,a).fetchall()
kd={}
for c in sorted(ALL|need):
    r=q('select ID,stroke_count from character where literal=?',c)
    if not r: continue
    i,n=r[0]; gs=[g[0] for g in q('select ID from rm_group where cid=?',i)]
    rd=lambda t:[v for g in gs for(v,)in q('select value from reading where gid=? and r_type=?',g,t)]
    kd[c]={'strokes':n,'on':rd('ja_on'),'kun':rd('ja_kun'),'m':[v for g in gs for(v,)in q("select value from meaning where gid=? and (m_lang='' or m_lang is null or m_lang='en')",g)]}
# common words written only with kana + kanji from this game's lists
words=collections.defaultdict(list)
pri=collections.defaultdict(set)
for k,t in db.execute('select kid,text from KJP'): pri[k].add(t)
kpri=collections.defaultdict(set)
for k,t in db.execute('select kid,text from KNP'): kpri[k].add(t)
kana=lambda c:'ぁ'<=c<='ヿ'
WO=[l.split() for l in (S/'words.txt').read_text(encoding='utf8').splitlines()]
prefer={(w[0],w[2],w[1]) for w in WO}
force={w for b in B.values() for w in b['w']}|{w[2] for w in WO}
irr={k for k,_ in db.execute('select kid,text from KJI')}
for kid,seq,t in db.execute('select ID,idseq,text from Kanji').fetchall():
    if kid in irr or(kid not in pri and t not in force) or len(t)>5: continue
    ks=[c for c in t if not kana(c)]
    if not ks or(t not in force and any(c not in ALL for c in ks)): continue
    rs=q('select ID,text from Kana where idseq=? and nokanji=0 order by ID',seq) or q('select ID,text from Kana where idseq=? order by ID',seq)
    rs=[r for r in rs if not q('select 1 from KNR where kid=?',r[0]) or t in [x[0] for x in q('select text from KNR where kid=?',r[0])]]
    if not rs: continue
    r=rs[0]
    s=q('select ID from Sense where idseq=? order by ID',seq)[0][0]
    gl=[g for(g,)in q("select text from SenseGloss where sid=? and lang in('','eng') ",s)][:2]
    uk=bool(q("select 1 from misc where sid=? and text like '%kana alone%'",s))
    nf=min([int(x[2:]) for x in pri[kid] if x[:2]=='nf'] or [60])
    if 'ichi1' in pri[kid]: nf-=15
    if uk: nf+=60
    for c in set(ks):
        if c in ALL: words[c].append([nf,t,r[1],gl,[x[1] for x in rs]])
W={c:sorted(v,key=lambda x:((c,x[1],x[2]) not in prefer,x[1] not in B.get(c,{'w':[]})['w'],x[0]))[:14] for c,v in sorted(words.items())}
j=lambda d:'{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in d.items())+'\n}'
(S/'dict.json').write_text('{"kanji":'+j(kd)+',\n"words":'+j(W)+'}\n',encoding='utf8')
print(len(kv),'kanjivg',len(need),'ids',len(kd),'kanjidic',len(W),'word lists')

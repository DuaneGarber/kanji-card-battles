#!/usr/bin/env python3
"""sources/ -> js/data.js   (python3 tools/build_data.py)"""
import re,sys
from recipes import *
ROOT=S.parent
L=json.loads((S/'levels.json').read_text()); B=json.loads((S/'bosses.json').read_text())
D=json.loads((S/'dict.json').read_text()); KD,W=D['kanji'],D['words']
P={}
for l in(S/'parts.txt').read_text().splitlines():
    if l and l[0]!='#': c,nm,f=l.split('\t'); P[c]={'n':nm,'f':f}
# Five bosses where the datasets name a component differently. Strokes checked by hand
# against KanjiVG; stroke indexes below must still cover the kanji exactly once.
REV={
 '争':([('⺈',[0,1]),('⺕',[2,3,4]),('亅',[5])],''),
 '与':([('与ノ',[0,1]),('一',[2])],'The top of 与 has no character of its own, so its card shows just those two strokes. 写 uses the same shape.'),
 '告':([('𠂒',[0,1,2,3]),('口',[4,5,6])],''),
 '先':([('𠂒',[0,1,2,3]),('儿',[4,5])],''),
 '単':([('⺍',[0,1,2]),('日',[3,4,5,6]),('十',[7,8])],''),
 '飛':([('飛翼',[0,1,2]),('飛身',[3,4,5]),('飛翼',[6,7,8])],'飛 is one picture of a bird and has no official parts. These cards are groups of its strokes: wing, body, wing.'),
}
STORK=('一','隹','𠂉')
bad=set('丶丨')
def recs(k):
    v,p=verified(k); out=[]
    for c,g in v.items():
        g=[list(x) for x in g]
        if set(STORK)<=set(c):   # 𮥶 = 𠂉+一+隹, as cjkvi-ids spells it
            m=set()
            for x in list(g):
                if x[0] in STORK: m|=x[1]; g.remove(x)
            g.append(['𮥶',m])
        if all(x[0] in P for x in g): out.append([(a,sorted(b)) for a,b in g])
    if k in REV: out=[REV[k][0]]
    for r in out: assert sorted(i for _,s in r for i in s)==list(range(len(p))),k
    # a boss is built from its most recognisable pieces: avoid splitting down to single strokes
    out.sort(key=lambda r:(sum(a in '一亅丿八冫儿' for a,_ in r) if k in L['boss'] else 0,-len(r)))
    return out,p
hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
kana=lambda c:'ぁ'<=c<='ヿ'
WO={l.split()[0]:l.split()[1:] for l in(S/'words.txt').read_text(encoding='utf8').splitlines()}
def word(k):
    """best common word for a known kanji: its own word first, else a compound"""
    if k in WO:
        w=[w for w in W[k] if w[1]==WO[k][1] and w[2]==WO[k][0]]; assert w,('word not in JMdict',k,WO[k]); return w[0]
    kun={hira(r.replace('.','').strip('-')) for r in KD[k]['kun']+KD[k]['on']}
    ws=[w for w in W.get(k,[]) if len(w[1])<=4]
    own=[w for w in ws if [c for c in w[1] if not kana(c)]==[k] and w[2] in kun and w[0]<45]
    return (own or ws or [None])[0]
MO={k:v.split('/') for k,v in (x.split('=') for x in '''院=institution,経=pass thru,更=renew,回=round/revolve,注=pour/notes,活=lively/living,兄=elder brother,地=ground/earth,
暗=darkness/shade,座=seat/sit,役=duty/role,等=equal/etc.,利=profit/benefit,権=authority/rights,果=fruit/carry out,質=quality/substance,側=side,去=gone/leave,払=pay,支=branch/support,彼=he,
代=substitute/generation,安=cheap/peaceful,台=a stand,計=plan/measure,通=pass through/commute,急=hurry/sudden,正=correct,配=distribute,性=nature/gender,供=offer/accompany,労=labor/toil,
連=take along/connect,組=assemble/unite,確=firm/confirm,頭=head,達=reach/attain,名=name,分=part/understand,後=behind/later,記=account/narrative,命=life/fate,可=can/passable,他=other,
渡=cross/deliver,付=attach,折=fold/break,四=four,場=place,品=goods,員=member,昨=yesterday,度=degrees/time'''.replace('\n','').split(','))}
def means(k):
    m=MO.get(k) or KD[k]['m'][:2]
    if not all(x in KD[k]['m'] for x in m): print('meaning not in KANJIDIC',k,m,KD[k]['m']); m=KD[k]['m'][:2]
    return m
W2={l.split()[0]:l.split()[1] for l in(S/'words2.txt').read_text(encoding='utf8').splitlines() if l and l[0]!='#'}
def word2(k,first):
    """a second, different word, so a kanji can also be met as a boss"""
    t=W2.get(k)
    if t=='-': return None
    ws=[w for w in W.get(k,[]) if w[1]!=first[1] and (w[1]==t if t else len(w[2])<=6)]
    if t and not ws: print('no second word',k,t,[w[1] for w in W.get(k,[])][:12])
    return ws[0] if ws else None
gloss=lambda w:re.sub(r'\s*\(.*?\)\s*',' ',w[3][0]).strip() or w[3][0]
num=lambda d:re.sub(r'(\.\d)\d+',r'\1',d)
K={}; used=set()
for lv in L:
    for k in L[lv]:
        r,p=recs(k)
        if lv!='boss': r=[x for x in r if not {'丿','亅'}&{a for a,_ in x} and sum(a=='一' for a,_ in x)<2]
        if not r: continue
        seen=[];r=[x for x in r if not(sorted(a for a,_ in x) in seen or seen.append(sorted(a for a,_ in x)))]
        w=word(k)
        if lv!='boss' and not w: print('no word',k); continue
        o={'l':lv[:2] if lv!='boss' else 'boss','m':means(k),'r':[[[a,s] for a,s in x] for x in r],'s':[num(d) for d in p],'on':KD[k]['on'],'kun':KD[k]['kun']}
        if lv=='boss':
            b=B[k]; o['m']=b['m']; o['allm']=KD[k]['m']
            for m in b['m']: assert any(m==x or m==x.split(' (')[0] or x.startswith(m) for x in KD[k]['m']),(k,m,KD[k]['m'])
            o['w']=[]
            for t in b['w']:
                c=[w for w in W[k] if w[1]==t]; assert c,(k,t); alt=[r for r in c[0][4] if r!=c[0][2]]; o['w'].append([c[0][1],c[0][2],c[0][3][0]]+([alt] if alt else []))
            if k in REV and REV[k][1]: o['note']=REV[k][1]
        else: o['w']=[[x[1],x[2],gloss(x)]+([alt] if (alt:=[r for r in x[4] if r!=x[2]]) else []) for x in (w,word2(k,w)) if x]; o['allm']=KD[k]['m']
        assert KD[k]['strokes']==len(p),(k,'stroke count',KD[k]['strokes'],len(p))
        K[k]=o; used|={a for x in r for a,_ in x}
# kanji that sit whole inside a bigger one (音 in 意): both datasets must show the small one as a component,
# and the strokes left over must be exactly the parts added. o['g'] = [[small kanji, [[part, strokes], ...]], ...]
for b,o in K.items():
    g=[]
    for c,x in verified(b)[0].items():
        for i,(k,sk) in enumerate(x):
            rest=x[:i]+x[i+1:]
            if k in K and len(K[k]['s'])==len(sk) and rest and all(a in P for a,_ in rest) and not {'丿','亅','一'}&{a for a,_ in rest}: g.append([k,[[a,sorted(q)] for a,q in rest]])
    g=[x for i,x in enumerate(g) if all(sorted(a for a,_ in x[1])!=sorted(a for a,_ in y[1]) or x[0]!=y[0] for y in g[:i])]
    g.sort(key=lambda x:(x[0],len(x[1]),str(x[1])))
    if g: o['g']=g; used|={a for _,x in g for a,_ in x}
# part pictures: the part's own drawing if KanjiVG has one, else its strokes inside a kanji
for c in list(P):
    if c not in used: print('unused part',c); del P[c]; continue
    if c in KV: _,p=units(c)
    else:
        k,x=next((k,x) for k,o in K.items() for r in o['r'] for a,x in r if a==c); p=[K[k]['s'][i] for i in x]
    P[c]['s']=[num(d) for d in p]
    P[c]['k']=[k for k,o in K.items() if any(a==c for r in o['r'] for a,_ in r)]
js='// Generated by tools/build_data.py from sources/. Do not edit by hand.\nconst DATA={"parts":'
j=lambda d:'{\n'+',\n'.join(json.dumps(a,ensure_ascii=False)+':'+json.dumps(b,ensure_ascii=False,separators=(',',':')) for a,b in d.items())+'\n}'
js+=j(P)+',\n"kanji":'+j(K)+'};\nif(typeof module!=="undefined")module.exports=DATA;\n'
(ROOT/'js/data.js').write_text(js,encoding='utf8')
print(len(P),'parts',collections.Counter(o['l'] for o in K.values()),len(js)//1024,'KB')
if '-g' in sys.argv: print(*(k+'+'+'+'.join(a for a,_ in x)+'='+b for b,o in K.items() for k,x in o.get('g',[])))
if '-v' in sys.argv:
    for k,o in K.items(): print(k,'|'.join('+'.join(a for a,_ in r) for r in o['r']),','.join(o['m']),*[' '.join(w) for w in o['w']],sep='  ')

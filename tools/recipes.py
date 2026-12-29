"""Work out which part lists really make each kanji.
A recipe counts only when BOTH datasets give it:
 - KanjiVG: the parts' stroke groups use every stroke of the kanji exactly once
 - cjkvi-ids: expanding the structure sequence gives the same parts"""
import json,itertools,collections
from pathlib import Path
S=Path(__file__).resolve().parent.parent/'sources'
KV=json.loads((S/'kanjivg.json').read_text(encoding='utf8'))
IDS={f[1]:f[2:] for f in(l.split('\t') for l in(S/'ids.txt').read_text(encoding='utf8').splitlines())}
# same component, different code points in the two datasets
AL={'彐':'⺕','ヨ':'⺕','𠂊':'⺈','𩙿':'飠','糹':'糸','辶':'⻌','⺮':'竹','𥫗':'竹','牜':'牛','𤣩':'王','𧾷':'足','⺼':'月','⺀':'冫','⺉':'刂','訁':'言','釒':'金','𭕄':'⺍','㓁':'罒','⺲':'罒','兀':'兀','⺌':'⺌','⻏':'⻏','㐅':'乂','龵':'手','⺷':'羊','𦍌':'羊','𤴔':'疋','衤':'衤','⺊':'卜','⺗':'㣺','己':'己','巳':'巳','癶':'癶'}
n=lambda c:AL.get(c,c)
ST={'㇐':'一','㇒':'丿','㇔':'丶','㇑':'丨'}
BIN='⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻'
def units(k):
    """named stroke groups of k -> [(name, frozenset(stroke idx))], and the stroke paths"""
    U=set(); paths=[]; split=collections.defaultdict(set)
    def go(g):
        mine=set()
        for c in g['c']:
            if isinstance(c,list):
                i=len(paths); paths.append(c[1]); mine.add(i)
                if c[0][:1] in ST: U.add((ST[c[0][0]],frozenset([i])))
            else: mine|=go(c)
        if g['e']:
            if 'p' in g: split[g['e'],g.get('n')]|=mine
            else: U.add((n(g['e']),frozenset(mine)))
            if g['e']=='𠂉' : pass
        return mine
    go(KV[k])
    for (e,_),m in split.items(): U.add((n(e),frozenset(m)))
    return U,paths
def kvg_covers(k,mx=4):
    U,p=units(k); N=len(p); by=collections.defaultdict(list); out={}
    for e,s in sorted(U,key=lambda x:(x[0],sorted(x[1]))):  # fixed order, so every build gives the same file
        if len(s)<N: by[min(s)].append((e,s))
    # exact cover, always filling the lowest unused stroke
    def go(used,acc):
        if len(used)==N:
            if len(acc)>1: out.setdefault(tuple(sorted(e for e,_ in acc)),list(acc))
            return
        if len(acc)==mx: return
        i=next(i for i in range(N) if i not in used)
        for e,s in by[i]:
            if not s&used: go(used|s,acc+[(e,s)])
    go(frozenset(),[]); return out,p
def parse(s):
    s=[c for c in s]
    def t():
        c=s.pop(0)
        if c in BIN: return [t(),t()]
        if c in '⿲⿳': return [t(),t(),t()]
        return c
    r=t(); return r
def ids_opts(node,depth=0):
    if isinstance(node,list):
        o=[]
        for combo in itertools.product(*[ids_opts(x,depth) for x in node]): o.append(tuple(sorted(itertools.chain(*combo))))
        return {x for x in o if len(x)<=4}
    out={(n(node),)}
    if depth<5: out|=ids_covers(node,depth+1)
    return out
def ids_covers(k,depth=0):
    out=set()
    for v in IDS.get(k,[]):
        q=v.split('[')[0]; tag=v[len(q):]
        if tag and 'J' not in tag and any('J' in x.split('[')[-1] for x in IDS[k] if '[' in x): continue  # Japanese form only
        if q==k or len(q)<2: continue
        out|=ids_opts(parse(q),depth)
    return out
SIDE={'⻖':'阝','⻏':'阝'}
def verified(k):
    """{sorted parts: [(part, strokes)]} agreed by both datasets, plus stroke paths"""
    if k not in KV: return {},[]
    kc,p=kvg_covers(k); ic=ids_covers(k)
    ic={tuple(sorted(x)) for x in ic}
    return {c:v for c,v in kc.items() if tuple(sorted(SIDE.get(x,x) for x in c)) in ic},p
if __name__=='__main__':
    L=json.loads((S/'levels.json').read_text())
    for lv,ks in L.items():
        print('==',lv)
        no=''
        for k in ks:
            v,_=verified(k)
            if v: print(k,' | '.join('+'.join(c) for c in v),end='   ')
            else: no+=k
        print('\nNONE',no)
    for k in L['boss']:
        if not verified(k)[0]: print(k,'kvg',list(kvg_covers(k)[0])[:6],'ids',list(ids_covers(k))[:6])

// Independent recheck of js/data.js. Reads the sources again and does not use the builder's code.
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../sources',f),'utf8');
const D=require('../js/data.js'),KV=JSON.parse(src('kanjivg.json')),DI=JSON.parse(src('dict.json')),L=JSON.parse(src('levels.json'));
const G=require('../js/engine.js');let n=0;const bad=[];let grown=0;const ok=(c,m)=>{n++;if(!c)bad.push(m)};
const num=d=>d.replace(/(\.\d)\d+/g,'$1'),flat=g=>g.c.flatMap(c=>Array.isArray(c)?[num(c[1])]:flat(c));
const HAND='争与告先単飛',STORK='𮥶',SAME={'⺕':'彐ヨ','⺈':'𠂊勹','飠':'𩙿食','⻌':'辶','竹':'⺮𥫗','⺍':'𭕄','罒':'㓁⺲','乂':'㐅','王':'𤣩','足':'𧾷','⻖':'阝','糸':'糹','羊':'𦍌⺷'};
const ids={};for(const l of src('ids.txt').split('\n')){const f=l.split('\t');if(f[1])ids[f[1]]=f.slice(2)}
const same=(p,c)=>p===c||(SAME[p]||'').includes(c);
// can the structure sequence of k be cut into exactly these parts?
function cuts(k,parts,depth=0){if(depth>6)return false;
  return(ids[k]||[]).some(v=>{const cs=[...v.split('[')[0]].filter(c=>!(c>='⿰'&&c<='⿻'));if(cs.length===1&&cs[0]===k)return false;return seq(cs,parts,depth)})}
function seq(cs,parts,depth){if(!cs.length)return!parts.length;if(cs.length>parts.length+3)return false;const[c,...rest]=cs;
  for(let i=0;i<parts.length;i++)if(same(parts[i],c)&&seq(rest,parts.filter((_,j)=>j!==i),depth))return true;
  return depth<6&&(ids[c]||[]).some(v=>{const x=[...v.split('[')[0]].filter(q=>!(q>='⿰'&&q<='⿻'));return!(x.length===1&&x[0]===c)&&seq([...x,...rest],parts,depth+1)})}
for(const k in D.kanji){const o=D.kanji[k],e=DI.kanji[k];
  ok(o.s.join()===flat(KV[k]).join(),k+' strokes differ from KanjiVG');ok(o.s.length===e.strokes,k+' stroke count differs from KANJIDIC2');
  ok(o.m.every(m=>e.m.some(x=>x===m||x.startsWith(m))),k+' meaning not in KANJIDIC2');ok([...o.on].every(r=>e.on.includes(r))&&o.kun.every(r=>e.kun.includes(r)),k+' reading not in KANJIDIC2');
  for(const w of o.w)ok(DI.words[k].some(x=>x[1]===w[0]&&x[2]===w[1])&&w[0].includes(k),k+' word not in JMdict '+w);
  for(const r of o.r){const ps=r.map(x=>x[0]);ok(r.flatMap(x=>x[1]).sort((a,b)=>a-b).join()===o.s.map((_,i)=>i).join(),k+' strokes not used exactly once');
    if(!HAND.includes(k))ok(cuts(k,ps),`${k} = ${ps.join('+')} not in cjkvi-ids`);
    ok(ps.every(p=>D.parts[p]),k+' unknown part')}
  // growing: the small kanji plus the added parts must be this kanji, in both datasets, with no stroke missing or used twice
  for(const[c,x]of o.g||[]){const ps=x.map(y=>y[0]),add=x.flatMap(y=>y[1]);grown++;ok(!!D.kanji[c]&&new Set(add).size===add.length&&add.length+D.kanji[c].s.length===o.s.length,`${c}+${ps}=${k} strokes`);
    ok(cuts(k,[c,...ps]),`${c}+${ps.join('+')}=${k} not in cjkvi-ids`);ok(ps.every(p=>D.parts[p]),`${k} grows with an unknown part`);
    const grp=[];(function go(g){g.c.forEach(y=>Array.isArray(y)||go(y));if(g.e===c)grp.push(flat(g).length)})(KV[k]);ok(grp.some(n=>n===D.kanji[c].s.length),`${c} is not a whole piece of ${k} in KanjiVG`)}}
ok([...L.boss].every(k=>D.kanji[k]?.l==='boss'),'a boss is missing');ok(Object.values(D.kanji).filter(o=>o.l==='boss').length===L.boss.length,'extra boss');
// every boss question, many times: one right answer, and no wrong answer that is also true
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
for(const pool in G.POOLS){G.newRun(5,[],pool);for(const k of G.POOLS[pool]){G.S.fight={asked:[]};const seen=new Set();for(let i=0;i<(pool==='picks'?150:60);i++){const z=G.makeQuiz(k),e=DI.kanji[k],wrong=z.opts.filter((_,j)=>j!==z.a);seen.add(z.kind);
  ok(z.opts.length===4&&new Set(z.opts).size===4&&z.a>=0,k+' options '+z.opts);
  if(z.kind==='mean')ok(wrong.every(w=>!w.split(', ').some(m=>e.m.includes(m))),k+' true meaning offered as wrong: '+wrong);
  else if(z.kind==='on')ok(e.on.includes(z.opts[z.a])&&wrong.every(w=>!e.on.includes(w)&&!e.kun.map(r=>r.split('.')[0]).includes(hira(w))),k+' true reading offered as wrong: '+wrong);
  else{const word=z.q.match(/read (.+)\?/)[1],es=DI.words[k].filter(x=>x[1]===word);ok(es.some(x=>x[2]===z.opts[z.a])&&wrong.every(w=>!es.some(x=>x[4].includes(w))),k+' word reading '+z.q+wrong)}}
  if(process.argv[2]==='-v'){G.S.fight.asked=[];console.log(pool,k,[...seen].map(()=>{const z=G.makeQuiz(k);return z.q+' '+z.opts.map((t,i)=>i===z.a?`[${t}]`:t).join(' / ')}).join(' | '))}}}
console.log(`${n} checks, ${bad.length} failed; ${Object.keys(D.kanji).length} kanji, ${Object.values(D.kanji).reduce((a,o)=>a+o.r.length,0)} recipes, ${grown} ways to grow`);
if(bad.length){console.log([...new Set(bad)].slice(0,40).join('\n'));process.exit(1)}

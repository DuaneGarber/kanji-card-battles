/* Game rules. No DOM in here: ui.js draws what these functions report, test/ plays them headless.
   Actions push plain events onto G.ev, and the UI animates them in order. */
(function(root,DATA){
const CHAPTERS=3;
const STARTER=['土','寸','厶','氵','女','子','心','立','木','目','月','宀','毎','力'],STONE=['日','口'],STONES=4,TRIPLE=10,GROW=6,LEARN=6;
const FAM={
  strike:{t:'+3 damage'},guard:{t:'+4 block'},flow:{t:'draw 1 card'},
  fire:{t:'2 burn'},life:{t:'heal 2'},voice:{t:'weaken 1'},plain:{t:'no extra effect'}};
const STAMPS={
  seal:{n:'Cinnabar seal',t:'Your first fusion each turn deals 5 more damage.'},
  brush:{n:'Horsehair brush',t:'Kanji made from 3 or more parts deal 6 more damage.'},
  pot:{n:'Water pot',t:'Rinse twice each turn.'},
  weight:{n:'Paperweight',t:'Start every fight with 10 block.'},
  lamp:{n:'Oil lamp',t:'Whenever you apply burn, apply 1 more.'},
  stick:{n:'Ink stick',t:'Get 1 extra ink on the first two turns of a fight.'},
  tea:{n:'Tea cup',t:'Heal 6 after every fight.'},
  scroll:{n:'Long scroll',t:'Hold 1 more card in your hand.'},
  knife:{n:'Grafting knife',t:'Kanji you grow deal 7 more damage.'},
  fresh:{n:'Blank page',t:'A kanji you have not fused before in this fight deals 3 more damage.'}};
// moves: a=attack g=guard b=blot (adds a dead card) c=charge (next attack doubled)
const FOES={
  drip:{n:'Drip',hp:44,m:[['a',7],['a',9],['g',8]]},
  moth:{n:'Paper moth',hp:40,m:[['a',5],['b',1],['a',10]]},
  crumple:{n:'Crumple',hp:50,m:[['g',7],['a',10],['a',6]]},
  snail:{n:'Inkwell snail',hp:54,m:[['a',6],['g',10],['a',11]]},
  crab:{n:'Eraser crab',hp:48,m:[['a',8],['a',8],['b',1]]},
  heron:{n:'Ruler heron',hp:46,m:[['c',0],['a',7],['a',7]]},
  jelly:{n:'Lamp jelly',hp:42,m:[['b',1],['a',9],['a',9]]},
  cloud:{n:'Blot cloud',hp:52,m:[['b',2],['a',8],['g',8],['a',11]]},
  owl:{n:'Wax owl',hp:78,elite:1,m:[['a',9],['c',0],['a',8],['g',12]]},
  serpent:{n:'Scroll serpent',hp:84,elite:1,m:[['a',6],['b',1],['a',12],['a',9]]},
  tanuki:{n:'Copy badger',hp:80,elite:1,m:[['g',14],['a',12],['b',1],['a',10]]}};
const BOSSMOVES=[[['a',8],['b',1],['a',11],['c',0],['a',8]],[['a',9],['g',12],['c',0],['a',8],['b',1]],[['b',1],['a',12],['a',8],['g',10],['a',12]]];
// boss answers that are too close in meaning to appear as wrong choices for each other
const NEAR=['限規','告警','資富','落失','件類','打殺','打争','殺争','観想','守警','追係','単完','込容','込増','職係','与資','増富','限完','警規','落殺','害殺','害失','害打','件職','込御'];
// The same idea for the bosses of the N5, N4 and N3 sets: kanji in one line share or nearly share a meaning.
const ALIKE=`時分間度頃 見観映現 後先次昨去終最前 昨近早 間空台場地所野園町側席座 話語談伝告聞答問 学教研勉験試理 字記紙題語 名 男夫兄彼者員私坊他 天空晴 休安和 会集合組連付和訪談 作仕動労役法化 社院会 代化更転回換 開始 運動転走通進登退去渡経訪飛追達 物品具質体件 体足頭指命身 明晴映青 朝昼晩暗早 理法式計意思想規因定 法規権政 海洋港渡 正真信確定公可 売買貸取払得富利資 持取得付有 院室駅社園 英漢和 台座席場 強権能警力 勤労勉苦痛疲困敗険害失死 題問談件 住室町 親祖兄妹 思想意夢情好感信 味果飯酒飲 急早忙走 死殺去失 質格性位等品 合和相会組連 合服 続次連列 選取決定 記字紙例 放投失 数多百四 位格等列度級 加付増込多 治政役公権守 美好福 活命 福利富 福命運 彼他相 支助賛供持守 種類他 配供伝渡 達得登着 完全 開 単完 可能 花草 運持 通経渡 用 特単 広遠 強勉 転回 安利 反争 登進 例式 退去終 忘失去 答合 告談 与供配 増加 住居 台席 待留 夢想 時代 強数確 性男夫 賛可正 絵映 記話語談 理組列 次位 苦試験 分支 後側 古祖兄 古去昨 新更 最多 全多 等合相 果達 暗黒 待支 読学研 貸供 権正 完終果達 係連員者 職労仕役作 守助 限定終最 込多集 容体 争敗 落敗 増進登 富多 想夢`.split(' ');
const K=DATA.kanji,P=DATA.parts,ALLB=Object.keys(K).filter(k=>K[k].l==='boss');
/* Which kanji can be bosses. "picks" is the hand-made set: those 29 stay locked until beaten. In the other sets
   only the run's own three bosses are locked. */
const of=(...l)=>Object.keys(K).filter(k=>l.includes(K[k].l)&&!'坊頃'.includes(k));
const POOLS={n5:of('n5'),n4:of('n4'),n3:of('n3','boss'),picks:ALLB};
const poolId=()=>S.pool||'picks',QUIZ={n5:[...POOLS.n5,...POOLS.n4],n4:POOLS.n4,n3:POOLS.n3,picks:ALLB};
const locked=k=>!S.beaten.includes(k)&&(poolId()==='picks'?K[k].l==='boss':S.bosses.includes(k));
/** the parts a boss is built from: its most recognisable pieces */
const recipe=k=>K[k].l==='boss'?K[k].r[0]:K[k].r.reduce((a,b)=>b.length<a.length?b:a);
const key=a=>[...a].sort().join('+');
const REC={};for(const k in K)for(const r of K[k].r)(REC[key(r.map(x=>x[0]))]??=[]).push(k);
// GROW_TO[音]['心'] = [意]: kanji that become a bigger one when these parts are added
const GROW_TO={};for(const b in K)for(const[k,x]of K[b].g||[])((GROW_TO[k]??={})[key(x.map(y=>y[0]))]??=[]).push(b);
// difficulty per chapter: creature health and attack, boss attack and health. test/sim.js shows the effect.
const G={ev:[],TUNE:{hp:[1,1.4,1.8],am:[2,2.35,2.65],boss:[1.6,2.05,2.45],bhp:[95,155,210]}};
const say=(t,o={})=>G.ev.push({t,...o});
let S=null;
function rnd(){S.seed=(S.seed*1664525+1013904223)>>>0;let t=S.seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const ri=n=>Math.floor(rnd()*n),pick=a=>a[ri(a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const has=s=>S.stamps.includes(s);
const card=(p,o={})=>({id:S.nid++,p,...o});
const route=c=>['fight','fight',...(CHAPTERS>1?['camp','elite']:['fight']),'boss'];

/** avoid: bosses already beaten, used last. due: bosses whose question was missed, up to two return first. */
function newRun(seed=(Math.random()*2**32)>>>0,avoid=[],pool='picks',due=[]){
  S={v:3,stone:[],lv:{},pool,seed,nid:1,hp:70,max:70,deck:[],stamps:[],ch:0,node:0,screen:'map',bosses:[],beaten:[],foes:[],forged:{},stats:{turns:0,fused:0,right:0,asked:0,triple:0,grown:0}};
  G.S=S;S.deck=STARTER.map(p=>card(p));S.stone=STONE.map(p=>card(p));
  const all=POOLS[pool],back=shuffle(all.filter(k=>due.includes(k))).slice(0,2),rest=all.filter(k=>!back.includes(k)),fresh=rest.filter(k=>!avoid.includes(k)),old=rest.filter(k=>avoid.includes(k));
  const order=[...back,...shuffle(fresh),...shuffle(old)];
  S.bosses=order.slice(0,CHAPTERS).sort((a,b)=>K[a].s.length-K[b].s.length);
  S.foes=shuffle(Object.keys(FOES).filter(f=>!FOES[f].elite));S.elites=shuffle(Object.keys(FOES).filter(f=>FOES[f].elite));
  return S}
/* The first published version had one chapter of four stops. Fit those saves to the longer run. */
function upgrade(s){if(s.v>=3)return s;
  if(!(s.v>=2)){s.v=2;const more=ALLB.filter(k=>!s.bosses.includes(k));
    while(s.bosses.length<CHAPTERS)s.bosses.push(more.splice(Math.floor(Math.random()*more.length),1)[0]);
    if(s.node===3)s.node=4}
  // version 3 added the inkstone, learned kanji and growing. Older runs get what they would have earned by now.
  s.v=3;s.lv={};s.stats.triple=s.stats.grown=0;s.stone=[...STONE,'土','氵'].slice(0,Math.min(STONES,2+s.ch+(s.node>3?1:0))).map(p=>({id:s.nid++,p}));
  if(s.fight){s.fight.used=[];s.fight.sheet=null}
  if(s.reward&&s.reward.cards){delete s.reward.cards;s.reward.kanji='new'}return s}
const nodeType=()=>route(S.ch)[S.node];
const known=k=>!locked(k)||!!(S.fight&&S.fight.boss===k);

function startFight(){
  const t=nodeType(),boss=t==='boss'?S.bosses[S.ch]:null,T=G.TUNE,mul=T.hp[S.ch],am=(boss?T.boss:T.am)[S.ch];
  let id,f;
  if(boss){id='boss';f={n:'Unread kanji',hp:T.bhp[S.ch],m:BOSSMOVES[S.ch%3]}}
  else{id=t==='elite'?S.elites[S.ch%S.elites.length]:S.foes[(S.ch*2+S.node)%S.foes.length];f=FOES[id]}
  const hp=boss?f.hp:Math.round(f.hp*mul*(1+S.node*.06));
  const F=S.fight={boss,foe:{id,n:f.n,hp,max:hp,block:0,burn:0,weak:0,charge:false,am,m:f.m,i:0},
    draw:shuffle(S.deck.map(c=>({...c}))),hand:[],disc:[],block:has('weight')?10:0,ink:3,used:[],sheet:null,dry:0,rinse:0,turn:0,first:true,made:[],hints:3,builds:0,quiz:null,asked:[],over:null};
  if(boss){ // the boss's own parts join the deck for this fight, never all buried at the bottom
    const ps=recipe(boss).map(x=>card(x[0],{b:1}));
    for(const c of ps)F.draw.splice(F.draw.length-ri(Math.min(13,F.draw.length)),0,c)}
  S.screen='fight';turnStart();return F}
function drawOne(){const F=S.fight;if(!F.draw.length){if(!F.disc.length)return false;F.draw=shuffle(F.disc);F.disc=[];say('shuffle')}
  const c=F.draw.pop();F.hand.push(c);say('draw',{id:c.id});return true}
const handSize=()=>5+(has('scroll')?1:0);
function turnStart(){const F=S.fight;F.turn++;S.stats.turns++;if(F.turn>1)F.block=0;
  F.ink=3+(has('stick')&&F.turn<=2?1:0);F.rinse=has('pot')?2:1;F.first=true;F.used=[];F.sheet=null;
  const kept=F.hand.length;while(F.hand.length<handSize()&&drawOne());if(F.hand.length>kept){helpHand(kept);helpTriple(kept)}say('turn',{n:F.turn})}
/* If nothing in hand fuses, trade one card drawn this turn for one from the deck that does. */
function helpHand(kept){const F=S.fight;if(options().length)return;
  for(let h=F.hand.length-1;h>=kept;h--){const old=F.hand[h];if(old.b)continue;for(let i=F.draw.length-1;i>=0;i--){const c=F.draw[i];F.hand[h]=c;
    if(c.p!=='blot'&&options().length){F.draw[i]=old;return}}F.hand[h]=old}}
/* Finding a three-part kanji is the best move in the game, so it should not depend on luck for long: after a turn
   without one, trade a drawn card or two for the missing parts. It never says that it did, or which kanji it is. */
function helpTriple(kept){const F=S.fight,has3=()=>options().some(o=>o.ids.length>2);if(has3()){F.dry=0;return}
  if(F.dry++<1)return;const own={};avail().forEach(c=>own[c.p]=(own[c.p]||0)+1);
  const all=[];for(const k in K)if(known(k))for(const r of K[k].r)if(r.length>2){const n={},lack=r.map(x=>x[0]).filter(p=>(n[p]=(n[p]||0)+1)>(own[p]||0));if(lack.length<3)all.push([r.map(x=>x[0]),lack])}
  for(const[ps,lack]of shuffle(all)){const from=[],n={};for(const p of lack){const i=F.draw.findIndex((c,j)=>c.p===p&&!from.includes(j)&&!c.b);if(i<0)break;from.push(i)}if(from.length<lack.length)continue;
    ps.forEach(p=>n[p]=(n[p]||0)+1);lack.forEach(p=>n[p]--);S.stone.forEach(c=>n[c.p]>0&&n[c.p]--);
    const out=[];F.hand.forEach((c,i)=>{if(n[c.p]>0)n[c.p]--;else if(i>=kept&&!c.b)out.push(i)});if(out.length<from.length)continue;
    from.forEach((d,i)=>{const h=out[i],t=F.hand[h];F.hand[h]=F.draw[d];F.draw[d]=t});F.dry=0;return}}
const intent=()=>{const e=S.fight.foe,[k,n]=e.m[e.i%e.m.length];
  if(k!=='a')return{k,n:k==='g'?Math.round(n*e.am):n};
  return{k,n:Math.max(1,Math.round(n*e.am*(e.charge?2:1)*(e.weak>0?.7:1)))}};
/** everything that can be fused right now: the hand, and the inkstone parts not used this turn */
const avail=()=>[...S.stone.filter(c=>!S.fight.used.includes(c.id)),...S.fight.hand];
const cards=ids=>{const a=avail();return ids.map(i=>a.find(c=>c.id===i)).filter(Boolean)};
/** kanji these cards make: ok = fuse them now, grow = add them to the kanji on the sheet, later = still an unmet boss */
function match(ids){const F=S.fight,cs=cards(ids),no={ok:[],grow:[],later:[]};if(!cs.length||cs.some(c=>c.p==='blot'))return no;
  const q=key(cs.map(c=>c.p)),l=cs.length>1&&REC[q]||[];
  return{ok:l.filter(known),later:l.filter(k=>!known(k)),grow:(F.sheet&&GROW_TO[F.sheet]?.[q]||[]).filter(known)}}
/** free: three-part kanji and growing cost no ink */
function preview(k,ids,grow){const F=S.fight,cs=cards(ids),fam={},tri=!grow&&cs.length>2;cs.forEach(c=>{const f=P[c.p].f;fam[f]=(fam[f]||0)+1});
  let d=K[k].s.length+(tri?TRIPLE+(cs.length-3)*4:0)+(grow?GROW:0)+(fam.strike||0)*3+cs.reduce((a,c)=>a+(c.up?4:0),0)+(S.lv[k]||0)*LEARN;
  if(F.boss===k)d=d*2+12;
  if(has('seal')&&F.first)d+=5;if(has('brush')&&tri)d+=6;if(has('knife')&&grow)d+=7;if(has('fresh')&&!F.made.includes(k))d+=3;
  return{dmg:d,block:(fam.guard||0)*4,draw:(fam.flow||0)+(tri?1:0),burn:fam.fire?fam.fire*2+(has('lamp')?1:0):0,heal:(fam.life||0)*2,weak:fam.voice||0,free:!!(tri||grow),tri}}
function spend(ids){const F=S.fight,cs=cards(ids);F.used.push(...ids.filter(i=>S.stone.some(c=>c.id===i)));F.hand=F.hand.filter(c=>!ids.includes(c.id));F.disc.push(...cs.filter(c=>c.p!=='blot'&&!S.stone.includes(c)))}
function hurtFoe(n,how){const F=S.fight,e=F.foe,b=how==='burn'?0:Math.min(e.block,n);e.block-=b;let d=n-b;
  if(F.boss&&how!=='boss'&&e.hp-d<1)d=Math.max(0,e.hp-1),say('sealed');
  e.hp=Math.max(0,e.hp-d);say('hit',{n:d,b,how});if(e.hp<=0)win()}
function fuse(ids,k,grow=false){const F=S.fight;if(F.over||F.quiz||!match(ids)[grow?'grow':'ok'].includes(k))return false;
  const v=preview(k,ids,grow),ps=cards(ids).map(c=>c.p),from=grow?F.sheet:null;if(!v.free&&F.ink<1)return false;
  if(v.free)S.stats[grow?'grown':'triple']++;else F.ink--;spend(ids);F.first=false;F.sheet=F.boss===k?null:k;
  if(!F.made.includes(k))F.made.push(k);S.forged[k]=(S.forged[k]||0)+1;S.stats.fused++;
  say('fuse',{k,ps,v,from});
  if(v.block)F.block+=v.block,say('block',{n:v.block});
  if(v.heal)heal(v.heal);
  if(v.weak)F.foe.weak=Math.min(3,F.foe.weak+v.weak),say('weak',{n:v.weak});
  if(v.burn)F.foe.burn+=v.burn,say('burn',{n:v.burn});
  for(let i=0;i<v.draw;i++)drawOne();
  if(F.boss===k){F.builds++;F.quiz=makeQuiz(k);F.quiz.dmg=v.dmg;say('quiz')}
  else hurtFoe(v.dmg,'fuse');
  return true}
function heal(n){const h=Math.min(n,S.max-S.hp);S.hp+=h;if(h)say('heal',{n:h})}
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const allRead=k=>[...K[k].on,...K[k].kun].map(r=>hira(r).replace(/-/g,'').split('.')[0]);
const near=(a,b)=>NEAR.some(n=>n.includes(a)&&n.includes(b))||ALIKE.some(n=>n.includes(a)&&n.includes(b));
// first five letters, so begin and beginning count as the same word
const wset=l=>new Set(l.join(' ').toLowerCase().split(/[^a-z]+/).filter(w=>w.length>2&&!['the','for','and'].includes(w)).map(w=>w.slice(0,5)));
const STEMS=['まも','うしな','お','あらそ','かぎ','う','ふ','つ','と','ころ','あた','こ','さが','たの','はこ','なお','なら','のこ','かよ','ひろ','むか','まな','おく','かえ','くら'];
// readings of every word that is one kanji plus the same ending: ENDS['む'] = よむ, のむ, ...
const ENDS={};for(const k in K)for(const w of K[k].w){const m=w[0].match(/^.([ぁ-ん]*)$/);if(m&&w[1].endsWith(m[1])&&(m[1]||K[k].kun.some(r=>r.replace('.','')===w[1])))(ENDS[m[1]]??=[]).push(w[1])}
/** kinds: on-yomi, kun-yomi inside a real word, meaning. Rotates so a boss tests all it can. */
function makeQuiz(k){const o=K[k],kunw=o.w.find(w=>{const m=w[0].match(/^(.)([ぁ-ん]+)$/);return m&&m[1]===k&&w[1].endsWith(m[2])});
  const solo=o.w.find(w=>w[0]===k&&o.kun.some(r=>r.replace('.','')===w[1]));
  const Q=QUIZ[poolId()],kinds=[...(o.on.length&&!'払'.includes(k)?['on']:[]),'mean',...(kunw||solo?['kun']:[])],F=S.fight;
  const left=kinds.filter(x=>!F.asked.includes(x)),kind=pick(left.length?left:kinds);
  if(!left.length)F.asked=[];F.asked.push(kind);
  let q,a,w=[];
  if(kind==='mean'){q=`What does ${k} mean?`;a=o.m.join(', ');const mine=wset([...o.allm,...o.w.map(x=>x[2])]);
    w=shuffle(Q.filter(x=>x!==k&&!near(x,k)&&![...wset(K[x].m)].some(z=>mine.has(z)))).slice(0,3).map(x=>K[x].m.join(', '))}
  else if(kind==='on'){q=`Which is an on-reading of ${k}?`;a=o.on[0];const mine=allRead(k),seen=new Set();
    w=shuffle(Q.map(x=>K[x].on[0]).filter(Boolean)).filter(r=>r!=='ダース'&&!mine.includes(hira(r))&&!seen.has(r)&&seen.add(r)).slice(0,3)}
  else{const t=kunw||solo,ok=t[0].slice(1),stem=t[1].slice(0,t[1].length-ok.length),bad=[...allRead(k),...(t[3]||[]).map(r=>r.slice(0,r.length-ok.length))];q=`How do you read ${t[0]}?`;a=t[1];
    // wrong choices are real words with the same ending; made-up ones only fill the gaps
    const real=shuffle(ENDS[ok].filter(r=>r!==a&&!bad.includes(r.slice(0,r.length-ok.length)))).sort((x,y)=>(Math.abs(x.length-a.length)>1)-(Math.abs(y.length-a.length)>1));
    const made=shuffle(STEMS.filter(s=>s!==stem&&!bad.includes(s))).sort((x,y)=>Math.abs(x.length-stem.length)-Math.abs(y.length-stem.length)).map(s=>s+ok);
    w=[...new Set([...real,...(ok?made:[])])].slice(0,3)}
  const opts=shuffle([a,...w]);return{k,kind,q,opts,a:opts.indexOf(a),dmg:0,pick:null}}
function answer(i){const F=S.fight,z=F.quiz;if(!z||z.pick!==null)return;z.pick=i;const ok=i===z.a;S.stats.asked++;if(ok)S.stats.right++;
  say('answer',{ok,k:z.k,kind:z.kind});return ok}
const BONUS=22;
function closeQuiz(){const F=S.fight,z=F.quiz;if(!z||z.pick===null)return;F.quiz=null;const ok=z.pick===z.a;
  if(ok)heal(4);hurtFoe(z.dmg+(ok?BONUS:0),'boss')}
function guard(id){const F=S.fight,c=F.hand.find(c=>c.id===id);if(!c||F.over||F.quiz||F.ink<1)return false;
  F.ink--;spend([id]);const n=c.p==='blot'?2:5;F.block+=n;say('block',{n});return true}
function rinse(ids){const F=S.fight;if(F.over||F.quiz||F.rinse<1||!ids.length)return false;ids=ids.filter(i=>F.hand.some(c=>c.id===i));if(!ids.length)return false;F.rinse--;const n=ids.length;spend(ids);say('rinse',{n});
  for(let i=0;i<n;i++)drawOne();return true}
/** every fusion the current hand allows */
function options(){const F=S.fight,cnt={},out=[];avail().forEach(c=>(cnt[c.p]??=[]).push(c));
  for(const k in K)if(known(k))for(const r of K[k].r){const c={},ids=[];let ok=true;
    for(const[p]of r){const n=c[p]=(c[p]||0)+1;const x=cnt[p]&&cnt[p][n-1];if(!x){ok=false;break}ids.push(x.id)}
    if(ok)out.push({k,ids})}
  for(const q in GROW_TO[F.sheet]||{}){const n={},ids=q.split('+').map(p=>cnt[p]?.[(n[p]=(n[p]||0)+1)-1]?.id);if(ids.every(Boolean))for(const k of GROW_TO[F.sheet][q])if(known(k))out.push({k,ids,grow:true})}
  return out}
/** what the hand hides, without saying which kanji it is */
const radar=()=>{const o=options();return{tri:new Set(o.filter(x=>!x.grow&&x.ids.length>2).map(x=>x.k)).size,grow:new Set(o.filter(x=>x.grow).map(x=>x.k)).size}};
/** skip = the kanji already hinted, so a new hint is always a different one */
function hint(skip){const F=S.fight;if(F.hints<1)return null;const o=options().filter(x=>x.k!==skip&&(F.ink||x.grow||x.ids.length>2));if(!o.length)return null;F.hints--;
  return o.find(x=>x.k===F.boss)||pick(o)}
function endTurn(){const F=S.fight,e=F.foe;if(F.over||F.quiz)return;say('foeturn');
  if(e.burn){const b=e.burn;hurtFoe(b,'burn');e.burn=Math.floor(b/2);if(F.over)return}
  e.block=0;const it=intent();
  if(it.k==='a'){const b=Math.min(F.block,it.n);F.block-=b;const d=it.n-b;S.hp=Math.max(0,S.hp-d);e.charge=false;say('ouch',{n:d,b});
    if(S.hp<=0){F.over='lose';S.screen='lost';say('lose');return}}
  else if(it.k==='g')e.block+=it.n,say('foeblock',{n:it.n});
  else if(it.k==='c')e.charge=true,say('charge');
  else{for(let i=0;i<it.n;i++)F.disc.push(card('blot'));say('blot',{n:it.n})}
  if(e.weak)e.weak--;e.i++;turnStart()}
function win(){const F=S.fight;F.over='win';if(has('tea'))heal(6);say('win');
  if(F.boss){S.beaten.push(F.boss);S.max+=10;heal(Math.round(S.max*.5))}
  S.reward={kanji:offer(),stone:S.stone.length<STONES&&FOES[F.foe.id]?.elite?stoneOffer():null,stamps:(F.boss&&S.ch<CHAPTERS-1)||F.foe.id in FOES&&FOES[F.foe.id].elite?shuffle(Object.keys(STAMPS).filter(s=>!has(s))).slice(0,3):null,boss:F.boss};
  S.screen=F.boss&&S.ch===CHAPTERS-1?'won':'reward'}
const count=(...l)=>{const c={};l.flat().forEach(x=>c[x.p]=(c[x.p]||0)+1);return c};
const lacks=(r,c)=>{const n={};return r.filter(p=>(n[p]=(n[p]||0)+1)>(c[p]||0))};
/** kanji these parts can make */
const makes=c=>Object.keys(K).filter(k=>!locked(k)&&K[k].r.some(r=>!lacks(r.map(x=>x[0]),c).length));
/** Three kanji to learn. Each brings the parts you lack for it, at most two, and hits harder from then on.
    At least one has three parts if any can be offered. */
function offer(){const c=count(S.deck,S.stone),w=[];const lvl=S.pool==='n5'?['n5','n4']:S.pool==='n4'?['n4','n5']:['n3','n4','boss'];
  for(const k in K){if(locked(k)||S.lv[k]>1)continue;let b=null;for(const r of K[k].r){const ps=r.map(x=>x[0]),add=lacks(ps,c);if(add.length>(ps.length>2?2:1))continue;
      const x=(ps.length>2?5:2)*[1,1.4,.35][add.length];if(!b||x>b.x)b={k,ps,add,x}}
    if(b){b.x*=lvl.includes(K[k].l)?1:.45;if(GROW_TO[k])b.x*=1.4;w.push(b)}}
  const out=[],take=l=>{let t=rnd()*l.reduce((a,x)=>a+x.x,0),i=0;while(i<l.length-1&&(t-=l[i].x)>0)i++;const g=l[i];w.splice(w.indexOf(g),1);out.push({k:g.k,ps:g.ps,add:g.add})};
  const tri=w.filter(x=>x.ps.length>2);if(tri.length)take(tri);while(out.length<3&&w.length)take(w);return shuffle(out)}
function takeKanji(k){const o=S.reward.kanji&&S.reward.kanji.find(x=>x.k===k);if(k&&!o)return;if(o){o.add.forEach(p=>S.deck.push(card(p)));S.lv[k]=(S.lv[k]||0)+1}else heal(6);S.reward.kanji=null;next()}
/** three deck cards worth having every turn, by how many of the deck's kanji use them */
function stoneOffer(){const c=count(S.deck,S.stone),on=S.stone.map(x=>x.p),m=makes(c),use=p=>m.filter(k=>P[p].k.includes(k)).length;
  return shuffle([...new Set(S.deck.map(x=>x.p))].filter(p=>!on.includes(p))).sort((a,b)=>use(b)-use(a)).slice(0,5).sort(()=>rnd()-.5).slice(0,3)}
/** kanji a part makes with the deck, shown when choosing an inkstone part */
const uses=p=>makes(count(S.deck,S.stone)).filter(k=>P[p].k.includes(k));
function takeStone(p){const i=S.deck.findIndex(c=>c.p===p&&c.up),j=i<0?S.deck.findIndex(c=>c.p===p):i;if(j<0)return;S.stone.push(S.deck.splice(j,1)[0]);S.reward.stone=null;next()}
function takeStamp(s){S.stamps.push(s);S.reward.stamps=null;next()}
function next(){const w=S.reward;if(w&&(w.kanji||w.stamps||w.stone))return;S.reward=null;S.fight=null;S.node++;if(S.node>=route(S.ch).length){S.node=0;S.ch++}S.screen='map'}
function enter(){const t=nodeType();if(t==='camp')S.screen='camp';else if(t==='boss'&&S.screen!=='meet')S.screen='meet';else startFight()}
function camp(what,id){if(what==='rest')heal(Math.round(S.max*.35));const i=S.deck.findIndex(c=>c.id===id);
  if(what==='sharpen'){if(i<0)return;S.deck[i].up=1}if(what==='erase'){if(i<0||S.deck.length<=10)return;S.deck.splice(i,1)}next()}
Object.assign(G,{POOLS,poolId,recipe,CHAPTERS,FAM,STAMPS,FOES,K,P,REC,ALLB,BONUS,key,newRun,load(s){S=G.S=s&&upgrade(s);if(S&&S.reward&&S.reward.kanji==='new')S.reward.kanji=offer()},route,nodeType,enter,startFight,intent,match,preview,fuse,guard,rinse,options,hint,endTurn,answer,closeQuiz,makeQuiz,avail,radar,uses,GROW_TO,TRIPLE,LEARN,takeKanji,takeStone,takeStamp,camp,handSize,near});
root.G=G;if(typeof module!=='undefined')module.exports=G;
})(typeof window!=='undefined'?window:globalThis,typeof DATA!=='undefined'?DATA:require('./data.js'));

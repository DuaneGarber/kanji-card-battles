/* Draws the state in G.S and turns taps into engine calls. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],view=$('#view'),layer=$('#layer'),fx=$('#fx'),app=$('#app');
const {K,P,FAM,STAMPS}=G,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,calm?Math.min(ms,60):ms));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('brushfall.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('brushfall.'+k,JSON.stringify(v))}catch{}}};
let sel=[],busy=false,last=null,altIx=0,seen=new Set(),tip=null; // tip: the hint on show, {k, ids, n parts marked}
let recalled=false;
let book=store.get('book',{forged:{},bosses:{},wins:0,runs:0});
const LEVELS={n5:['N5','18 first kanji, like 時 and 見.'],n4:['N4','90 everyday kanji, like 海 and 開.'],n3:['N3','All 124 N3 kanji in the game.'],picks:['N3 picks','29 harder N3 kanji, like 港 and 飛.']};
// players from before there was a choice were on the N3 picks
const level=()=>LEVELS[store.get('level')]?store.get('level'):book.runs?'picks':null;
/** the last answer about this boss was wrong, so it should come back */
const due=k=>{const b=book.bosses[k];return!!b&&(b.miss??b.ok<b.n)};
const S=()=>G.S,color=f=>`--c:var(--${f})`,live=t=>$('#live').textContent=t;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const save=()=>{store.set('run',S()&&!['won','lost'].includes(S().screen)?S():null);store.set('book',book)};
const partName=p=>p==='blot'?'ink blot':P[p].n;

function cardHTML(c,tag='button',cls=''){if(c.p==='blot')return`<${tag} class="card blot ${cls}" data-id="${c.id}" aria-label="Ink blot, a dead card"><span class="pic">${Art.blot()}</span><span class="nm"><span>blot</span></span></${tag}>`;
  const f=P[c.p].f;return`<${tag} class="card ${c.up?'up':''} ${c.b?'bosspart':''} ${cls}" style="${color(f)}" data-id="${c.id}" data-p="${c.p}" aria-label="${partName(c.p)}, ${FAM[f].t}${cls.includes('stone')?', on your inkstone':''}"><span class="pic">${Art.part(c.p)}</span><span class="nm">${f==='plain'?'':Art.fam(f)}<span>${partName(c.p)}</span></span></${tag}>`}
const effects=v=>[['strike',v.dmg+' damage'],v.free&&['plain','no ink'],v.block&&['guard',v.block+' block'],v.draw&&['flow','draw '+v.draw],v.burn&&['fire',v.burn+' burn'],v.heal&&['life','heal '+v.heal],v.weak&&['voice','weaken '+v.weak]].filter(Boolean).map(([f,t])=>`<span class="chip" style="color:var(--${f})">${Art.fam(f==='plain'?'blot':f)}${t}</span>`).join('');

function top(){const s=S(),t=$('#top');if(!s||s.screen==='title'){t.innerHTML='';return}
  t.innerHTML=`<div class="bar hp" role="img" aria-label="Your health ${s.hp} of ${s.max}"><b style="transform:scaleX(${s.hp/s.max})"></b><span>${s.hp} / ${s.max}</span></div>
  <div class="path" aria-label="Chapter ${s.ch+1}, stop ${s.node+1}">${G.route(s.ch).map((n,i)=>`<i class="${n} ${i<s.node?'done':i===s.node?'now':''}"></i>`).join('')}</div><button data-do="deck">Deck ${s.deck.length}</button><button data-do="menu" aria-label="Menu">Menu</button>`}

/* ---------- fight ---------- */
function intentHTML(){const i=G.intent(),t={a:`Attack ${i.n}`,g:`Guard ${i.n}`,b:`${i.n} blot${i.n>1?'s':''}`,c:'Next hit x2'}[i.k];return`<div class="intent ${i.k}">${Art.fam({a:'strike',g:'guard',b:'blot',c:'up'}[i.k])}${t}</div>`}
function fight(){const s=S(),F=s.fight;
  view.innerHTML=`<div class="fight"><div class="stage">${Art.scene(s.ch)}<div class="who me"><div class="chips" id="mechips"></div><div class="body" id="me">${Art.hero()}</div></div>
   <div class="who foe"><div id="intent"></div><div class="body ${F.boss?'enter':''}" id="foe">${Art.foe(F.foe.id,F.boss,s.ch,F.builds)}</div><div class="tag"><div class="bar"><b id="fhp"></b><span id="fhpt"></span></div><div class="chips" id="fchips"></div></div></div>
   <div class="name">${F.boss?`${F.boss} guards the gate`:F.foe.n}</div><div id="radar" aria-live="polite"></div></div>
   <div id="coach" aria-live="polite"></div><div class="forge" id="forge"></div><div class="hand" id="hand"></div><div class="acts" id="acts"></div></div>`;seen=new Set();sync()}
function sync(){const s=S(),F=s.fight;if(!F||!$('#forge'))return;const e=F.foe;
  $('#fhp').style.transform=`scaleX(${e.hp/e.max})`;$('#fhpt').textContent=`${e.hp} / ${e.max}`;$('#intent').innerHTML=F.over?'':intentHTML();
  $('#mechips').innerHTML=F.block?`<span class="chip g">${Art.fam('guard')}${F.block} block</span>`:'';
  $('#fchips').innerHTML=(e.block?`<span class="chip g">${e.block} block</span>`:'')+(e.burn?`<span class="chip f">${e.burn} burn</span>`:'')+(e.weak?`<span class="chip w">weak ${e.weak}</span>`:'');
  const hp=$('#top .hp');if(hp){hp.querySelector('b').style.transform=`scaleX(${s.hp/s.max})`;hp.querySelector('span').textContent=`${s.hp} / ${s.max}`}
  radar();hand();forge()}
/* says that something is there to find, never what */
let radarWas='';
function radar(){const F=S().fight,el=$('#radar');if(!el)return;const x=F.over||F.quiz?{tri:0,grow:0}:G.radar(),h=(x.tri?'<span class="chip tri">3-part kanji here</span>':'')+(x.grow?`<span class="chip gro">${F.sheet} can grow</span>`:'');
  if(h!==radarWas||!el.innerHTML){radarWas=h;el.innerHTML=h}}
/* The very first fight explains itself: one line at a time, about the thing the player can do right now. */
const teaching=()=>{const s=S();return!book.taught&&book.runs<=1&&s.ch===0&&s.node===0&&s.screen==='fight'&&!s.fight.over};
function coach(){const el=$('#coach');if(!el)return;if(!teaching()){el.innerHTML='';return}
  const F=S().fight,m=G.match(sel),i=G.intent(),x=G.radar(),t=
    m.grow.length?`Your part joins ${F.sheet} and makes a bigger kanji. Press Grow!`
    :x.grow&&F.made.length?`${F.sheet} can grow. Tap a part that turns it into a bigger kanji. It costs no ink.`
    :x.tri&&F.made.length&&!m.ok.length?'Three of your cards make one kanji. Find it for a big hit that costs no ink.'
    :!F.ink?'You are out of ink. Press End turn: the creature acts, then you get 3 more.'
    :m.ok.length?'That is a real kanji. Press Fuse!'
    :!F.made.length?(sel.length?'Good. Now tap the other marked card.':'Tap the marked cards. Together they make a kanji.')
    :!G.options().length?(F.rinse?'Nothing fits together now. Tap cards you do not need, then Rinse to swap them for free.':i.k==='a'?'No pairs left. Tap one card and press Guard to block 5, or end your turn.':'No pairs left. End your turn to draw more cards.')
    :F.turn===1?(i.k==='a'?`See the label? It will hit you for ${i.n}. Find another kanji, or tap one card and Guard.`:'See the label? That is what the creature does next. Find another kanji.')
    :F.turn===2?'The dark parts are your inkstone. You get them back every turn.'
    :F.turn===3?'Colors add effects: red hits harder, blue blocks, green heals, orange burns.'
    :'Stuck? Hint marks cards that fit together.';
  if(el.dataset.t!==t){el.dataset.t=t;el.innerHTML=`<p>${t}</p>`}
  $('[data-do=end]')?.classList.toggle('pulse',!F.ink&&!x.tri&&!x.grow)}
/* the opening move is marked for free */
function openingTip(){if(!teaching()||S().fight.made.length||tip)return;const easy=k=>['n5','n4','n3','boss'].indexOf(K[k].l),o=G.options().sort((a,b)=>easy(a.k)-easy(b.k)||a.ids.length-b.ids.length||K[a.k].s.length-K[b.k].s.length)[0];if(o)tip={...o,n:o.ids.length}}
function hand(){const F=S().fight;let n=0;const av=G.avail(),has=i=>av.some(c=>c.id===i);sel=sel.filter(has);if(tip&&!(tip.ids.every(has)&&(!tip.grow||G.options().some(o=>o.grow&&o.k===tip.k))))tip=null;openingTip();
  const marked=tip?tip.ids.slice(0,tip.n):[],more=tip&&tip.n<tip.ids.length;
  const stones=S().stone,onStone=sel.some(i=>stones.some(c=>c.id===i)),N=stones.length+F.hand.length;$('#hand').style.setProperty('--wide',Math.min(11,Math.max(8,N)));$('#hand').style.setProperty('--cols',Math.min(5,Math.max(4,Math.ceil(N/2))));
  $('#hand').innerHTML=stones.map(c=>cardHTML(c,'button',`stone ${sel.includes(c.id)?'sel':''} ${marked.includes(c.id)?'tip':''} ${F.used.includes(c.id)?'spent':''}`).replace('<button',F.used.includes(c.id)?'<button disabled':'<button')).join('')+F.hand.map(c=>{const isNew=!seen.has(c.id);seen.add(c.id);return cardHTML(c,'button',`${sel.includes(c.id)?'sel':''} ${marked.includes(c.id)?'tip':''} ${isNew?'new':''}`).replace('style="',`style="--n:${isNew?n++:0};`)}).join('');
  F.disc.concat(F.draw).forEach(c=>seen.delete(c.id));
  $('#acts').innerHTML=`<button data-do="rinse" ${F.rinse&&sel.length&&!onStone?'':'disabled'}>Rinse<small>${F.rinse?(sel.length&&!onStone?'swap '+sel.length:'pick cards'):'used'}</small></button>
   <button data-do="guard" ${F.ink&&sel.length===1&&!onStone?'':'disabled'}>Guard<small>1 card, +5</small></button><button data-do="hint" ${F.hints||more?'':'disabled'}>Hint<small>${more?'show more':F.hints+' left'}</small></button><button class="go" data-do="end">End turn<small>${F.draw.length} in deck</small></button>`}
/* what the picked cards can become: grow the kanji on the sheet, or a new one */
const choices=()=>{const m=G.match(sel);return[...m.grow.map(k=>({k,grow:true})),...m.ok.map(k=>({k,grow:false}))]};
function forge(){coach();const F=S().fight,m=G.match(sel),ch=choices(),c=ch[altIx%Math.max(1,ch.length)],k=c&&c.k,v=c&&G.preview(k,sel,c.grow),alt=ch.length>1&&ch[(altIx+1)%ch.length],f=$('#forge');let sheet='',txt='';
  if(k){sheet=Art.kanji(k,{draw:true});txt=`<b>${k===F.boss?'The boss kanji!':c.grow?`${F.sheet} grows into ${k}!`:v.tri?`${sel.length} parts, one kanji!`:'It fits.'}</b><div class="fxs">${effects(v)}</div>${alt?`<button data-do="alt" style="margin-top:4px;min-height:44px">Make ${alt.k} instead</button>`:''}`}
  else if(sel.length){const cs=sel.map(i=>G.avail().find(c=>c.id===i));sheet=`<div class="bits">${cs.map(c=>c.p==='blot'?'':Art.part(c.p)).join('')}</div>`;
    txt=m.later.length?`<b>That makes ${m.later[0]}.</b><small>You have not met it yet. It is waiting as a boss.</small>`:sel.length===1?`<b>${partName(cs[0].p)}</b><small>${cs[0].p==='blot'?'Rinse it away or guard with it.':'In a fusion: '+FAM[P[cs[0].p].f].t+(cs[0].up?', and +4 damage':'')}. Pick another part.</small>`:`<b>Not yet.</b><small>No kanji in this game uses exactly these parts.</small>`}
  else if(tip){const w=K[tip.k].w[0],all=tip.n>=tip.ids.length;txt=(tip.k===F.boss?`<b>You can build ${tip.k} now!</b>`:tip.grow?`<b>${F.sheet} can grow into “${esc(K[tip.k].m[0])}”.</b>`:`<b>You can make “${esc(K[tip.k].m[0])}”.</b>`)+`<small>${tip.k===F.boss?'':`${esc(w[0].replace(tip.k,'〇'))} (${esc(w[1])}). `}${teaching()?'':all?'Tap the marked cards, then Fuse.':'One part is marked. Press Hint again to see the rest.'}</small>`}
  else if(last){sheet=Art.kanji(last);const w=K[last].w[0];txt=`<b>${esc(w[0])} <span style="font-weight:700">${esc(w[1])}</span></b><small>${last}: ${esc(K[last].m.join(', '))}. ${w[0]!==last?`${esc(w[0])} means ${esc(w[2])}.`:''}</small>`}
  else txt=F.boss?`<b>Build ${F.boss}.</b><small>Collect the blue cards. Only ${F.boss} can finish this boss.</small>`:`<b>Fuse parts into a kanji.</b><small>Tap two or more cards that belong together.</small>`;
  f.innerHTML=`<div class="sheet">${sheet}</div><div class="say">${txt}</div><div><button class="go fusebtn" data-do="fuse" ${k&&(F.ink||v.free)?'':'disabled'}>${c&&c.grow?'Grow':'Fuse'}</button><div class="ink" role="img" aria-label="${F.ink} ink left">${[...Array(Math.max(3,F.ink))].map((_,i)=>`<i class="${i<F.ink?'on':''}"></i>`).join('')}</div></div>`}

/* ---------- effects ---------- */
const mid=el=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
function num(el,t,c=''){if(!el)return;const[x,y]=mid(el),d=document.createElement('div');d.className='num '+c;d.textContent=t;d.style.left=x+'px';d.style.top=y-30+'px';fx.append(d);
  d.animate([{transform:'translate(-50%,0) scale(.4)',opacity:0},{transform:'translate(-50%,-30px) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-44px) scale(1)',opacity:1,offset:.7},{transform:'translate(-50%,-80px)',opacity:0}],{duration:calm?600:1000,easing:'ease-out'}).finished.then(()=>d.remove())}
function splat(el,n=10,c='#17110f'){if(calm||!el)return;const[x,y]=mid(el);for(let i=0;i<n;i++){const d=document.createElement('i'),a=Math.random()*6.3,r=50+Math.random()*110,z=6+Math.random()*16;d.style.cssText=`left:${x}px;top:${y}px;width:${z}px;height:${z}px;border-radius:50%;background:${c}`;fx.append(d);
  d.animate([{transform:'scale(1.4)'},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+50}px) scale(.2)`}],{duration:420+Math.random()*320,easing:'cubic-bezier(.1,.7,.4,1)'}).finished.then(()=>d.remove())}}
function stampFx(el,html,ms,size=1.25){if(calm||!el)return;const[x,y]=mid(el),w=el.getBoundingClientRect().width*size,d=document.createElement('div');d.style.cssText=`left:${x-w/2}px;top:${y-w/2}px;width:${w}px;height:${w}px`;d.innerHTML=html;fx.append(d);
  d.animate([{transform:'scale(.55) rotate(-8deg)',opacity:0},{transform:'scale(1)',opacity:1,offset:.22},{transform:'scale(1.04)',opacity:1,offset:.55},{transform:'scale(1.12)',opacity:0}],{duration:ms,easing:'ease-out'}).finished.then(()=>d.remove())}
const HUE={strike:'#ea4530',guard:'#2f54ee',flow:'#12a3b8',fire:'#ff9a1f',life:'#4fbf55',voice:'#b04fc0',plain:'#17110f'};
/* icons of the parts' effects float off the otter, so each colour shows what it did */
function motes(el,f,n=5){if(calm||!el)return;const[x,y]=mid(el);for(let i=0;i<n;i++){const d=document.createElement('div');d.className='mote';d.style.cssText=`left:${x-50+Math.random()*80}px;top:${y+Math.random()*30}px;background:${HUE[f]}`;d.innerHTML=Art.fam(f);fx.append(d);
  d.animate([{transform:'translateY(10px) scale(.3)',opacity:0},{transform:'translateY(-14px) scale(1)',opacity:1,offset:.3},{transform:`translateY(${-60-Math.random()*40}px) scale(.8)`,opacity:0}],{duration:700+Math.random()*300,delay:i*45,fill:'both',easing:'ease-out'}).finished.then(()=>d.remove())}}
const kick=(el,c,o={})=>{if(!el)return;for(const k in o)el.style.setProperty(k,o[k]);el.classList.remove(c);void el.offsetWidth;el.classList.add(c);el.addEventListener('animationend',()=>c!=='dead'&&el.classList.remove(c),{once:true})};
async function fly(k,big){const from=$('.sheet'),to=$('#foe');if(!from||!to||calm)return;const[a,b]=mid(from),[x,y]=mid(to),d=document.createElement('div');d.style.cssText=`left:${a-46}px;top:${b-46}px;width:92px;height:92px`;d.innerHTML=Art.kanji(k,{w:big?9:8});fx.append(d);
  await d.animate([{transform:'scale(1)'},{transform:`translateY(-34px) scale(${big?1.9:1.4}) rotate(-6deg)`,offset:.4},{transform:`translate(${x-a}px,${y-b}px) scale(${big?2.6:1.2}) rotate(5deg)`}],{duration:big?620:430,easing:'cubic-bezier(.5,0,.8,.6)'}).finished;d.remove()}
/* the best moments get a banner: the parts slide together into the kanji */
async function cheer(e){Sound.play('right');const st=$('.stage'),d=document.createElement('div');d.className='cheer';
  d.innerHTML=`<div class="row">${(e.from?[`<span>${Art.kanji(e.from)}</span>`]:[]).concat(e.ps.map(p=>`<span>${Art.part(p)}</span>`)).join('<i>+</i>')}<i>=</i><span class="to">${Art.kanji(e.k)}</span></div><b>${e.from?'It grew!':e.ps.length+' parts!'}</b>`;
  st.append(d);if(!calm)d.animate([{transform:'translate(-50%,-50%) scale(.5) rotate(-4deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1.06) rotate(1deg)',opacity:1,offset:.6},{transform:'translate(-50%,-50%)',opacity:1}],{duration:260,easing:'ease-out'});
  await new Promise(r=>setTimeout(r,900));d.remove()}
async function play(){const ev=G.ev.splice(0);busy=true;const F=S().fight;
  for(const e of ev){const me=$('#me'),foe=$('#foe');switch(e.t){
    case'fuse':last=e.k===F.boss?null:e.k;sel=[];altIx=0;Sound.play(F.boss===e.k?'big':'fuse');book.forged[e.k]=(book.forged[e.k]||0)+1;if(e.v.tri)book.triples=(book.triples||0)+1;if(e.from)book.grown=(book.grown||0)+1;kick(me,'lunge',{'--d':'22px','--r':'5deg'});live(e.k===F.boss?`Built ${e.k}`:`${e.k}, ${K[e.k].m[0]}. ${K[e.k].w[0][0]}, ${K[e.k].w[0][1]}`);if(e.v.free&&F.boss!==e.k)await cheer(e);await fly(e.k,F.boss===e.k||e.v.free);if(F.boss===e.k)kick($('.stage'),'shake');sync();break;
    case'hit':if(e.n){Sound.play(e.how==='burn'?'burn':'hit');kick(foe,'hurt',{'--d':'14px'});if(e.how==='burn')motes(foe,'fire',4);else{stampFx(foe,Art.splash(e.how==='boss'?'#ea4530':'#17110f'),e.how==='boss'?700:420,e.how==='boss'?1.7:1.15);stampFx(foe,Art.slash('#fff'),e.how==='boss'?620:380,1.3);splat(foe,e.how==='boss'?26:9)}}num(foe,e.n||'blocked',e.how==='boss'?'big':e.n?'':'block');sync();await wait(e.how==='burn'?420:260);break;
    case'sealed':num($('.name'),`Only ${F.boss} can finish it`);await wait(250);break;
    case'block':Sound.play('block');motes(me,'guard',4);num(me,'+'+e.n,'block');sync();break;
    case'heal':Sound.play('heal');motes(me,'life',5);num(me,'+'+e.n,'heal');sync();break;
    case'burn':case'weak':motes(foe,e.t==='burn'?'fire':'voice',5);sync();break;
    case'draw':break;
    case'shuffle':Sound.play('shuffle');break;
    case'rinse':Sound.play('rinse');break;
    case'foeturn':sel=[];tip=null;await wait(180);break;
    case'ouch':kick(foe,'lunge',{'--d':'-38px','--r':'-7deg'});await wait(170);Sound.play(e.n?'ouch':'block');if(e.n){kick(me,'hurt',{'--d':'-14px'});kick($('.stage'),'shake');stampFx(me,Art.splash('#17110f'),420,1.1);num(me,'-'+e.n)}else num(me,'blocked','block');sync();await wait(420);break;
    case'foeblock':Sound.play('block');num(foe,'+'+e.n,'block');sync();await wait(380);break;
    case'charge':Sound.play('charge');kick(foe,'hurt',{'--d':'0px'});num(foe,'winds up');await wait(420);break;
    case'blot':Sound.play('blot');splat(foe,12);stampFx(me,Art.splash('#17110f'),600,1);num(me,e.n+' blot'+(e.n>1?'s':''));await wait(420);break;
    case'turn':Sound.play('deal');sync();break;
    case'win':Sound.play('win');splat(foe,30);kick(foe,'dead');await wait(800);break;
    case'lose':Sound.play('lose');await wait(700);break}}
  if(F.over)book.taught=1;busy=false;save();
  if(S().screen!=='fight')return render();
  sync();if(F.quiz)quiz()}

function quiz(){const z=S().fight.quiz,done=z.pick!==null,ok=z.pick===z.a,o=K[z.k];
  layer.innerHTML=`<div class="panel" role="dialog" aria-label="Boss question"><div style="width:120px;height:120px">${Art.kanji(z.k,{draw:!done})}</div><h2>${done?(ok?'Right!':'Not quite.'):jp(z.q)}</h2>
   <div class="opts">${z.opts.map((t,i)=>`<button data-ans="${i}" ${done?'disabled':''} class="${done?(i===z.a?'right':i===z.pick?'wrong':''):''}">${esc(t)}</button>`).join('')}</div>
   ${done?`<p><b>${ok?`+${G.BONUS} bonus damage, and you heal 4.`:`It was ${esc(z.opts[z.a])}. The kanji still hits.`}</b></p>${facts(z.k)}<button class="go" data-do="closequiz">Strike</button>`:`<p>Get it right for ${G.BONUS} bonus damage.</p>`}</div>`;
  (layer.querySelector('[data-do]')||layer.querySelector('button')).focus({preventScroll:true})}
const fmtKun=r=>{const[a,b]=r.replace(/-/g,'').split('.');return b?`${a}(${b})`:a};
const facts=k=>`<div class="words">${K[k].w.map(w=>`<p><b>${esc(w[0])}</b> ${esc(w[1])} <span>${esc(w[2])}</span></p>`).join('')}</div>`;
const readings=k=>[...new Set([...K[k].on,...K[k].kun.map(fmtKun)])].slice(0,4).join('、');
const jp=t=>esc(t).replace(/[぀-ヿ㐀-鿿]+/g,m=>`<span class="j">${m}</span>`);

/* ---------- pages ---------- */
const bigIcon=f=>`<span class="bigicon" style="${color(f==='blot'?'plain':f)}">${Art.fam(f)}</span>`;
const page=(h,c='')=>`<div class="page ${c}">${Art.scene(S()?S().ch:0)}${h}</div>`;
const SC={
title(){const run=store.get('run');view.innerHTML=page(`<div class="eq">${`<span class="t">${Art.part('氵')}</span>+<span class="t">${Art.part('毎')}</span>=<span class="t">${Art.kanji('海',{draw:true})}</span>`}</div><h1>Brushfall</h1><div class="poster">${Art.hero()}${Art.boss('港',0)}</div>
  <div class="panel"><p>Play kanji parts, fuse them into real kanji, and fight your way to a boss you have to read.</p><div class="row">${run?'<button class="go" data-do="resume">Continue run</button>':''}<button class="${run?'':'go'}" data-do="new">New run</button><button data-do="how">How to play</button><button data-do="book">Kanji book</button>${level()?`<button data-do="level">Bosses: ${LEVELS[level()][0]}</button>`:''}</div></div>`,'title')},
map(){const s=S(),t=G.nodeType(),zone=['Red hills','Gold fields','Blue night'][s.ch],n={fight:'A fight ahead',elite:'A strong foe ahead',camp:'A quiet riverbank',boss:'The gate'}[t];
  view.innerHTML=page(`<h2 class="sign">${n}<span class="zone">${zone}, chapter ${s.ch+1} of ${G.CHAPTERS}</span></h2>${Art.road(G.route(s.ch),s.node,s.bosses[s.ch])}<div class="panel tight"><p>${{fight:'Beat it to learn a kanji.',elite:`Tougher than the rest. It carries a stamp with a lasting power${s.stone.length<4?', and room for one more part on your inkstone':''}.`,camp:'Rest, sharpen a card, or erase one.',boss:due(s.bosses[s.ch])?`${s.bosses[s.ch]} is back. You missed a question about it before.`:'Build this kanji, then read it, to get past.'}[t]}</p>${s.stamps.length?`<div class="row">${s.stamps.map(x=>`<span class="chip stampchip">${Art.stampIcon(x)}${STAMPS[x].n}</span>`).join('')}</div>`:''}<button class="go" data-do="enter">${t==='camp'?'Stop here':t==='boss'?'Meet the boss':'Fight'}</button></div>`,'onroad')},
meet(){const s=S(),k=s.bosses[s.ch],o=K[k],ps=G.recipe(k),met=book.bosses[k],hide=met&&!recalled;view.innerHTML=page(`<div class="panel"><h2>${due(k)?`${jp(k)} is back`:`Your boss is ${jp(k)}`}</h2>${hide?`<p>You have met ${k} before. Say its meaning and a reading, then check yourself.</p>`:''}<div class="meet"><div class="big">${Art.kanji(k,{draw:true})}</div>${hide?'<button class="go" data-do="recall">Check</button>':`<dl><div><dt>Meaning</dt><dd>${esc(o.m.join(', '))}</dd></div><div><dt>Readings</dt><dd>${esc(readings(k))}</dd></div><div><dt>Parts</dt><dd>${ps.map(x=>esc(P[x[0]].n)).join(' + ')}</dd></div></dl>`}</div>${hide?'':facts(k)}
  <div class="row">${ps.map(x=>`<div style="width:78px">${cardHTML({p:x[0],b:1,id:0},'div')}</div>`).join('')}</div>${o.note?`<p class="note">${esc(o.note)}</p>`:''}<p>These parts join your deck for this fight. Build ${k}, then answer from memory: you will not see this page again until it is over.</p><button class="go" data-do="enter">Start the fight</button></div>`)},
fight,
reward(){const r=S().reward;if(r.stamps){view.innerHTML=page(`<div class="panel"><h2>${r.boss?`You learned ${jp(r.boss)}`:'Pick a stamp'}</h2><p>${r.boss?`${r.boss} now works in every fight this run. `:''}Choose one stamp to keep for the whole run.</p><div class="offers">${r.stamps.map(s=>`<button class="offer" data-stamp="${s}">${Art.stampIcon(s)}<b>${STAMPS[s].n}</b><small>${STAMPS[s].t}</small></button>`).join('')}</div></div>`);return}
  if(r.stone){view.innerHTML=page(`<div class="panel"><h2>Set a part in your inkstone</h2><p>It leaves your deck and is there every turn, so you never have to draw it.</p><div class="offers">${r.stone.map(p=>{const u=G.uses(p),f=P[p].f;return`<button class="offer" data-stone="${p}" style="${color(f)}"><span class="pic">${Art.part(p)}</span><b>${partName(p)}</b><span class="fam">${FAM[f].t}</span><small>Your deck uses it in ${u.length}</small><span class="mk">${u.slice(0,4).map(k=>Art.kanji(k)).join('')}</span></button>`}).join('')}</div></div>`);return}
  view.innerHTML=page(`<div class="panel"><h2>Learn a kanji</h2><p>You get the parts you lack, and it deals ${G.LEARN} more damage for the rest of the run.</p><div class="offers">${r.kanji.map(o=>{const left=[...o.add],w=K[o.k].w[0],tri=o.ps.length>2;return`<button class="offer learn ${tri?'tri3':''}" data-learn="${o.k}"><span class="pic">${Art.kanji(o.k)}</span><b>${esc(K[o.k].m[0])}</b><small>${esc(w[0])} ${esc(w[1])}</small><span class="ps">${o.ps.map(p=>{const i=left.indexOf(p);if(i>=0)left.splice(i,1);return`<span class="${i>=0?'new':''}">${Art.part(p)}</span>`}).join('')}</span><small>${o.add.length?`${o.add.length} new part${o.add.length>1?'s':''}`:S().lv[o.k]?'Hits even harder':'You have the parts'}</small></button>`}).join('')}</div><button data-do="skip">Skip and heal 6</button></div>`)},
camp(){view.innerHTML=page(`<div style="width:min(40vw,180px)">${Art.hero()}</div><div class="panel"><h2>A quiet riverbank</h2><div class="offers"><button class="offer" data-do="rest">${bigIcon('life')}<b>Rest</b><small>Heal ${Math.round(S().max*.35)} health.</small></button><button class="offer" data-do="sharpen">${bigIcon('strike')}<b>Sharpen</b><small>One card deals 4 more damage in every fusion.</small></button><button class="offer" data-do="erase">${bigIcon('blot')}<b>Erase</b><small>Remove one card so the others come up more.</small></button></div></div>`)},
won(){end(true)},lost(){end(false)}};
function end(ok){const s=S(),l=Object.keys(s.forged),k=s.beaten.at(-1)||s.bosses[s.ch];
  view.innerHTML=page(`<div style="width:min(44vw,200px)">${ok?Art.hero():Art.foe(s.fight.foe.id,s.fight.boss,s.ch,0)}</div><div class="panel"><h2>${ok?'You cleared the run':'The ink got you'}</h2>${ok?`<p>You beat ${s.beaten.map(b=>`<b>${b}</b>`).join(', ')}.${s.beaten.some(due)?` ${s.beaten.filter(due).join(' and ')} will be back, because you missed a question.`:''}</p>${facts(k)}`:`<p>You made it to chapter ${s.ch+1}. ${s.fight.boss?`${s.fight.boss} is ${esc(K[s.fight.boss].m[0])}, as in ${esc(K[s.fight.boss].w[0][0])} ${esc(K[s.fight.boss].w[0][1])}.`:''}</p>`}
  <p>${s.stats.fused} fusions, ${l.length} different kanji, ${s.stats.triple} with three parts or more, ${s.stats.grown} grown, ${s.stats.right} of ${s.stats.asked} boss questions right.</p><div class="kgrid">${l.map(kline).join('')}</div><div class="row"><button class="go" data-do="new">New run</button><button data-do="title">Title screen</button></div></div>`)}
const wordOf=k=>{const w=K[k].w[0];return w[0]===k?esc(w[1]):`${esc(w[0])} ${esc(w[1])}`};
const kline=k=>`<div><b>${k}</b>${wordOf(k)}<br>${esc(K[k].m[0])}</div>`;
function render(){layer.innerHTML='';const s=S();app.dataset.ch=s?s.ch%3:0;top();if(!s)SC.title();else SC[s.screen]();view.scrollTop=0;if(s&&s.screen==='fight'&&s.fight.quiz)quiz()}
const modal=h=>{layer.innerHTML=`<div class="panel" role="dialog">${h}<button class="go" data-do="close">Close</button></div>`;layer.scrollTop=0;layer.querySelector('.go').focus({preventScroll:true})};
function chooser(h,p,start){modal(`<h2>${h}</h2><p>${p}</p><div class="offers lv">${Object.entries(LEVELS).map(([k,[n,t]])=>`<button class="offer ${k===level()?'on':''}" data-level="${k}"><b>${n}</b><small>${t}</small></button>`).join('')}</div>`);layer.dataset.start=start?1:''}
function pickCard(what){modal(`<h2>${what==='sharpen'?'Sharpen which card?':'Erase which card?'}</h2><div class="grid">${S().deck.filter(c=>what==='erase'||!c.up).map(c=>cardHTML(c)).join('')}</div>`);layer.dataset.pick=what}

const DO={
new(){if(store.get('run')&&!layer.dataset.sure&&!S()){layer.dataset.sure=1;modal('<h2>Start over?</h2><p>Your current run will be lost.</p><button data-do="new">Start a new run</button>');return}
  delete layer.dataset.sure;if(!level()){chooser('What are you studying?','Your bosses will be kanji from this level. You can change it on the title screen.',true);return}
  last=null;sel=[];tip=null;recalled=false;const met=Object.keys(book.bosses),lv=level();G.newRun(undefined,met.filter(k=>book.bosses[k].beat),lv,met.filter(due));G.ev.length=0;book.runs++;save();render()},
level(){chooser('Which kanji guard your runs?','Pick what you are studying. It changes the bosses of your next run.')},
resume(){G.load(store.get('run'));last=null;tip=null;render()},title(){G.load(null);render()},
recall(){recalled=true;render()},
enter(){recalled=false;last=null;sel=[];tip=null;G.enter();G.ev.length=0;save();Sound.play('deal');render()},
how(){modal(`<h2>How to play</h2><ol class="how"><li>Tap parts that belong together. When they make a real kanji it appears on the sheet. Press Fuse to attack.</li><li>A fusion or a guard costs 1 ink, and you get 3 each turn. <b>Kanji made from three parts cost no ink and hit much harder.</b> A label tells you when one is there to find.</li><li>The kanji on the sheet can grow. Add a part to 音 and it becomes 意. Growing costs no ink either, but the sheet is cleared when your turn ends.</li><li>The dark parts are your inkstone. You get them back every turn.</li><li>Colors add effects: red hits harder, blue blocks, green heals, orange burns, purple weakens, teal draws a card.</li><li>Rinse swaps cards you cannot use, once a turn, for free.</li><li>Each chapter ends with a boss kanji. Only building it can finish the fight, and answering its question adds ${G.BONUS} damage. Bosses you answer wrong come back in a later run.</li></ol>`)},
menu(){modal(`<h2>Menu</h2><div class="row"><button data-do="how">How to play</button><button data-do="book">Kanji book</button><button data-do="sound">Sound: ${Sound.on?'on':'off'}</button><button data-do="credits">Sources</button><button data-do="title">Save and leave</button></div>`)},
sound(){Sound.toggle();store.set('sound',Sound.on);Sound.play('fuse');DO.menu();layer.querySelector('[data-do=sound]').focus()},
credits(){modal(`<h2>Sources</h2><p class="note">Stroke drawings and part groups: <a href="https://kanjivg.tagaini.net">KanjiVG</a>, Ulrich Apel, CC BY-SA 3.0. Structure check: <a href="https://github.com/cjkvi/cjkvi-ids">cjkvi-ids</a>, from the CHISE project. Readings, meanings and words: <a href="https://www.edrdg.org">KANJIDIC2 and JMdict</a>, EDRDG, CC BY-SA. Creatures and code were made for this game.</p>`)},
deck(){modal(`<h2>Your deck</h2><h3>Inkstone</h3><div class="grid">${S().stone.map(c=>cardHTML(c,'div','stone')).join('')}</div>${Object.keys(S().lv).length?`<p>Learned: ${Object.entries(S().lv).map(([k,n])=>`<b>${k}</b> +${n*G.LEARN}`).join(', ')}</p>`:''}<h3>Cards</h3><div class="grid">${[...S().deck].sort((a,b)=>P[a.p].f<P[b.p].f?-1:1).map(c=>cardHTML(c,'div')).join('')}</div>${S().stamps.map(x=>`<p><b>${STAMPS[x].n}.</b> ${STAMPS[x].t}</p>`).join('')}`)},
book(){const l=Object.keys(book.forged).filter(k=>K[k]),b=Object.keys(book.bosses).filter(k=>K[k]).sort((x,y)=>due(y)-due(x)),lv=level()||'picks',pool=G.POOLS[lv],back=b.filter(due);
  modal(`<h2>Kanji book</h2><p>${pool.filter(k=>book.bosses[k]?.beat).length} of ${pool.length} ${LEVELS[lv][0]} bosses beaten. ${l.length} of ${Object.keys(K).length} kanji fused.${book.triples?` ${book.triples} fusions with three parts or more.`:''}${book.grown?` ${book.grown} grown.`:''}</p>${back.length?`<p>Coming back in a later run: ${back.map(k=>`<b>${k}</b>`).join(' ')}</p>`:''}${b.length?`<h3>Bosses</h3><div class="kgrid">${b.map(k=>`<div class="${due(k)?'due':''}"><b>${k}</b>${wordOf(k)}<br>${esc(K[k].m[0])}<br>${book.bosses[k].beat?'Beaten':'Met'}, ${book.bosses[k].ok}/${book.bosses[k].n} answers</div>`).join('')}</div>`:''}${l.length?`<h3>Fused</h3><div class="kgrid">${l.map(kline).join('')}</div>`:''}`)},
close(){delete layer.dataset.pick;delete layer.dataset.start;delete layer.dataset.sure;layer.innerHTML=''},
fuse(){const ch=choices(),c=ch[altIx%Math.max(1,ch.length)];if(c&&G.fuse([...sel],c.k,c.grow))play()},
alt(){altIx++;forge()},
rinse(){if(G.rinse([...sel])){sel=[];play()}},guard(){if(sel.length===1&&G.guard(sel[0])){sel=[];play()}},
hint(){Sound.play('pick');sel=[];
  if(tip&&tip.n<tip.ids.length)tip.n=tip.ids.length; // second press is free and marks every part
  else{const h=G.hint(tip&&tip.k);if(!h){hand();forge();$('.say').innerHTML=tip?'<b>That is the only fusion here.</b><small>Tap the marked cards, then Fuse.</small>':'<b>Nothing fits right now.</b><small>Rinse some cards, guard, or end your turn. This did not use a hint.</small>';kick($('.say'),'nudge');live($('.say').textContent);return}tip={...h,n:1}}
  hand();forge();kick($('.say'),'nudge');live($('.say').textContent);save()},
end(){G.endTurn();play()},
closequiz(){layer.innerHTML='';const b=S().fight.boss;last=b;G.closeQuiz();if(S().screen!=='fight')(book.bosses[b]).beat=1;$('#foe').innerHTML=Art.boss(b,S().ch,S().fight.builds);play()},
skip(){G.takeKanji(null);G.ev.length=0;save();render()},rest(){G.camp('rest');G.ev.length=0;save();render()},sharpen(){pickCard('sharpen')},erase(){pickCard('erase')}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;const d=b.dataset;
  if(d.ans!==undefined){const z=S().fight.quiz,ok=G.answer(+d.ans),r=book.bosses[z.k]??={ok:0,n:0};r.n++;r.miss=!ok;if(ok)r.ok++;Sound.play(ok?'right':'wrong');G.ev.length=0;save();quiz();return}
  if(d.level){store.set('level',d.level);Sound.play('pick');const go=layer.dataset.start;layer.innerHTML='';delete layer.dataset.start;if(go)DO.new();else render();return}
  if(d.learn){G.takeKanji(d.learn);Sound.play('pick');G.ev.length=0;save();render();return}
  if(d.stone){G.takeStone(d.stone);Sound.play('pick');G.ev.length=0;save();render();return}
  if(d.stamp){G.takeStamp(d.stamp);Sound.play('pick');save();render();return}
  if(d.do){DO[d.do]();return}
  if(d.id!==undefined){const id=+d.id;if(layer.dataset.pick&&layer.contains(b)){const w=layer.dataset.pick;delete layer.dataset.pick;G.camp(w,id);Sound.play('pick');save();render();return}
    if(!$('#hand')?.contains(b))return;sel=sel.includes(id)?sel.filter(x=>x!==id):[...sel,id].slice(-4);altIx=0;Sound.play('tap');if(!b.classList.contains('blot')||1){hand();forge()}$(`#hand [data-id="${id}"]`)?.focus({preventScroll:true})}});
document.addEventListener('keydown',e=>{if(busy||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'&&layer.innerHTML&&layer.querySelector('[data-do=close]'))return DO.close();
  const n=+e.key;if(layer.innerHTML){if(n)layer.querySelectorAll('[data-ans]')[n-1]?.click();return}
  if(S()?.screen!=='fight')return;if(n)$$('#hand button')[n-1]?.click();else if(e.key==='f')$('[data-do=fuse]').click();else if(e.key==='r')$('[data-do=rinse]').click();else if(e.key==='g')$('[data-do=guard]').click();else if(e.key==='h')$('[data-do=hint]').click();else if(e.key==='e')$('[data-do=end]').click()});
Sound.on=store.get('sound',true);
const hot=window.claude?.hot,start=d=>{if(d&&d.run)G.load(d.run);render()};
hot?.snapshot?.(()=>({run:S()}));
if(hot?.ready)hot.ready(start);else start(hot?.data);
}

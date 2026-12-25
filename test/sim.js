// A bot plays full runs. node test/sim.js [runs] [skill 0..1]
const G=require('../js/engine.js');
const N=+process.argv[2]||500,skill=+(process.argv[3]??.7),pool=process.argv[4]||'picks';
let won=0,turns=0,fights=0,opt=0,optn=0,ft={},died={},hpEnd=0,dead0=0;
for(let r=0;r<N;r++){const S=G.newRun(r*7919+1,[],pool);let guard=0;
  while(!['won','lost'].includes(S.screen)){if(++guard>3000)throw Error('stuck '+S.screen);G.ev.length=0;
    if(S.screen==='map'||S.screen==='meet')G.enter();
    else if(S.screen==='camp'){if(S.hp<S.max*.6)G.camp('rest');else G.camp('sharpen',(S.deck.find(c=>!c.up)||S.deck[0]).id)}
    else if(S.screen==='reward'){if(S.reward.stamps)G.takeStamp(S.reward.stamps[0]);else{const c=S.reward.cards.map(p=>[p,G.unlocks(p).fresh.length]).sort((a,b)=>b[1]-a[1])[0];G.takeCard(c&&c[1]>1||S.deck.length<20?c[0]:null)}}
    else{const F=S.fight,id=F.boss?'BOSS'+S.ch:F.foe.id+S.ch;
      if(F.quiz){G.answer(Math.random()<.6?F.quiz.a:(F.quiz.a+1)%4);G.closeQuiz();if(F.over){fights++;(ft[id]??=[]).push(F.turn)}continue}
      const keep=F.boss?new Set(G.recipe(F.boss).map(x=>x[0])):new Set();
      let o=G.options();optn++;opt+=o.length;if(!o.length)dead0++;
      o=o.filter(()=>Math.random()<skill);
      if(F.boss)o=o.filter(x=>x.k===F.boss||!x.ids.some(i=>keep.has(F.hand.find(c=>c.id===i).p)));
      const best=o.map(x=>[x,G.preview(x.k,x.ids).dmg+(x.k===F.boss?99:0)]).sort((a,b)=>b[1]-a[1])[0];
      if(F.ink&&best)G.fuse(best[0].ids,best[0].k);
      else if(F.ink&&F.rinse){const ids=F.hand.filter(c=>!keep.has(c.p)).slice(0,4).map(c=>c.id);if(!ids.length||!G.rinse(ids)){if(F.hand.length)G.guard(F.hand[0].id);else G.endTurn()}}
      else if(F.ink&&F.hand.length&&G.intent().k==='a')G.guard((F.hand.find(c=>!keep.has(c.p))||F.hand[0]).id);
      else G.endTurn();
      if(F.over){fights++;(ft[id]??=[]).push(F.turn);if(F.over==='lose')died[id]=(died[id]||0)+1}}}
  if(S.screen==='won'){won++;hpEnd+=S.hp}}
console.log('won',(won/N*100).toFixed(0)+'%','avg options',(opt/optn).toFixed(2),'none',(dead0/optn*100).toFixed(0)+'%','hp at win',(hpEnd/won).toFixed(0));
const sum={};for(const k in ft){const t=k.startsWith('BOSS')?k:(G.FOES[k.slice(0,-1)].elite?'elite':'fight')+k.slice(-1),x=sum[t]??=[0,0,0];x[0]+=ft[k].length;x[1]+=ft[k].reduce((a,b)=>a+b);x[2]+=died[k]||0}
for(const k of Object.keys(sum).sort((a,b)=>a.slice(-1)-b.slice(-1)))console.log(' ',k,'turns',(sum[k][1]/sum[k][0]).toFixed(1),'lost',(sum[k][2]/sum[k][0]*100).toFixed(0)+'%');

// A bot plays full runs. node test/sim.js [runs] [skill 0..1]
const G=require('../js/engine.js');
if(process.env.TUNE)Object.assign(G.TUNE,JSON.parse(process.env.TUNE));
const N=+process.argv[2]||500,skill=+(process.argv[3]??.7),pool=process.argv[4]||'picks';
let lastT,lastF,look={},nt=0,tri=0,T3=0,GR=0,len=0,decks=0;let won=0,turns=0,fights=0,opt=0,optn=0,ft={},died={},hpEnd=0,dead0=0;
for(let r=0;r<N;r++){const S=G.newRun(r*7919+1,[],pool);let guard=0;
  while(!['won','lost'].includes(S.screen)){if(++guard>3000)throw Error('stuck '+S.screen);G.ev.length=0;
    if(S.screen==='map'||S.screen==='meet')G.enter();
    else if(S.screen==='camp'){if(S.hp<S.max*.6)G.camp('rest');else G.camp('sharpen',(S.deck.find(c=>!c.up)||S.deck[0]).id)}
    else if(S.screen==='reward'){if(S.reward.stamps)G.takeStamp(S.reward.stamps[0]);else if(S.reward.stone)G.takeStone(S.reward.stone.sort((a,b)=>G.uses(b).length-G.uses(a).length)[0]);else{const c=[...S.reward.kanji].sort((a,b)=>a.add.length-b.add.length||b.ps.length-a.ps.length)[0];G.takeKanji(c?c.k:null)}}
    else{const F=S.fight,id=F.boss?'BOSS'+S.ch:F.foe.id+S.ch;
      if(F.quiz){G.answer(Math.random()<.6?F.quiz.a:(F.quiz.a+1)%4);G.closeQuiz();if(F.over){fights++;(ft[id]??=[]).push(F.turn)}continue}
      const keep=F.boss?new Set(G.recipe(F.boss).map(x=>x[0])):new Set();
      let o=G.options();if(F.turn!==lastT||F!==lastF){lastT=F.turn;lastF=F;look={};nt++;if(!o.length)dead0++;if(o.some(x=>!x.grow&&x.ids.length>2))tri++}optn++;opt+=o.length;
      // each kanji is spotted or missed once a turn; three parts are harder to see, growth a little
      o=o.filter(x=>look[x.k+!!x.grow]??=Math.random()<skill*(x.grow?.9:x.ids.length>2?.7:1)?1:-1).filter(x=>look[x.k+!!x.grow]>0).filter(x=>F.ink||G.preview(x.k,x.ids,x.grow).free);
      if(F.boss)o=o.filter(x=>x.k===F.boss||!x.ids.some(i=>keep.has(F.hand.find(c=>c.id===i)?.p)));
      const best=o.map(x=>[x,G.preview(x.k,x.ids,x.grow).dmg+(x.k===F.boss?99:0)+(G.preview(x.k,x.ids,x.grow).free?15:0)]).sort((a,b)=>b[1]-a[1])[0];
      if(best){if(!G.fuse(best[0].ids,best[0].k,best[0].grow))throw Error('fuse refused '+best[0].k)}
      else if(F.ink&&F.rinse){const ids=F.hand.filter(c=>!keep.has(c.p)).slice(0,4).map(c=>c.id);if(!ids.length||!G.rinse(ids)){if(F.hand.length)G.guard(F.hand[0].id);else G.endTurn()}}
      else if(F.ink&&F.hand.length&&G.intent().k==='a')G.guard((F.hand.find(c=>!keep.has(c.p))||F.hand[0]).id);
      else G.endTurn();
      if(F.over){fights++;(ft[id]??=[]).push(F.turn);if(F.over==='lose')died[id]=(died[id]||0)+1}}}
  T3+=S.stats.triple;GR+=S.stats.grown;len+=S.stats.turns;decks+=S.deck.length;if(S.screen==='won'){won++;hpEnd+=S.hp}}
console.log('won',(won/N*100).toFixed(0)+'%','avg options',(opt/optn).toFixed(2),'turns opening with nothing',(dead0/nt*100).toFixed(1)+'%','with a triple',(tri/nt*100).toFixed(0)+'%','per run: triples',(T3/N).toFixed(1),'grown',(GR/N).toFixed(1),'turns',(len/N).toFixed(0),'deck',(decks/N).toFixed(0),'hp at win',(hpEnd/won).toFixed(0));
const sum={};for(const k in ft){const t=k.startsWith('BOSS')?k:(G.FOES[k.slice(0,-1)].elite?'elite':'fight')+k.slice(-1),x=sum[t]??=[0,0,0];x[0]+=ft[k].length;x[1]+=ft[k].reduce((a,b)=>a+b);x[2]+=died[k]||0}
for(const k of Object.keys(sum).sort((a,b)=>a.slice(-1)-b.slice(-1)))console.log(' ',k,'turns',(sum[k][1]/sum[k][0]).toFixed(1),'lost',(sum[k][2]/sum[k][0]*100).toFixed(0)+'%');

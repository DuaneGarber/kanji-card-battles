/* Small synth: brush noise, wood and skin hits, plucked strings. No audio files. */
const Sound=(()=>{let ac,out,nb;const me={on:true,toggle(){me.on=!me.on},play};
function init(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.5;out.connect(g).connect(ac.destination);
  nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume()}
const env=(v,a,d,t)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out);return g};
function tone(f,{at=0,v=.4,a=.004,d=.3,type='triangle',to}={}){const t=ac.currentTime+at,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);o.connect(env(v,a,d,t));o.start(t);o.stop(t+a+d+.05)}
function noise({at=0,v=.3,a=.01,d=.2,f=1200,to=f,q=.8}={}){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+a+d);s.connect(b).connect(env(v,a,d,t));s.start(t,Math.random()*.4);s.stop(t+a+d+.05)}
const pluck=(f,at=0,v=.35)=>{tone(f,{at,v,d:.7});tone(f*2.003,{at,v:v*.35,d:.3,type:'sine'});noise({at,v:v*.3,a:.001,d:.03,f:3000})};
const drum=(f=110,v=.8,at=0)=>{tone(f,{at,v,d:.32,type:'sine',to:f*.45});noise({at,v:v*.35,a:.002,d:.06,f:500})};
const S=[293.7,329.6,392,440,523.3,587.3,659.3,784]; // a five-note scale, so sounds never clash
const FX={tap:()=>noise({v:.16,a:.002,d:.04,f:2400}),pick:()=>{pluck(S[2]);pluck(S[4],.09)},deal:()=>[0,1,2].forEach(i=>noise({at:i*.05,v:.13,a:.004,d:.06,f:1800,to:3200})),
 shuffle:()=>[0,1,2,3,4].forEach(i=>noise({at:i*.035,v:.1,a:.004,d:.04,f:2600})),rinse:()=>noise({v:.3,a:.08,d:.35,f:700,to:2600}),
 fuse:()=>{noise({v:.35,a:.05,d:.28,f:900,to:3000});pluck(S[1+Math.floor(Math.random()*3)],.08);pluck(S[4+Math.floor(Math.random()*3)],.17)},
 big:()=>{noise({v:.45,a:.1,d:.5,f:500,to:3600});[0,2,4,5,7].forEach((n,i)=>pluck(S[n],.06+i*.08,.38));drum(80,.7,.5)},
 hit:()=>drum(130),burn:()=>noise({v:.3,a:.02,d:.35,f:2200,to:500}),block:()=>{tone(620,{v:.3,d:.09,type:'square',to:420});noise({v:.2,a:.002,d:.06,f:1400})},heal:()=>{pluck(S[4],0,.22);pluck(S[6],.08,.22)},
 ouch:()=>{drum(75,.95);noise({v:.3,a:.002,d:.16,f:350})},charge:()=>tone(90,{v:.4,a:.2,d:.3,type:'sawtooth',to:210}),blot:()=>{tone(300,{v:.35,d:.22,type:'sine',to:90});tone(240,{at:.12,v:.3,d:.2,type:'sine',to:70})},
 right:()=>[4,5,7].forEach((n,i)=>pluck(S[n],i*.09,.4)),wrong:()=>{tone(220,{v:.3,d:.25,to:185});tone(207,{at:.16,v:.3,d:.4,to:155})},
 win:()=>{[0,2,4,7].forEach((n,i)=>pluck(S[n],.1+i*.1,.4));drum(90,.7,.52)},lose:()=>[5,3,1,0].forEach((n,i)=>pluck(S[n]/2,i*.22,.4))};
function play(n){if(!me.on)return;try{init();FX[n]?.()}catch{}}
return me})();

/* All drawings: kanji strokes, the brush otter, ink creatures, scenery. Returns SVG strings. */
const Art=(()=>{
const I='#17110f',W='#fff',boxes={};
const eye=(x,y,r=11,dx=2,dy=1)=>`<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${W}"/><circle cx="${x+dx}" cy="${y+dy}" r="${r*.48}" fill="${I}"/></g>`;
const svg=(b,c='',vb='0 0 200 200')=>`<svg viewBox="${vb}" class="${c}" aria-hidden="true">${b}</svg>`;
const st=(d,w=6,c=I)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function bbox(p){ // measure a part once so every card fills its paper evenly
  if(boxes[p])return boxes[p];
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.style.cssText='position:absolute;visibility:hidden;width:109px;height:109px';
  s.innerHTML=G.P[p].s.map(d=>`<path d="${d}"/>`).join('');document.body.append(s);const b=s.getBBox();s.remove();
  const m=Math.max(b.width,b.height,44)+14;return boxes[p]=[b.x+b.width/2-m/2,b.y+b.height/2-m/2,m,m]}
const part=(p,c='')=>{const b=bbox(p),w=Math.max(4.2,b[2]*.066);return svg(G.P[p].s.map(d=>st(d,w,'currentColor')).join(''),'glyph '+c,b.map(n=>n.toFixed(1)).join(' '))};
/** a kanji, drawn stroke by stroke. draw=true animates the strokes in writing order */
const kanji=(k,{draw=false,c='',w=6,only=null}={})=>svg(G.K[k].s.map((d,i)=>only&&!only.includes(i)?'':`<path d="${d}" pathLength="1" style="--i:${i}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join(''),`glyph ${draw?'draw ':''}${c}`,'2 2 105 105');
const hero=()=>svg(`
 <g class="tail"><path d="M52 150C18 150 6 112 22 78 26 98 40 104 58 112Z" fill="${I}"/><path d="M22 78C22 56 34 46 44 34 46 56 52 70 40 94Z" fill="#1b3bd1"/><path d="M30 84c6 6 10 8 16 9" stroke="${W}" stroke-width="5" fill="none"/></g>
 <path d="M52 178C40 120 62 88 102 88s62 34 52 90Z" fill="${I}"/><path d="M78 178c-6-38 4-58 24-58s32 22 26 58Z" fill="${W}"/>
 <path d="M58 72C54 34 76 16 106 16s54 18 50 56c-4 30-24 38-50 38S62 102 58 72Z" fill="${I}"/><circle cx="66" cy="28" r="12" fill="${I}"/><circle cx="146" cy="28" r="12" fill="${I}"/><circle cx="66" cy="28" r="5" fill="#f2583e"/><circle cx="146" cy="28" r="5" fill="#f2583e"/>
 <path d="M78 84c0-16 12-24 30-24s34 8 34 24-14 24-32 24-32-8-32-24Z" fill="${W}"/>
 ${eye(88,54,10,3,1)}${eye(132,54,10,3,1)}<ellipse cx="112" cy="72" rx="8" ry="6" fill="${I}"/>${st('M112 78v8M100 90c6 6 18 6 24 0',4)}${st('M80 82l-18-3M81 91l-16 5M141 82l18-3M141 91l16 5',2.5,'#8b8583')}
 <path d="M54 112c34 14 70 14 98 0l4 14c-34 14-72 14-106 0Z" fill="#f2583e"/><path d="M140 122l20 34-16 4-14-34Z" fill="#c93d27"/>
 <g class="arm"><path d="M146 126c14 0 22 8 30 20l-12 8c-8-8-14-12-24-10Z" fill="${I}"/>${st('M168 176L184 96',7,'#d8a24a')}<path d="M178 100l12 2c4-14 4-24 0-36-10 10-14 20-12 34Z" fill="${I}"/></g>
 <ellipse cx="82" cy="180" rx="20" ry="9" fill="${I}"/><ellipse cx="126" cy="180" rx="20" ry="9" fill="${I}"/>`,'sprite');
const F={
drip:()=>`<path d="M100 14C112 56 164 84 160 134c-3 34-30 50-60 50s-58-16-60-50C38 84 88 56 100 14Z" fill="${I}"/><path d="M62 128c0-24 12-38 22-48" stroke="#5b4f4b" stroke-width="9" stroke-linecap="round" fill="none"/>${eye(82,122,15,-3,3)}${eye(124,122,15,-3,3)}${st('M88 156c8-8 22-8 30 0',6,W)}<path d="M30 176c-10-2-10-16 0-22 8 8 10 18 0 22ZM172 170c-8-2-8-12 0-18 7 7 8 16 0 18Z" fill="${I}"/>`,
moth:()=>`<g class="flapL"><path d="M96 92L20 28 12 96l28 20-18 48 74-46Z" fill="${W}"/><path d="M96 92L12 96l28 20Z" fill="#d9dcea"/><circle cx="42" cy="78" r="10" fill="#1b3bd1"/></g><g class="flapR"><path d="M104 92l76-64 8 68-28 20 18 48-74-46Z" fill="${W}"/><path d="M104 92l84 4-28 20Z" fill="#d9dcea"/><circle cx="158" cy="78" r="10" fill="#1b3bd1"/></g><path d="M100 54c20 0 22 24 18 52-3 34-8 60-18 70-10-10-15-36-18-70-4-28-2-52 18-52Z" fill="${I}"/>${eye(90,80,10,-2,2)}${eye(111,80,10,-2,2)}${st('M92 56C84 36 74 30 62 30M108 56c8-20 18-26 30-26',5)}`,
crumple:()=>`<path d="M44 60L80 30l40 8 40 16 10 48-14 42-46 20-52-6-30-32 2-40Z" fill="${W}"/><path d="M80 30l14 38-50-8ZM94 68l66-14-26 46ZM30 86l64-18-10 56ZM134 100l22 44-46 20-26-40Z" fill="#d9dcea"/><path d="M134 100l36 2-14 42Z" fill="#b9bfd6"/>${st('M80 30l14 38M94 68l-10 56M94 68l40 32M84 124l26 40',3,'#8f96b5')}${eye(88,98,13,-3,2)}${eye(128,94,13,-3,2)}${st('M92 130l8-6 8 7 8-7 8 6',5)}${st('M66 156l-10 26M132 158l10 26',7)}`,
snail:()=>`<path d="M24 178c0-30 20-34 44-34h108c14 0 14 34-6 34Z" fill="${I}"/><path d="M34 160C18 130 20 104 30 92l16 6c-8 18-2 40 10 56Z" fill="${I}"/>${st('M34 96L24 66M42 94l6-30',6)}${eye(22,62,11,-2,1)}${eye(50,60,11,-2,1)}<path d="M76 146c-8-46 8-82 50-82s58 36 50 82Z" fill="#1b3bd1"/><path d="M96 146c-6-38 0-66 16-80-26 4-44 32-36 80Z" fill="#4a69ee"/><rect x="102" y="38" width="48" height="28" rx="5" fill="${I}"/><rect x="96" y="28" width="60" height="16" rx="6" fill="#d8a24a"/><rect x="104" y="92" width="48" height="32" rx="4" fill="${W}"/>${st('M114 100l28 16M142 100l-28 16',5,'#f2583e')}`,
crab:()=>`<path d="M42 90h116l14 66H28Z" fill="#fff"/><path d="M42 90h58l-6 66H28Z" fill="#1b3bd1"/><path d="M158 90l14 66h-22l-10-66Z" fill="#d9dcea"/>${st('M44 158l-14 24M72 160l-6 24M128 160l6 24M156 158l14 24',8)}${st('M34 112C10 104 8 80 18 66M166 112c24-8 26-32 16-46',8)}<path d="M4 62c0-26 20-34 32-30L24 50l16 6c-6 14-28 18-36 6ZM196 62c0-26-20-34-32-30l12 18-16 6c6 14 28 18 36 6Z" fill="${I}"/>${st('M80 92V70M120 92V70',6)}${eye(80,64,14,-3,2)}${eye(120,64,14,-3,2)}${st('M88 128h26',6)}`,
heron:()=>`${st('M96 140v44M116 140v44M96 184H80M116 184h-16',6)}<path d="M60 124c0-30 30-40 60-34l56 8-34 24c-6 20-20 30-42 30-24 0-40-10-40-28Z" fill="${I}"/><path d="M78 24h26l6 92H72Z" fill="#d8a24a"/>${st('M80 40h12M79 54h8M79 68h12M78 82h8M77 96h12',3)}<circle cx="90" cy="28" r="22" fill="${I}"/><path d="M72 20L8 36l64 6Z" fill="#f2583e"/>${eye(86,24,9,-2,1)}<path d="M104 14c14-8 26-6 34 2-12 0-20 4-30 10Z" fill="${I}"/>`,
jelly:()=>`${st('M62 116c-12 24 10 36-4 64M86 120c-8 24 8 36-2 64M114 120c8 24-8 36 2 64M138 116c12 24-10 36 4 64',7)}<path d="M36 100C36 48 62 26 100 26s64 22 64 74c0 14-128 14-128 0Z" fill="${W}"/><path d="M36 100c0 14 128 14 128 0l-4 20c-20 10-100 10-120 0Z" fill="${I}"/>${st('M66 34c-14 20-16 50-12 74M134 34c14 20 16 50 12 74',4,'#b9bfd6')}<rect x="84" y="14" width="32" height="14" rx="5" fill="${I}"/><path d="M100 46c18 18 20 40 0 50-20-10-18-32 0-50Z" fill="#f2583e"/>${eye(76,84,11,-2,2)}${eye(124,84,11,-2,2)}`,
cloud:()=>`<path d="M48 146c-34 0-40-44-8-50-4-34 38-48 56-22 18-28 66-14 60 20 34 4 32 52-4 52Z" fill="${I}"/>${eye(76,104,16,-4,3)}${eye(122,104,16,-4,3)}${st('M60 82l28 8M138 82l-28 8',6,W)}${st('M86 132c8-6 18-6 26 0',5,W)}<g class="rain">${[[58,166],[86,178],[114,164],[142,178]].map(([x,y])=>`<path d="M${x} ${y-12}c6 8 7 18 0 18s-6-10 0-18Z" fill="${I}"/>`).join('')}</g>`,
owl:()=>`<path d="M40 176C22 96 40 34 60 20l18 18h44l18-18c20 14 38 76 20 156Z" fill="#b81f33"/><path d="M62 176c-10-46 6-70 38-70s48 24 38 70Z" fill="#e8485a"/><circle cx="72" cy="72" r="30" fill="${W}"/><circle cx="128" cy="72" r="30" fill="${W}"/><circle cx="70" cy="74" r="13" fill="${I}"/><circle cx="126" cy="74" r="13" fill="${I}"/><path d="M90 90h20l-10 18Z" fill="${I}"/>${st('M82 128v30M100 124v40M118 128v30M82 142h36',6,'#b81f33')}<path d="M34 120c-16 24-14 44-6 60M166 120c16 24 14 44 6 60" stroke="#b81f33" stroke-width="16" stroke-linecap="round" fill="none"/>`,
serpent:()=>`<path d="M30 176c50 14 130 10 138-16 8-30-90-20-88-50 2-24 60-16 62-40" fill="none" stroke="${W}" stroke-width="36" stroke-linecap="round"/><path d="M34 176c50 12 120 8 132-14M82 106c10-14 48-14 58-30" fill="none" stroke="#b9bfd6" stroke-width="5" stroke-linecap="round"/><path d="M98 66c-22-6-38 0-52 10 10 18 40 26 66 20 34-4 52-18 48-42-4-22-24-34-46-26-14 6-20 20-16 38Z" fill="${I}"/>${eye(112,52,13,-4,2)}${st('M48 76l-22 4M26 80l-12-6M26 80l-10 8',4,'#f2583e')}<rect x="16" y="150" width="16" height="44" rx="6" fill="#d8a24a"/><path d="M140 30l14-20 4 26Z" fill="${I}"/>`,
tanuki:()=>`<ellipse cx="104" cy="136" rx="62" ry="48" fill="${I}"/><ellipse cx="100" cy="142" rx="38" ry="34" fill="${W}"/><path d="M100 118v48M80 130h40M84 154h32" stroke="#1b3bd1" stroke-width="6" stroke-linecap="round"/><path d="M48 66L40 24l32 16c18-6 38-6 56 0l32-16-8 42c6 34-22 48-52 48S42 100 48 66Z" fill="${I}"/><path d="M54 72c14-14 30-10 36 2-4 18-22 24-36 14ZM146 72c-14-14-30-10-36 2 4 18 22 24 36 14Z" fill="#8b8583"/>${eye(74,76,10,-2,1)}${eye(126,76,10,-2,1)}<ellipse cx="100" cy="92" rx="9" ry="6" fill="${W}"/><path d="M160 160c34 0 34-40 14-50 4 18-10 22-22 24Z" fill="#8b8583"/>`,
};
const TOP=[ // four kinds of head for the boss beasts
 c=>`<path d="M62 48C40 40 30 20 34 2c14 16 34 18 48 26ZM158 48c22-8 32-28 28-46-14 16-34 18-48 26Z" fill="${c}"/>`,
 c=>`<path d="M58 60L44 6l44 26ZM162 60l14-54-44 26Z" fill="${I}"/><path d="M60 46l-6-26 20 12ZM160 46l6-26-20 12Z" fill="${c}"/>`,
 c=>[70,90,110,130,150].map((x,i)=>`<path d="M${x-13} 44L${x} ${[14,4,-2,4,14][i]}l13 ${[30,40,46,40,30][i]}Z" fill="${c}"/>`).join(''),
 c=>`${st('M84 36C80 14 62 8 48 12M136 36c4-22 22-28 36-24',7)}<circle cx="46" cy="13" r="10" fill="${c}"/><circle cx="174" cy="13" r="10" fill="${c}"/>`];
function boss(k,ch=0,crack=0){const n=k.charCodeAt(0),c=['#1b3bd1','#d9263f','#f6b21b'][ch%3];
  return svg(`<g class="arms"><path d="M30 130C2 132-4 168 8 196l22-6c-6-16-2-28 10-32ZM190 130c28 2 34 38 22 66l-22-6c6-16 2-28-10-32Z" fill="${I}"/></g>${TOP[n%4](c)}
  <path d="M22 200C14 90 50 28 110 28s96 62 88 172l-20-10-18 12-24-12-26 12-26-12-24 12-18-12Z" fill="${I}"/>
  <path d="M54 66c0-8 6-12 14-12h84c8 0 14 4 14 12v88c0 10-20 24-56 24s-56-14-56-24Z" fill="${W}"/>${st('M54 74C44 78 34 78 28 76M166 74c10 4 20 4 26 2',4,c)}
  <svg x="60" y="58" width="100" height="100" viewBox="2 2 105 105" color="${I}">${G.K[k].s.map(d=>st(d,6)).join('')}</svg>
  ${eye(38,104,9,-2,2)}${eye(182,104,9,-2,2)}
  ${crack>0?st('M66 56l10 18-8 10 12 14',4,c):''}${crack>1?st('M160 150l-14-12 4-12-16-8',4,c):''}`,'sprite','-6 -8 232 214')}
const foe=(id,k,ch,crack)=>id==='boss'?boss(k,ch,crack):svg(F[id](),'sprite');
/* flat printed hills, one light source top right */
const scene=ch=>{const p=[['#ffd8cf','#d63f27','#a82b19','#fff'],['#fff0c2','#e58d0b','#a85a06','#fff'],['#c9d4ff','#1836b0','#0f2272','#ffe9a8']][ch%3];
 return `<svg class="land" viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="590" cy="120" r="92" fill="${p[3]}"/>
 <path d="M0 250C120 170 190 190 290 236S470 150 570 210s150 10 230-40v230H0Z" fill="${p[1]}" opacity=".55"/>
 <path d="M0 300c90-60 190-40 270-10s160-40 270-20 160 30 260-30v170H0Z" fill="${p[1]}"/><path d="M250 282c40-14 60-20 90-14l-40 24Z M560 270c40 0 70 14 100 10l-70 18Z" fill="${p[0]}" opacity=".35"/>
 <path d="M0 352c200-30 560-30 800 0v48H0Z" fill="${p[2]}"/>
 <g fill="${p[2]}"><path d="M60 300h8v-90h-8ZM30 214c0-34 70-34 70 0-14 8-56 8-70 0ZM36 236c4-16 60-16 60 0Z"/><path d="M716 306h8v-70h-8ZM690 240c0-28 60-28 60 0-12 7-48 7-60 0Z"/></g></svg>`};
const stamp={seal:'M8 8h24v24H8ZM14 14v12M20 14v12M26 14v12',brush:'M20 4v18M14 22h12l-6 14Z',pot:'M8 16h22v16H8ZM30 20l6-6M12 16l3-6h8l3 6',weight:'M6 28h28v6H6ZM14 28c0-10 12-10 12 0',lamp:'M20 6c8 8 8 14 0 18-8-4-8-10 0-18ZM8 28h24l-4 6H12Z',stick:'M14 4h12v32H14ZM18 12h4M18 18h4',tea:'M8 14h20v10c0 8-20 8-20 0ZM28 16c8 0 8 8 0 8M14 4v5M21 4v5',scroll:'M8 8h24M8 32h24M12 8v24M28 8v24M17 16h6M17 22h6',fresh:'M10 4h14l8 8v24H10ZM24 4v8h8'};
const stampIcon=s=>svg(st(stamp[s],2.6,'currentColor'),'si','0 0 40 40');
const FI={strike:'M6 18L18 6M12 6h6v6',guard:'M12 4l7 3v5c0 5-3 7-7 9-4-2-7-4-7-9V7Z',flow:'M4 9c4-4 6 4 10 0s4-2 6-1M4 16c4-4 6 4 10 0s4-2 6-1',fire:'M12 3c5 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 2 3-4Z',life:'M12 20C4 14 4 6 9 6c2 0 3 2 3 3 0-1 1-3 3-3 5 0 5 8-3 14Z',voice:'M4 6h16v10h-9l-4 4v-4H4Z',plain:'M12 11v2'};
const fam=f=>svg(st(FI[f],2.4,'currentColor'),'fi','0 0 24 24');
return{part,kanji,hero,foe,boss,scene,stampIcon,fam}})();

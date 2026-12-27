const W=1080,H=1920,FPS=30,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,ss=x=>{x=clamp(x);return x*x*(3-2*x)};
// ---------- mouth shapes: o=jaw open, w=width, r=round, t=upper teeth, g=tongue, f=lip tuck
const V={sil:[0,1,0,0,0,0],mbp:[0,.96,0,0,0,0],fv:[.13,.98,0,1,0,1],th:[.24,1,0,1,1,0],tdn:[.24,1.02,0,.9,.6,0],sz:[.14,1.1,0,1,0,0],sh:[.24,.76,.6,.9,0,0],
kg:[.3,1,0,.6,.2,0],l:[.34,1,0,.8,1,0],r:[.24,.78,.5,.5,.2,0],w:[.16,.55,1,0,0,0],oo:[.24,.58,1,0,0,0],oh:[.52,.7,.85,.2,.2,0],aw:[.7,.84,.45,.4,.3,0],
aa:[.92,1.02,0,.7,.4,0],ae:[.78,1.12,0,.9,.4,0],eh:[.52,1.1,0,.8,.4,0],ee:[.28,1.2,0,1,.2,0],ih:[.36,1.1,0,.9,.3,0],uh:[.46,.98,0,.6,.3,0],er:[.34,.8,.4,.5,.3,0]};
const P={m:'mbp',b:'mbp',p:'mbp',f:'fv',v:'fv','θ':'th','ð':'th',t:'tdn',d:'tdn',n:'tdn','ɾ':'tdn',s:'sz',z:'sz','ʃ':'sh','ʒ':'sh','ʧ':'sh','ʤ':'sh',k:'kg','ɡ':'kg',g:'kg','ŋ':'kg',h:'uh',l:'l','ɹ':'r',r:'r',w:'w',j:'ee',
u:'oo','ʊ':'oo',o:'oh','ɔ':'aw','ɑ':'aa',a:'aa','æ':'ae','ʌ':'uh','ə':'uh','ɐ':'uh','ɛ':'eh',e:'eh','ɜ':'er','ɚ':'er',i:'ee','ɪ':'ih'};
// ---------- ведущие: цвета и причёска; sd = куда смотреть на партнёра (+1 вправо)
const CH={nova:{sd:1,hair:'#4a2545',hl:'#7d3f6c',fr:['#6d3760','#4a2545','#38192f'],sk:['#ffe3cd','#ffd0b3','#f2ab92'],neck:['#c97f6c','#f6bfa2'],ear:'#f3b497',iris:['#1d5f6e','#2fb0a8','#9af2d2'],lip:['#c4505f','#dd6e78'],
  top:['#3fd0c0','#27a7a6','#1b7f8f'],hood:['#66e8d7','#2aa9a4'],pocket:'rgba(12,84,98,.28)',a0:[[48,186,178],[66,212,198]],a1:[[32,150,156],[52,190,182]],cuff:['#72ecdc','#39b9b2'],ol:'#157380',cheek:1,brow:8},
 leo:{sd:-1,male:1,hair:'#2a1a16',hl:'#6b4632',fr:['#5a3a2a','#2f1e18','#1c110e'],sk:['#f3c8a4','#e3ac84','#c98a66'],neck:['#a86c50','#dda27c'],ear:'#d79a74',iris:['#4a2a18','#8a5326','#d79a4e'],lip:['#a8564c','#c77a6c'],
  top:['#ffb454','#f08a35','#b9581f'],hood:['#ffcf85','#ee9440'],pocket:'rgba(110,45,10,.28)',a0:[[236,138,56],[255,170,88]],a1:[[214,116,42],[246,156,74]],cuff:['#ffd593','#f0a050'],ol:'#96481a',cheek:.35,brow:17}};
let C=CH.nova,A={},DUO=false,NAMES=['nova'];
const use=n=>{C=CH[n];({keys,EV,F,BLK}=A[n])},save=n=>{A[n]={keys,EV,F,BLK}};
let keys=[],T;
function prep(tm,who){T=tm;keys=[];let last=0;
 for(const [c,s,e,w] of tm.ph){if((w||'nova')!==who)continue;const v=P[c];if(!v){if(c==='ː'&&keys.length)keys[keys.length-1].e=e;continue}
  if(s-last>.16){keys.push({s:last+.05,e:s-.09,v:V.sil})}
  keys.push({s,e:Math.max(e,s+.03),v:V[v],lip:v==='mbp'||v==='fv'});last=e}
 keys.push({s:last+.08,e:99,v:V.sil});keys.unshift({s:-9,e:.5,v:V.sil});}
function mouthAt(t){t+=.035;let S=[0,0,0,0,0,0],n=0,lip=0,lv=null;
 for(const k of keys){const d=t<k.s?k.s-t:t>k.e?t-k.e:0;if(d>.2)continue;const w=Math.exp(-(d*d)/(2*.036*.036));for(let i=0;i<6;i++)S[i]+=k.v[i]*w;n+=w;
  if(k.lip){const c=(k.s+k.e)/2,q=Math.exp(-((t-c)**2)/(2*.032*.032));if(q>lip){lip=q;lv=k.v}}}
 S=S.map(x=>x/(n||1));if(lv)S=S.map((x,i)=>mix(x,lv[i],Math.min(1,lip*1.1)));return S}
// ---------- мимика: N — спокойное лицо, MOOD — настроения, HANDS — жесты
const N={bl:0,br:0,bt:0,lid:1,low:.12,sm:.45,bs:.45,pu:1,gx:0,gy:0,yaw:0,pit:0,rol:0,wl:0,hp:0};
const MOOD={calm:{},happy:{sm:.9,low:.34,bl:.35,br:.35,bs:.7,rol:.03},excited:{sm:1.05,lid:1.16,bl:.95,br:.95,pu:1.15,bs:.8,pit:-.2},
 smug:{sm:.8,lid:.8,low:.35,bl:.55,br:-.05,rol:-.055,yaw:.15,gx:.1},curious:{sm:.3,bl:.85,br:.15,gx:-.32,gy:-.42,yaw:-.2,rol:-.06},
 doubt:{sm:.1,lid:.82,low:.3,bl:.1,br:.85,rol:.075,yaw:.12},surprised:{sm:.6,lid:1.26,bl:1.15,br:1.15,pu:1.16,pit:-.25,bs:.65},
 worried:{sm:-.4,lid:.92,bl:.4,br:.4,bt:1,pit:.25,rol:-.06,bs:.35,pu:1.08},laugh:{sm:1.1,lid:0,hp:1,bl:.7,br:.7,bs:1,rol:.07,pit:-.1},
 wink:{sm:1.05,low:.45,bl:.7,br:.1,bs:1,rol:.09,wl:1}};
// рука: x (наружу от тела), y, a — угол кисти (0 = пальцы вверх, + = наружу), пальцы i m r p (0 сжат, 1 прямой), th большой, sp растопырены, fl разворот ладони
const HR={x:395,y:800,a:3.0,i:.75,m:.72,r:.7,p:.7,th:.6,sp:.25,fl:1,w:0,b:.25},OPEN={i:1,m:1,r:1,p:1,th:1,sp:1};
const hd=o=>({...HR,...o});
const HANDS={rest:[HR,HR],wave:[HR,hd({x:545,y:60,a:.12,...OPEN,w:1,b:.2})],up:[hd({x:545,y:130,a:.3,...OPEN,b:1.2}),hd({x:545,y:130,a:.3,...OPEN,b:1.2})],
 think:[HR,hd({x:205,y:85,a:-.42,i:1,m:.1,r:.1,p:.1,th:.75,sp:.2,b:.1})],shrug:[hd({x:492,y:330,a:1.15,...OPEN,sp:.7,b:.5}),hd({x:492,y:330,a:1.15,...OPEN,sp:.7,b:.5})],
 point:[HR,hd({x:480,y:150,a:.1,i:1,m:.1,r:.1,p:.1,th:.35,sp:.2,b:1.2})],explain:[hd({x:455,y:390,a:.4,...OPEN,sp:.55,b:1.6}),hd({x:470,y:330,a:.45,...OPEN,sp:.55,b:1.6})],
 cheeks:[hd({x:275,y:-60,a:-.12,...OPEN,sp:.35,b:.1}),hd({x:275,y:-60,a:-.12,...OPEN,sp:.35,b:.1})],heart:[hd({x:255,y:395,a:-1.05,...OPEN,sp:.12,fl:-1,b:.15}),hd({x:235,y:330,a:-1.05,...OPEN,sp:.12,fl:-1,b:.15})],
 thumb:[HR,hd({x:400,y:260,a:-1.45,i:.1,m:.1,r:.1,p:.1,th:1.15,fl:-1,b:.6})]};
const SHOT={mid:[.74,1080],close:[1.0,950]};
let EV=[],F=[],SH=[],BLK=[];
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(4242);
function shots(){for(const l of T.lines){SH.push([l.start-.12,l.shot||'mid']);for(const q of l.cues||[]){const w=l.words.find(w=>w[0].replace(/[^\w']/g,'')===q.on);if(q.shot&&w)SH.push([w[1]-.05,q.shot])}}SH=SH.filter((q,i,a)=>!i||q[1]!==a[i-1][1])}
function plan(who){EV=[];BLK=[];for(const l of T.lines){if((l.who||'nova')!==who){EV.push({t:l.start+.12+rnd()*.15,mood:l.react||'calm',hands:'rest',listen:1});continue}EV.push({t:l.start-.2,mood:l.mood,hands:l.hands});
  for(const q of l.cues||[]){const w=l.words.find(w=>w[0].replace(/[^\w']/g,'')===q.on);if(!w){console.log('cue not found',q.on);continue}EV.push({t:w[1]-.16,mood:q.mood,hands:q.hands||l.hands})}
  BLK.push(l.end+.06)}
 let t=1.1;while(t<T.dur){if(!BLK.some(b=>Math.abs(b-t)<1.1))BLK.push(t);t+=2+rnd()*2}
 for(const e of EV)if(rnd()<.6)BLK.push(e.t+.03);BLK=BLK.sort((a,b)=>a-b).filter((b,i,a)=>!i||b-a[i-1]>.55)}
// пружины: движение с разгоном, лёгким перелётом и затуханием. Считается один раз на весь ролик
function simulate(who){F=[];const n=Math.ceil(T.dur*FPS)+1,S=4,dt=1/FPS/S,st={},vel={},mine=T.lines.filter(l=>(l.who||'nova')===who),sl=x=>mine.some(l=>x/FPS>l.start-.05&&x/FPS<l.end+.05)?T.en[Math.max(0,Math.min(T.en.length-1,x))]||0:0;
 const spr=(k,to,w,z)=>{if(!(k in st)){st[k]=to;vel[k]=0}vel[k]+=(w*w*(to-st[k])-2*z*w*vel[k])*dt;st[k]+=vel[k]*dt};
 let gz=[0,0],gt=0;const fast=[];for(let i=0;i<n;i++)fast.push((sl(i-1)+sl(i)*2+sl(i+1))/4);
 for(let i=0;i<n;i++){for(let s=0;s<S;s++){const t=i/FPS+s*dt;let e=EV[0];for(const q of EV)if(q.t<=t)e=q;let md={...N,...MOOD[e.mood]},ha=HANDS[e.hands]||HANDS.rest;if(t<EV[0].t){md={...N,...MOOD[DUO?'calm':'happy']};ha=HANDS.rest}
   if(DUO){const L=e.listen&&t>=EV[0].t,g=C.sd;md.gx=md.gx*g+(L?.6:.14)*g;md.yaw=md.yaw*g*.7+(L?.85:.26)*g;md.rol=md.rol*g+(L?.03*g:0);if(L){md.gy*=.3;md.pit+=Math.max(0,Math.sin((t-e.t)*4.2))*.35*(Math.sin((t+C.sd)*.9)>.1?1:0)}}
   if(t>gt){gz=[(rnd()-.5)*.16,(rnd()-.5)*.1];gt=t+.35+rnd()*.9}
   let sl2=0;for(let k=-7;k<=7;k++)sl2+=fast[clamp(i+k,0,n-1)]/15;const em=clamp((fast[i]-sl2)*1.7,-.2,1);
   const since=t-e.t,look=since>1.1&&e.mood==='curious'&&!DUO?.15:1;      // подумала и вернулась взглядом к зрителю
   for(const k in N){let to=md[k],w=19,z=.62;if(k==='gx'||k==='gy'){to=to*look+gz[k==='gx'?0:1];w=55;z=.95}
    else if(k==='yaw'||k==='pit'||k==='rol'){w=9.5;z=.6;if(k==='pit')to+=em*.85;if(k==='rol')to+=Math.sin(t*1.25+1)*.016;if(k==='yaw')to=to*mix(1,look,.6)+Math.sin(t*.9)*.09}
    else if(k==='bl'||k==='br')to+=em*.45;else if(k==='lid'||k==='hp'){w=26;z=.85}spr(k,to,w,z)}
   for(const sd of[0,1])for(const k in HR){let to=ha[sd][k],w=11.5-sd*.9,z=.68;if(DUO&&k==='x'&&to>430)to=430+(to-430)*.35;if(k==='y')to-=em*46*ha[sd].b;if(k==='x')to+=em*14*ha[sd].b;
    if(k==='a'){w=13;z=.55;to+=ha[sd].w*Math.sin((t-e.t)*10.5)*.36*Math.exp(-Math.max(0,since-1.6)*2);to-=vel['h'+sd+'y']?clamp(vel['h'+sd+'y']/5200,-.35,.35):0}
    if('imrpthsp'.includes(k)&&k!=='fl'){w=17;z=.7}spr('h'+sd+k,to,w,z)}
   spr('sw',(vel.rol||0)*60+(vel.yaw||0)*14,8,.28)}
  F.push({...st})}}
function poseAt(t){const x=clamp(t*FPS,0,F.length-1),i=Math.floor(x),k=x-i,a=F[i],b=F[Math.min(F.length-1,i+1)],o={};for(const q in a)o[q]=mix(a[q],b[q],k);
 let bl=0;for(const q of BLK){const d=t-q;if(d>-.07&&d<.17)bl=Math.max(bl,d<0?ss(1+d/.07):d<.03?1:ss(1-(d-.03)/.14))}o.blink=bl;o.hp=clamp(o.hp);const e=mouthAt(t)[0];o.bl+=e*.1;o.br+=e*.1;o.low+=e*.06;return o}
// ---------- drawing
let c=document.getElementById('c').getContext('2d');
const lg=(x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
const rg=(x,y,r,...s)=>{const g=c.createRadialGradient(x,y,0,x,y,r);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
const path=(f,fill,st,lw)=>{c.beginPath();f();if(fill){c.fillStyle=fill;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=lw;c.lineCap=c.lineJoin='round';c.stroke()}};
const ell=(x,y,a,b,r=0)=>c.ellipse(x,y,Math.max(a,.01),Math.max(b,.01),r,0,TAU);
// ---------- комната: рисуется один раз, слегка размыта, чтобы Нова была в фокусе
let ROOM;const inC=(ctx,f)=>{const o=c;c=ctx;f();c=o};
function room(){const cv=document.createElement('canvas');cv.width=1400;cv.height=2200;const x=cv.getContext('2d');inC(x,()=>{const W=1400,H=2200;
 c.fillStyle=lg(0,0,0,H,'#2b2a5e','#4d3f86','#7d5796');c.fillRect(0,0,W,H);
 // окно: ночное небо и планета
 c.save();path(()=>c.roundRect(120,250,560,820,40),'#1a1840');c.beginPath();c.roundRect(150,280,500,760,24);c.clip();c.fillStyle=lg(0,280,0,1040,'#0b1033','#27306f','#6b4f9c');c.fillRect(150,280,500,760);
 for(let i=0;i<70;i++){const a=.35+rnd()*.65;path(()=>ell(150+rnd()*500,280+rnd()*760,1.5+rnd()*3,1.5+rnd()*3),`rgba(255,250,230,${a})`)}
 c.fillStyle=rg(470,520,260,'rgba(255,205,130,.55)','rgba(255,205,130,0)');c.fillRect(150,280,500,760);c.save();c.beginPath();ell(470,520,125,125);c.clip();c.fillStyle=lg(360,400,580,640,'#ffe7b0','#f2b264','#a85c3c');c.fillRect(340,390,260,260);
 [[430,450,150,16,'#fff2cf'],[500,500,170,14,'#d98d4b'],[450,560,160,20,'#ffd58d'],[520,610,120,14,'#b86b3f']].forEach(([a,b,w,h,k])=>{c.globalAlpha=.55;path(()=>ell(a,b,w,h,.18),k)});c.globalAlpha=1;c.restore();c.restore();
 path(()=>{c.moveTo(400,280);c.lineTo(400,1040);c.moveTo(150,690);c.lineTo(650,690)},null,'#e9dcff',14);path(()=>c.roundRect(150,280,500,760,24),null,'#e9dcff',22);path(()=>c.roundRect(110,1045,580,40,14),'#f3e9ff');
 // полки
 const shelf=(X,Y,w)=>{path(()=>c.roundRect(X,Y,w,30,10),lg(0,Y,0,Y+30,'#f0b98c','#b9744f'));path(()=>c.roundRect(X+10,Y+30,w-20,22,8),'rgba(20,10,50,.28)')};
 shelf(800,560,500);shelf(800,900,500);const cols=['#ff8fa3','#ffd37a','#5be0cf','#8fb7ff','#c79bff','#ff9f6b'];let X=830;for(let i=0;i<7;i++){const w=30+rnd()*22,h=130+rnd()*70;path(()=>c.roundRect(X,560-h,w,h,6),cols[i%6]);path(()=>c.roundRect(X+6,560-h+20,w-12,10,4),'rgba(255,255,255,.5)');X+=w+5}
 path(()=>c.roundRect(1155,450,110,110,22),lg(0,450,0,560,'#fffaf0','#e4cfe8'));for(let i=0;i<9;i++){const a=-1.57+(i-4)*.33;path(()=>{c.moveTo(1210,452);c.quadraticCurveTo(1210+Math.cos(a)*60,452+Math.sin(a)*90,1210+Math.cos(a)*125,452+Math.sin(a)*120+Math.abs(i-4)*9)},null,i%2?'#4fc08f':'#2f9c7c',20)}
 path(()=>{c.moveTo(900,900);c.lineTo(960,730);c.quadraticCurveTo(980,690,1000,730);c.lineTo(1060,900)},lg(900,0,1060,0,'#fff','#c9cbe8'));path(()=>ell(980,790,24,24),'#5bc4e0','#ff7f8f',9);path(()=>{c.moveTo(915,860);c.lineTo(880,900);c.lineTo(925,900);c.moveTo(1045,860);c.lineTo(1080,900);c.lineTo(1035,900)},'#ff7f8f');
 path(()=>ell(1190,845,55,55),lg(1140,790,1240,900,'#9ff0de','#2a95a4'));path(()=>ell(1190,845,92,20,-.35),null,'#ffd37a',10);
 // гирлянда
 path(()=>{c.moveTo(0,130);c.quadraticCurveTo(350,270,700,140);c.quadraticCurveTo(1050,270,1400,120)},null,'#2a2050',6);
 for(let i=0;i<14;i++){const u=i/13,x0=u*1400,v=(u*2)%1,y=(u<.5?130:135)+Math.sin(v*Math.PI)*62;c.fillStyle=rg(x0,y+16,70,'rgba(255,214,130,.75)','rgba(255,214,130,0)');c.fillRect(x0-70,y-54,140,140);path(()=>ell(x0,y+16,13,17),'#fff1c4')}
 // лампа тёплым светом справа
 c.fillStyle=rg(1330,1250,620,'rgba(255,170,110,.5)','rgba(255,170,110,0)');c.fillRect(500,600,900,1400)});
 const o=document.createElement('canvas');o.width=1400;o.height=2200;const y=o.getContext('2d');y.filter='blur(7px)';y.drawImage(cv,0,0);ROOM=o}
function bg(t,z,p){const s=mix(1,z/.74,.35)*.95,x=540+Math.sin(t*.22)*8-p.yaw*8,y=960+Math.cos(t*.18)*6;c.drawImage(ROOM,x-700*s,y-1040*s,1400*s,2200*s);
 c.fillStyle=rg(540,820,820,'rgba(255,215,235,.26)','rgba(255,215,235,0)');c.fillRect(0,0,W,H);
 for(let i=0;i<9;i++){const u=(t*.022*(1+i%3*.4)+i*.137)%1,X=(i*397%1080)+Math.sin(t*.5+i)*26;c.globalAlpha=Math.sin(u*Math.PI)*.32;path(()=>ell(X,1500-u*1300,5+i%3*3,5+i%3*3),'#ffe9b8');c.globalAlpha=1}}
const SD='#d98f74';
function strandBack(sw){path(()=>{c.moveTo(0,-420);c.bezierCurveTo(-330,-430,-400,-180,-375,60);c.bezierCurveTo(-365,210,-420+sw,330,-330+sw*1.5,430);c.bezierCurveTo(-200+sw,470,200+sw,470,330+sw*1.5,430);c.bezierCurveTo(420+sw,330,365,210,375,60);c.bezierCurveTo(400,-180,330,-430,0,-420)},lg(0,-420,0,440,'#5a2d52','#33182f'))}
function body(t,p){const br=Math.sin(t*1.9)*5,sh=clamp((620-(p.h0y+p.h1y)/2)/420)*16;c.save();c.translate(540+p.yaw*12,1262-br);
 path(()=>{c.moveTo(-88,-190);c.lineTo(-92,40);c.quadraticCurveTo(0,190,92,40);c.lineTo(88,-190)},lg(0,-150,0,90,...C.neck));
 path(()=>{c.moveTo(-105,5);c.bezierCurveTo(-210,45-sh,-330,60-sh,-368,170-sh);c.bezierCurveTo(-385,330,-330,560,-335,1900);c.lineTo(335,1900);c.bezierCurveTo(330,560,385,330,368,170-sh);c.bezierCurveTo(330,60-sh,210,45-sh,105,5);c.bezierCurveTo(70,150,-70,150,-105,5)},lg(-360,0,360,500,...C.top));
 path(()=>{c.moveTo(-215,1000);c.lineTo(-165,720);c.quadraticCurveTo(0,690,165,720);c.lineTo(215,1000)},C.pocket);
 path(()=>{c.moveTo(-118,-14);c.bezierCurveTo(-210,20,-200,130,-70,190);c.quadraticCurveTo(0,215,70,190);c.bezierCurveTo(200,130,210,20,118,-14);c.bezierCurveTo(85,125,-85,125,-118,-14)},lg(0,0,0,210,...C.hood));
 // планета-эмблема и шнурки, шнурки качаются вслед за телом
 if(C.male){path(()=>{c.moveTo(200,250);c.lineTo(168,312);c.lineTo(192,312);c.lineTo(178,358);c.lineTo(222,290);c.lineTo(196,290);c.closePath()},'#fff6e4','#fff6e4',6)}
 else{path(()=>ell(190,300,34,34),lg(165,270,215,330,'#ffe29a','#ff9f6b'));path(()=>ell(190,300,58,12,-.32),null,'#f4fffd',7)}
 for(const s of[-1,1]){const k=p.sw*.25;path(()=>{c.moveTo(s*62,178);c.quadraticCurveTo(s*74+k*.4,250,s*66+k,310)},null,'#f4fffd',11);path(()=>ell(s*66+k,316,9,15),'#f4fffd')}
 c.restore()}
// ---------- руки
const HK={"#f3b092": "#c98d68", "#ffd9c0": "#eab993", "#ffe0cb": "#f0c29d", "#ffcdb0": "#dfa67e", "#ffdcc4": "#edbd97", "#f9bd9f": "#d79c74", "#ffd6bc": "#e8b68f", "#ffcfb4": "#e0aa82", "#c9765f": "#8f5a40"},hk=x=>C.male?HK[x]:x;
function hand(s,h){const th=-s*(h.fl>0?1:-1)*Math.max(.35,Math.abs(h.fl)),L=[84,96,90,70],E=[h.i,h.m,h.r,h.p],OL=hk('#c9765f');
 path(()=>c.roundRect(-34,-50,68,70,26),hk('#f3b092'));
 const fing=(i,back)=>{const e=clamp(E[i],0,1.05),x=th*(37-i*24.5),a=th*(1.5-i)*.115*h.sp,l=L[i]*e;if((e<.42)===back)return;c.save();
  if(e<.42){path(()=>c.roundRect(x-14.5,-116,29,56,14),hk('#ffd9c0'),OL,5)}
  else{c.translate(x,-98);c.rotate(a);path(()=>c.roundRect(-14.5,-l,29,l+16,14.5),lg(0,-l,0,16,hk('#ffe0cb'),hk('#ffcdb0')),OL,5)}c.restore()};
 for(const i of[3,2,1,0])fing(i,true);
 path(()=>c.roundRect(-53,-112,106,112,36),lg(-50,-110,50,0,hk('#ffdcc4'),hk('#f9bd9f')),OL,5);path(()=>c.roundRect(-43,-116,86,30,8),hk('#ffd9c0'));
 for(const i of[3,2,1,0])fing(i,false);
 c.save();c.translate(th*42,-42);c.rotate(th*mix(.15,.95,clamp(h.th)));const l=mix(40,70,clamp(h.th,0,1.2));path(()=>c.roundRect(-16,-l,32,l+22,16),hk('#ffd6bc'),OL,5);c.restore();path(()=>ell(th*22,-40,26,26),hk('#ffcfb4'))}
function arm(s,p,t){const k=(s<0)!==!!(DUO&&C.sd<0)?'h0':'h1',h={};for(const q in HR)h[q]=p[k+q];const br=Math.sin(t*1.9)*5,sh=clamp((620-h.y)/420)*16,S=[s*312,182-sh],L1=335,L2=305;c.save();c.translate(540+p.yaw*12,1262-br);
 let w=[s*h.x,h.y+Math.sin(t*1.7+s)*5],d=Math.hypot(w[0]-S[0],w[1]-S[1]);const m=clamp(d,70,L1+L2-3);if(m!==d){w=[S[0]+(w[0]-S[0])*m/d,S[1]+(w[1]-S[1])*m/d];d=m}
 const A=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),B=Math.atan2(w[1]-S[1],w[0]-S[0]),el=[1,-1].map(q=>[S[0]+Math.cos(B+q*A)*L1,S[1]+Math.sin(B+q*A)*L1]).sort((a,b)=>(s*b[0]*.45+b[1])-(s*a[0]*.45+a[1]))[0];
 const pts=[];for(let i=0;i<=44;i++){const u=i/44,q=1-u,k=1.35,cx=el[0]*k-(S[0]+w[0])/2*(k-1),cy=el[1]*k-(S[1]+w[1])/2*(k-1);const lin=u<.5?[mix(S[0],el[0],u*2),mix(S[1],el[1],u*2)]:[mix(el[0],w[0],u*2-1),mix(el[1],w[1],u*2-1)],bz=[q*q*S[0]+2*q*u*cx+u*u*w[0],q*q*S[1]+2*q*u*cy+u*u*w[1]];pts.push([mix(lin[0],bz[0],.5),mix(lin[1],bz[1],.5),mix(77,58,u)])}
 const n=pts.length,fa=Math.atan2(w[1]-pts[n-6][1],w[0]-pts[n-6][0])+Math.PI/2;
 c.save();c.translate(...w);c.rotate(s*h.a);c.scale(1.27,1.27);c.translate(0,-12);hand(s,h);c.restore();
 for(let i=9;i<n;i++)path(()=>ell(pts[i][0],pts[i][1],pts[i][2]+4,pts[i][2]+4),C.ol);
 for(let i=0;i<n;i++){const g=i/n;path(()=>ell(pts[i][0],pts[i][1],pts[i][2],pts[i][2]),(q=>`rgb(${[0,1,2].map(j=>mix(q[0][j],q[1][j],g)|0)})`)(s<0?C.a0:C.a1))}
 c.save();c.translate(...w);c.rotate(fa);path(()=>c.roundRect(-62,-26,124,54,20),lg(-60,0,60,0,...C.cuff),C.ol,4);c.restore();c.restore()}
function eye(s,p){const wink=s>0?p.wl:0,op=clamp(p.lid*(1-p.blink)*(1-wink),0,1.3),x=s*142,y=18,w=88,h=C.male?84:98,f=1-Math.max(0,s*p.yaw)*.1;
 c.save();c.translate(x,y);c.scale(f*(C.male?.84:1),C.male?.84:1);
 const top=mix(mix(58,-46,p.hp),-h,op),low=mix(h*.86,h*.86-62,clamp(p.low))*mix(.36,1,clamp(op*1.4)),tk=top*1.33;
 const sh=()=>{c.moveTo(-w,14);c.bezierCurveTo(-w*.75,tk,w*.75,tk,w,8);c.bezierCurveTo(w*.7,low*1.25,-w*.7,low*1.25,-w,14)};
 if(op>.06){c.save();c.beginPath();sh();c.fillStyle='#fffdfb';c.fill();c.clip();
  const ix=p.gx*30-s*7,iy=p.gy*22-10,R=66*Math.sqrt(p.pu);
  path(()=>ell(ix,iy,R,R*1.08),lg(0,iy-R,0,iy+R,...C.iris));path(()=>ell(ix,iy,R-3,R*1.08-3),null,C.male?'#321a0e':'#143f4d',7);
  path(()=>ell(ix,iy,30*p.pu,33*p.pu),'#0c1d2a');path(()=>ell(ix-20,iy-26,17,20),'#fff');path(()=>ell(ix+22,iy+25,8,9),'rgba(255,255,255,.85)');
  c.fillStyle=lg(0,top,0,top+62,'rgba(80,40,80,.42)','rgba(80,40,80,0)');c.fillRect(-w,-h*1.3,2*w,h*3);c.restore();
  path(()=>{c.moveTo(-w*.8,30);c.bezierCurveTo(-w*.55,low*1.16,w*.55,low*1.16,w*.8,26)},null,'rgba(170,90,85,.45)',4)}
 // lash line
 path(()=>{c.moveTo(-w-2,15);c.bezierCurveTo(-w*.75,tk,w*.75,tk,w+2,9);c.bezierCurveTo(w*.72,tk-19,-w*.72,tk-19,-w-2,15)},'#2c1428','#2c1428',7);
 const d=mix(.5,-1,clamp(op*2));if(!C.male)path(()=>{c.moveTo(s*w,10);c.quadraticCurveTo(s*(w+16),8+d*4,s*(w+27),8+d*20);c.moveTo(s*w*.86,tk*.32);c.quadraticCurveTo(s*(w+6),tk*.32+d*3,s*(w+17),tk*.32+d*17)},null,'#2c1428',8);
 if(op>.5)path(()=>{c.moveTo(-w*.7,top*.8-13);c.quadraticCurveTo(0,top*1.12-24,w*.7,top*.8-15)},null,'rgba(200,120,100,.5)',5);
 c.restore();
 // brow
 const bh=(s<0?p.bl:p.br),by=-152-bh*36,inn=-12-p.bt*30,out=p.bt*20;c.save();c.translate(x,by);
 path(()=>{c.moveTo(-s*72,6+inn);c.quadraticCurveTo(s*8,-30+(inn+out)*.2-bh*5,s*84,12+out);c.quadraticCurveTo(s*8,-8+(inn+out)*.2-bh*5,-s*72,24+inn);c.closePath()},C.hair,C.hair,C.brow);c.restore()}
function mouth(p,m){let[o,w,r,te,to,fv]=m;const sm=p.sm,hw=92*w*(1+.14*Math.max(sm,0)*(1-r*.7)),cy=-26*sm*(1-r*.6);
 const up=-(10+26*o)*(1+r*.3)+sm*5,dn=12+112*o+r*8*o+Math.max(sm,0)*7;c.save();c.translate(0,216+o*6);
 const[lipU,lipL]=C.lip,cxr=mix(.5,.74,r);
 const inner=()=>{c.moveTo(-hw,cy);c.bezierCurveTo(-hw*cxr,up*1.25,hw*-.0-hw*.25,up*1.3,0,up*.9);c.bezierCurveTo(hw*.25,up*1.3,hw*cxr,up*1.25,hw,cy);c.bezierCurveTo(hw*mix(.8,.95,r),dn*1.18,-hw*mix(.8,.95,r),dn*1.18,-hw,cy)};
 const k=ss((o-.035)/.045);
 if(k<1){c.globalAlpha=1-k;const d=22*sm+4;path(()=>{c.moveTo(-hw,cy);c.bezierCurveTo(-hw*.5,cy+d-6,-hw*.2,cy+d+4,0,cy+d+2);c.bezierCurveTo(hw*.2,cy+d+4,hw*.5,cy+d-6,hw,cy);c.bezierCurveTo(hw*.5,cy+d+34,-hw*.5,cy+d+34,-hw,cy)},lipL);
  path(()=>{c.moveTo(-hw,cy);c.bezierCurveTo(-hw*.6,cy+d-24,-hw*.2,cy+d-26,0,cy+d-15);c.bezierCurveTo(hw*.2,cy+d-26,hw*.6,cy+d-24,hw,cy);c.bezierCurveTo(hw*.5,cy+d+5,-hw*.5,cy+d+5,-hw,cy)},lipU);
  path(()=>{c.moveTo(-hw-3,cy);c.bezierCurveTo(-hw*.5,cy+d,hw*.5,cy+d,hw+3,cy)},null,'#7c2438',6);c.globalAlpha=1}
 if(k>0){c.globalAlpha=k;c.save();c.beginPath();inner();c.lineWidth=20;c.lineJoin='round';c.strokeStyle=lg(0,up,0,dn,lipU,lipL);c.stroke();c.fillStyle='#5a1428';c.fill();c.clip();
  const ty=dn-mix(26,58,to)*clamp(o*1.6+.2)+16;path(()=>ell(0,ty+34,hw*.62,52),lg(0,ty-10,0,ty+50,'#f28a8f','#cf5566'));
  const th=(9+24*Math.min(1,o*1.6))*te;if(te>.05)path(()=>{c.moveTo(-hw,-60);c.lineTo(hw,-60);c.lineTo(hw*.9,up*.8+th*.8);c.quadraticCurveTo(0,up*.9+th*1.5+8,-hw*.9,up*.8+th*.8)},'#fffaf5');
  if(fv>.3)path(()=>{c.moveTo(-hw,dn+20);c.lineTo(hw,dn+20);c.lineTo(hw*.7,dn*.52);c.quadraticCurveTo(0,dn*.4,-hw*.7,dn*.52)},lipL);
  c.restore();c.globalAlpha=k*.4;path(()=>{c.moveTo(-hw*.3,dn*.9+9);c.quadraticCurveTo(0,dn*.9+15,hw*.3,dn*.9+9)},null,'#fff',6);c.globalAlpha=1}
 if(sm>.4){c.globalAlpha=clamp((sm-.4)*1.4)*.55;for(const s of[-1,1])path(()=>{c.moveTo(s*(hw+16),cy-17);c.quadraticCurveTo(s*(hw+27),cy,s*(hw+14),cy+15)},null,SD,7);c.globalAlpha=1}
 c.restore()}
function hairLeo(p,sw){c.save();c.translate(p.yaw*20,p.pit*9);const k=sw*.25;
 path(()=>{c.moveTo(-334,70);c.bezierCurveTo(-372,-120,-352,-300,-232,-386);c.bezierCurveTo(-190,-440+k,-120,-420,-86,-452+k);c.bezierCurveTo(-20,-420,40,-486+k,96,-446+k);c.bezierCurveTo(150,-452,220,-420+k,250,-366);c.bezierCurveTo(352,-300,372,-110,334,70);
  c.bezierCurveTo(322,20,318,-40,300,-86);c.bezierCurveTo(296,-150,270,-180,236,-206);c.bezierCurveTo(190,-168+k,120,-172,70,-232+k);c.bezierCurveTo(30,-180,-50,-168+k,-104,-222);c.bezierCurveTo(-140,-180,-200,-168,-244,-190);c.bezierCurveTo(-286,-150,-300,-110,-304,-80);c.bezierCurveTo(-318,-30,-322,20,-334,70)},lg(-200,-440,200,60,...C.fr));
 c.globalAlpha=.6;path(()=>{c.moveTo(-250,-290);c.bezierCurveTo(-200,-350,-150,-370,-90,-378);c.moveTo(0,-330);c.bezierCurveTo(70,-390,150,-370,206,-318)},null,C.hl,18);c.globalAlpha=1;c.restore()}
function person(n,t,x,y,z){use(n);const p=poseAt(t),m=mouthAt(t),jaw=m[0]*22,sw=-p.sw*1.1+Math.sin(t*1.5)*5,hs=DUO&&C.sd<0?[[-1,'h1'],[1,'h0']]:[[-1,'h0'],[1,'h1']];
 c.setTransform(z,0,0,z,x-540*z,y-835*z);const bob=-Math.sin(t*1.9-.3+(C.male?2:0))*4;
 const head=()=>{c.translate(540,1235);c.rotate(p.rol);c.translate(p.yaw*22,-400+bob+p.pit*20)};
 c.save();head();c.translate(-p.yaw*16,0);if(!C.male)strandBack(sw);c.restore();body(t,p);
 const front=k=>p[k+'y']<230&&p[k+'x']<420;for(const[s,k]of hs)if(!front(k))arm(s,p,t);
 c.save();head();
 for(const s of[-1,1]){path(()=>ell(s*318-p.yaw*20,50,42,62),C.ear);}
 const face=()=>{c.moveTo(0,-330);c.bezierCurveTo(-230,-330,-328,-160,-318,30);const jw=C.male?235:180;c.bezierCurveTo(-308,200,-jw,340+jaw,0,346+jaw);c.bezierCurveTo(jw,340+jaw,308,200,318,30);c.bezierCurveTo(328,-160,230,-330,0,-330)};
 c.save();c.shadowColor='rgba(80,20,50,.45)';c.shadowBlur=38;c.shadowOffsetY=24;path(face,C.sk[1]);c.restore();
 path(face,lg(-300,-200,300,330,...C.sk));
 c.save();c.beginPath();face();c.clip();
 const X=p.yaw*52,Y=p.pit*30;c.translate(X,Y);
 for(const s of[-1,1]){c.fillStyle=rg(s*210,140,105,`rgba(255,105,120,${.5*p.bs*C.cheek})`,'rgba(255,105,120,0)');c.fillRect(s*210-110,30,220,220)}
 if(!C.male)[[-226,118],[-196,134],[-212,152],[226,118],[196,134],[212,152]].forEach(([x,y])=>path(()=>ell(x,y,5,5),'rgba(205,115,90,.5)'));
 path(()=>{c.moveTo(-24+p.yaw*10,126);c.quadraticCurveTo(p.yaw*26,146,24+p.yaw*10,124)},null,'#dd8c76',8);path(()=>ell(p.yaw*22-4,96,15,10),'rgba(255,255,255,.4)');
 if(C.male){c.save();c.filter='blur(16px)';path(()=>{c.moveTo(-330,60);c.bezierCurveTo(-250,120,-210,150,-130,148);c.quadraticCurveTo(0,120,130,148);c.bezierCurveTo(210,150,250,120,330,60);c.lineTo(330,420);c.lineTo(-330,420);c.closePath()},'rgba(70,42,34,.34)');c.restore();path(()=>{c.moveTo(p.yaw*30-14,40);c.quadraticCurveTo(p.yaw*30+10,90,p.yaw*30+26,112);c.quadraticCurveTo(p.yaw*30+8,136,p.yaw*30-22,126)},null,'#b57a58',9)}
 mouth(p,m);eye(-1,p);eye(1,p);c.restore();
 if(C.male)hairLeo(p,sw);else{
 // fringe
 c.save();c.translate(p.yaw*24,p.pit*9);const s2=sw*.35;
 path(()=>{c.moveTo(-346,90);c.bezierCurveTo(-372,-170,-285,-425,10,-428);c.bezierCurveTo(300,-425,372,-170,346,90);c.bezierCurveTo(335+s2,170,322+s2,215,300+s2,240);c.bezierCurveTo(318,90,300,-60,232,-172);c.bezierCurveTo(150,-190,30,-225,-60,-292);c.bezierCurveTo(-90,-210,-190,-165,-250,-140);c.bezierCurveTo(-300,-40,-316,90,-300+s2,240);c.bezierCurveTo(-322+s2,215,-335+s2,170,-346,90)},lg(-200,-420,200,200,'#6d3760',C.hair,'#38192f'));
 c.globalAlpha=.55;path(()=>{c.moveTo(-262,-235);c.bezierCurveTo(-205,-330,-120,-372,-30,-384);c.moveTo(70,-300);c.bezierCurveTo(150,-280,225,-245,268,-180)},null,C.hl,20);c.globalAlpha=1;
 path(()=>{c.moveTo(-60,-292);c.bezierCurveTo(-52,-330,-30,-370,0,-395)},null,'#38192f',6);c.restore();
 // headphones
 path(()=>{c.moveTo(-352,20);c.bezierCurveTo(-400,-300,-230,-450,0,-450);c.bezierCurveTo(230,-450,400,-300,352,20)},null,'#e9eef8',40);
 path(()=>{c.moveTo(-340,-60);c.bezierCurveTo(-370,-310,-215,-436,0,-436);c.bezierCurveTo(215,-436,370,-310,340,-60)},null,'#b9c3dc',10);
 for(const s of[-1,1]){const k=s*(356)-p.yaw*14;path(()=>c.roundRect(k-46,-55,92,190,44),lg(k-46,0,k+46,0,'#f7f9ff','#cdd6ea'));path(()=>c.roundRect(k+s*10-22,-20,44,120,22),lg(0,-20,0,100,'#5be0cf','#24969c'))}
 }
 c.restore();for(const[s,k]of hs)if(front(k))arm(s,p,t);}
// кадр: одна Нова или двое; если план назван как ролик из CLIP — он сверху, ведущие под ним
const SPLIT=1180;let CLIP={},FOOT=null;
function layout(t){let k=0;for(let i=0;i<SH.length;i++){const f=CLIP[SH[i][1]]?1:0,was=i?CLIP[SH[i-1][1]]?1:0:f,u=ss((t-SH[i][0])/.34);if(t>=SH[i][0])k=was===f?f:mix(was,f,u)}return k}
function draw(t){let i=0;SH.forEach((q,j)=>{if(q[0]<=t)i=j});const sh=SH[i];c.setTransform(1,0,0,1,0,0);
 if(!DUO){use('nova');const p=poseAt(t),[z0,fy]=SHOT[sh[1]],z=z0*(1+.012*Math.min(5,Math.max(0,t-sh[0])));bg(t,z,p);person('nova',t,540,960-(fy-835)*z,z);c.setTransform(1,0,0,1,0,0);return caption(t,1500)}
 const k=layout(t),z=mix(.56,.42,k)*(1+(1-k)*.01*Math.min(4,Math.max(0,t-sh[0]))),y=mix(930,1440,k);
 c.fillStyle='#2b2a5e';c.fillRect(0,0,W,H);bg(t,.74,{yaw:0});if(k>.01){c.fillStyle=`rgba(30,22,70,${.35*k})`;c.fillRect(0,0,W,H)}
 const inn=ss((t+.3)/1.4),walk=(1-inn);
 person('nova',t,mix(285,300,k),y,z);person('leo',t,mix(785,780,k)+walk*520,y-34*(1-k)-Math.abs(Math.sin(t*8.5))*26*Math.min(1,walk*3),z*1.05);
 c.setTransform(1,0,0,1,0,0);
 if(k>.001&&FOOT){const Y=-(1-k)*(SPLIT+60);c.save();c.shadowColor='rgba(10,5,35,.7)';c.shadowBlur=40;c.fillStyle='#000';c.fillRect(0,Y,W,SPLIT);c.restore();c.drawImage(FOOT,0,Y,W,SPLIT);c.fillStyle=lg(0,Y+SPLIT-330,0,Y+SPLIT,'rgba(8,8,30,0)','rgba(8,8,30,.6)');c.fillRect(0,Y+SPLIT-330,W,330)}
 caption(t,mix(1440,1115,k))}
window.clipAt=t=>{let r=null;for(let i=0;i<SH.length;i++){if(!CLIP[SH[i][1]])continue;const a=SH[i][0],b=(SH[i+1]||[T.dur])[0],next=SH[i+1]&&CLIP[SH[i+1][1]];if(t>=a&&t<b+(next?0:.36))r=[SH[i][1],Math.floor((t-a)*FPS)]}return r};
window.setFoot=async u=>{if(!u){FOOT=null;return}const im=new Image();im.src=u;await im.decode();FOOT=im};
let CAP=[];
function caps(){for(const l of T.lines){let n=0,mk=l.marked;for(const k in l.cap||{}){const a=k.replace(/\|/g,'');mk=mk.replace(k,l.cap[k]+'\u0001'.repeat(a.trim().split(/\s+/).length-l.cap[k].trim().split(/\s+/).length))}
  for(const x of mk.split('|')){const ex=(x.match(/\u0001/g)||[]).length,tx=x.replace(/\u0001/g,'').trim(),nw=tx.split(/\s+/).length+ex;CAP.push({x:tx,s:l.words[Math.min(n,l.words.length-1)][1]-.05,e:l.words[Math.min(n+nw,l.words.length)-1][2]+.22});n+=nw}}
 for(let i=0;i<CAP.length-1;i++)CAP[i].e=Math.min(CAP[i].e,CAP[i+1].s)}
function caption(t,cy){const k=CAP.find(k=>t>=k.s&&t<k.e);if(!k)return;const u=ss((t-k.s)/.12);c.save();c.translate(540,cy);c.scale(mix(.94,1,u),mix(.94,1,u));c.globalAlpha=u;c.font='800 62px Nunito';c.textAlign='center';c.lineJoin='round';c.shadowColor='rgba(10,20,50,.6)';c.shadowBlur=14;c.strokeStyle='#12304a';c.lineWidth=12;c.strokeText(k.x,0,0);c.shadowBlur=0;c.fillStyle='#fff';c.fillText(k.x,0,0);c.restore()}
window.init=async tm=>{await document.fonts.load('800 58px Nunito');T=tm;CLIP=tm.clips||{};NAMES=[...new Set(tm.lines.map(l=>l.who||'nova'))];DUO=NAMES.length>1;shots();for(const n of NAMES){C=CH[n];prep(tm,n);plan(n);simulate(n);save(n)}caps();room();return Math.ceil(tm.dur*FPS)};window.draw=draw;

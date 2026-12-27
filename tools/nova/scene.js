const W=1080,H=1920,FPS=30,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,ss=x=>{x=clamp(x);return x*x*(3-2*x)};
// ---------- mouth shapes: o=jaw open, w=width, r=round, t=upper teeth, g=tongue, f=lip tuck
const V={sil:[0,1,0,0,0,0],mbp:[0,.96,0,0,0,0],fv:[.13,.98,0,1,0,1],th:[.24,1,0,1,1,0],tdn:[.24,1.02,0,.9,.6,0],sz:[.14,1.1,0,1,0,0],sh:[.24,.76,.6,.9,0,0],
kg:[.3,1,0,.6,.2,0],l:[.34,1,0,.8,1,0],r:[.24,.78,.5,.5,.2,0],w:[.16,.55,1,0,0,0],oo:[.24,.58,1,0,0,0],oh:[.52,.7,.85,.2,.2,0],aw:[.7,.84,.45,.4,.3,0],
aa:[.92,1.02,0,.7,.4,0],ae:[.78,1.12,0,.9,.4,0],eh:[.52,1.1,0,.8,.4,0],ee:[.28,1.2,0,1,.2,0],ih:[.36,1.1,0,.9,.3,0],uh:[.46,.98,0,.6,.3,0],er:[.34,.8,.4,.5,.3,0]};
const P={m:'mbp',b:'mbp',p:'mbp',f:'fv',v:'fv','θ':'th','ð':'th',t:'tdn',d:'tdn',n:'tdn','ɾ':'tdn',s:'sz',z:'sz','ʃ':'sh','ʒ':'sh','ʧ':'sh','ʤ':'sh',k:'kg','ɡ':'kg',g:'kg','ŋ':'kg',h:'uh',l:'l','ɹ':'r',r:'r',w:'w',j:'ee',
u:'oo','ʊ':'oo',o:'oh','ɔ':'aw','ɑ':'aa',a:'aa','æ':'ae','ʌ':'uh','ə':'uh','ɐ':'uh','ɛ':'eh',e:'eh','ɜ':'er','ɚ':'er',i:'ee','ɪ':'ih'};
let keys=[],T;
function prep(tm){T=tm;let last=0;
 for(const [c,s,e] of tm.ph){const v=P[c];if(!v){if(c==='ː'&&keys.length)keys[keys.length-1].e=e;continue}
  if(s-last>.16){keys.push({s:last+.05,e:s-.09,v:V.sil})}
  keys.push({s,e:Math.max(e,s+.03),v:V[v],lip:v==='mbp'||v==='fv'});last=e}
 keys.push({s:last+.08,e:99,v:V.sil});keys.unshift({s:-9,e:.5,v:V.sil});}
function mouthAt(t){t+=.035;let S=[0,0,0,0,0,0],n=0,lip=0,lv=null;
 for(const k of keys){const d=t<k.s?k.s-t:t>k.e?t-k.e:0;if(d>.2)continue;const w=Math.exp(-(d*d)/(2*.036*.036));for(let i=0;i<6;i++)S[i]+=k.v[i]*w;n+=w;
  if(k.lip){const c=(k.s+k.e)/2,q=Math.exp(-((t-c)**2)/(2*.032*.032));if(q>lip){lip=q;lv=k.v}}}
 S=S.map(x=>x/(n||1));if(lv)S=S.map((x,i)=>mix(x,lv[i],Math.min(1,lip*1.1)));return S}
// ---------- acting: [time, pose]. brow L/R height, tilt(+ worried, - angry), lid open, low lid, smile, blush, pupil, gaze x/y, yaw, pitch, roll
const N={bl:0,br:0,bt:0,lid:1,low:.12,sm:.45,bs:.45,pu:1,gx:0,gy:0,yaw:0,pit:0,rol:0,wl:0};
const po=o=>({...N,...o});let A=[];
function acting(){const [a,b,c,d]=T.lines;A=[
[0,po({sm:.35,lid:.95,rol:-.02})],[.35,po({bl:.55,br:.55,sm:.95,low:.4,bs:.7,rol:.05,pit:-.15})],[a.start+.75,po({sm:.85,low:.32,rol:-.045,yaw:.18})],
[a.start+1.9,po({sm:.7,gx:.55,gy:-.35,yaw:.35,bl:.4,br:.2,rol:.03})],[a.end-.55,po({sm:1,low:.42,bl:.35,br:.35,bs:.7,rol:-.03})],
[b.start-.25,po({sm:.15,lid:1.1,bl:.75,br:.1,gx:-.3,gy:.45,yaw:-.2,rol:-.06,pu:.95})],[b.start+.85,po({sm:.25,lid:1.12,bl:.8,br:.8,gx:.2,gy:.4,pu:.95,rol:.03,pit:.1})],
[b.end-.75,po({sm:.75,lid:1.25,bl:1.15,br:1.15,pu:1.18,bs:.75,pit:-.3})],
[c.start-.2,po({sm:-.35,lid:.86,bl:.35,br:.35,bt:1,gx:-.5,gy:.5,yaw:-.35,pit:.3,rol:-.07,bs:.35,pu:1.08})],[c.start+1.2,po({sm:-.5,lid:.92,bl:.45,br:.45,bt:1.1,gx:0,gy:0,pit:.22,rol:.05,bs:.4,pu:1.12})],
[d.start-.22,po({sm:.6,lid:1.08,bl:.6,br:.6,rol:-.02,bs:.7})],[d.start+1.2,po({sm:1,low:.6,lid:.95,bl:.55,br:.55,bs:1,rol:.07,pit:-.1})],
[d.end+.12,po({sm:1.05,low:.45,bs:1,bl:.7,br:.1,rol:.09,wl:1})],[d.end+.6,po({sm:.95,low:.35,bs:.9,bl:.3,br:.3,rol:.03})]]}
const BL=[1.05,3.0,4.22,5.75,7.62,9.05,10.5,11.75];
function poseAt(t){let i=0;while(i<A.length-1&&A[i+1][0]<=t)i++;const p=A[Math.max(0,i-1)][1],c=A[i][1],dt=t-A[i][0],o={};
 for(const k in N){const d=(k[0]==='g'?.1:['yaw','pit','rol'].includes(k)?.42:.24);let x=clamp(dt/d);let e=ss(x);if(k==='bl'||k==='br')e+=Math.sin(x*Math.PI)*.12;o[k]=mix(p[k],c[k],i?e:1)}
 let b=0;for(const q of BL){const d=t-q;if(d>-.07&&d<.15)b=Math.max(b,d<0?ss(1+d/.07):ss(1-d/.15))}o.blink=b;
 o.yaw+=Math.sin(t*1.3)*.05;o.rol+=Math.sin(t*1.7+1)*.008;o.gx+=Math.sin(Math.floor(t*1.6)*12.9)*.05;
 const e=mouthAt(t)[0];o.pit-=e*.07;o.bl+=e*.1;o.br+=e*.1;return o}
// ---------- drawing
const c=document.getElementById('c').getContext('2d');
const lg=(x0,y0,x1,y1,...s)=>{const g=c.createLinearGradient(x0,y0,x1,y1);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
const rg=(x,y,r,...s)=>{const g=c.createRadialGradient(x,y,0,x,y,r);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g};
const path=(f,fill,st,lw)=>{c.beginPath();f();if(fill){c.fillStyle=fill;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=lw;c.lineCap=c.lineJoin='round';c.stroke()}};
const ell=(x,y,a,b,r=0)=>c.ellipse(x,y,Math.max(a,.01),Math.max(b,.01),r,0,TAU);
function bg(t){c.fillStyle=lg(0,0,0,H,'#2a2f6b','#5b4a9c','#c77ba6');c.fillRect(0,0,W,H);
 const B=[[150,380,130,'#ffd9a0'],[930,300,170,'#8fd3ff'],[980,880,110,'#ffb3c9'],[70,960,160,'#a6a0ff'],[760,140,80,'#ffe9b8'],[330,150,100,'#ff9ec4']];
 B.forEach(([x,y,r,k],i)=>{const X=x+Math.sin(t*.35+i)*18,Y=y+Math.cos(t*.3+i*2)*22;c.globalAlpha=.24;path(()=>ell(X,Y,r,r),k);c.globalAlpha=1});
 c.fillStyle=rg(540,860,760,'rgba(255,225,235,.42)','rgba(255,225,235,0)');c.fillRect(0,0,W,H)}
const HAIR='#4a2545',HL='#7d3f6c',SK='#ffd3b8',SD='#eda68c';
function strandBack(sw){path(()=>{c.moveTo(0,-420);c.bezierCurveTo(-330,-430,-400,-180,-375,60);c.bezierCurveTo(-365,210,-420+sw,330,-330+sw*1.5,430);c.bezierCurveTo(-200+sw,470,200+sw,470,330+sw*1.5,430);c.bezierCurveTo(420+sw,330,365,210,375,60);c.bezierCurveTo(400,-180,330,-430,0,-420)},lg(0,-420,0,440,'#5a2d52','#33182f'))}
function body(t,p){const br=Math.sin(t*1.9)*5;c.save();c.translate(540+p.yaw*10,1262-br);
 path(()=>{c.moveTo(-88,-190);c.lineTo(-92,40);c.quadraticCurveTo(0,190,92,40);c.lineTo(88,-190)},lg(0,-150,0,90,'#d98f78','#f6bfa2'));
 path(()=>{c.moveTo(-105,5);c.bezierCurveTo(-260,45,-420,70,-470,230);c.bezierCurveTo(-510,380,-520,560,-520,900);c.lineTo(520,900);c.bezierCurveTo(520,560,510,380,470,230);c.bezierCurveTo(420,70,260,45,105,5);c.bezierCurveTo(70,150,-70,150,-105,5)},lg(0,0,0,640,'#35c4b5','#1b7f8f'));
 path(()=>{c.moveTo(-118,-14);c.bezierCurveTo(-210,20,-200,130,-70,190);c.quadraticCurveTo(0,215,70,190);c.bezierCurveTo(200,130,210,20,118,-14);c.bezierCurveTo(85,125,-85,125,-118,-14)},lg(0,0,0,210,'#5be0cf','#2aa9a4'));
 for(const s of[-1,1]){path(()=>{c.moveTo(s*62,178);c.quadraticCurveTo(s*74,270,s*66,340)},null,'#f4fffd',11);path(()=>ell(s*66,346,9,15),'#f4fffd')
  path(()=>{c.moveTo(s*345,300);c.quadraticCurveTo(s*325,440,s*335,640)},null,'rgba(10,70,85,.35)',9)}
 c.restore()}
function eye(s,p){const wink=s>0?p.wl:0,op=clamp(p.lid*(1-p.blink)*(1-wink),0,1.3),x=s*142,y=18,w=88,h=98,f=1-Math.max(0,s*p.yaw)*.1;
 c.save();c.translate(x,y);c.scale(f,1);
 const top=mix(26,-h,op),low=mix(h*.86,h*.86-62,clamp(p.low))*mix(.36,1,clamp(op*1.4)),tk=top*1.33;
 const sh=()=>{c.moveTo(-w,14);c.bezierCurveTo(-w*.75,tk,w*.75,tk,w,8);c.bezierCurveTo(w*.7,low*1.25,-w*.7,low*1.25,-w,14)};
 if(op>.06){c.save();c.beginPath();sh();c.fillStyle='#fffdfb';c.fill();c.clip();
  const ix=p.gx*30-s*7,iy=p.gy*22-10,R=66*Math.sqrt(p.pu);
  path(()=>ell(ix,iy,R,R*1.08),lg(0,iy-R,0,iy+R,'#1d5f6e','#2fb0a8','#9af2d2'));path(()=>ell(ix,iy,R-3,R*1.08-3),null,'#143f4d',7);
  path(()=>ell(ix,iy,30*p.pu,33*p.pu),'#0c1d2a');path(()=>ell(ix-20,iy-26,17,20),'#fff');path(()=>ell(ix+22,iy+25,8,9),'rgba(255,255,255,.85)');
  c.fillStyle=lg(0,top,0,top+62,'rgba(80,40,80,.42)','rgba(80,40,80,0)');c.fillRect(-w,-h*1.3,2*w,h*3);c.restore();
  path(()=>{c.moveTo(-w*.8,30);c.bezierCurveTo(-w*.55,low*1.16,w*.55,low*1.16,w*.8,26)},null,'rgba(170,90,85,.45)',4)}
 // lash line
 path(()=>{c.moveTo(-w-2,15);c.bezierCurveTo(-w*.75,tk,w*.75,tk,w+2,9);c.bezierCurveTo(w*.72,tk-19,-w*.72,tk-19,-w-2,15)},'#2c1428','#2c1428',7);
 const d=op>.45?-1:.5;path(()=>{c.moveTo(s*w,10);c.quadraticCurveTo(s*(w+16),8+d*4,s*(w+27),8+d*20);c.moveTo(s*w*.86,tk*.32);c.quadraticCurveTo(s*(w+6),tk*.32+d*3,s*(w+17),tk*.32+d*17)},null,'#2c1428',8);
 if(op>.5)path(()=>{c.moveTo(-w*.7,top*.8-13);c.quadraticCurveTo(0,top*1.12-24,w*.7,top*.8-15)},null,'rgba(200,120,100,.5)',5);
 c.restore();
 // brow
 const bh=(s<0?p.bl:p.br),by=-152-bh*36,inn=-12-p.bt*30,out=p.bt*20;c.save();c.translate(x,by);
 path(()=>{c.moveTo(-s*72,6+inn);c.quadraticCurveTo(s*8,-30+(inn+out)*.2-bh*5,s*84,12+out);c.quadraticCurveTo(s*8,-8+(inn+out)*.2-bh*5,-s*72,24+inn);c.closePath()},HAIR,HAIR,8);c.restore()}
function mouth(p,m){let[o,w,r,te,to,fv]=m;const sm=p.sm,hw=92*w*(1+.14*Math.max(sm,0)*(1-r*.7)),cy=-26*sm*(1-r*.6);
 const up=-(10+26*o)*(1+r*.3)+sm*5,dn=12+112*o+r*8*o+Math.max(sm,0)*7;c.save();c.translate(0,216+o*6);
 const lipU='#c4505f',lipL='#dd6e78',cxr=mix(.5,.74,r);
 const inner=()=>{c.moveTo(-hw,cy);c.bezierCurveTo(-hw*cxr,up*1.25,hw*-.0-hw*.25,up*1.3,0,up*.9);c.bezierCurveTo(hw*.25,up*1.3,hw*cxr,up*1.25,hw,cy);c.bezierCurveTo(hw*mix(.8,.95,r),dn*1.18,-hw*mix(.8,.95,r),dn*1.18,-hw,cy)};
 const k=ss(o/.12);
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
function draw(t){const p=poseAt(t),q=poseAt(Math.max(0,t-.13)),m=mouthAt(t),jaw=m[0]*22,sw=(q.rol-p.rol)*420+(q.yaw-p.yaw)*70+Math.sin(t*1.5)*5;
 c.setTransform(1,0,0,1,0,0);bg(t);const bob=-Math.sin(t*1.9-.3)*4;
 const head=()=>{c.translate(540,1235);c.rotate(p.rol);c.translate(p.yaw*22,-400+bob+p.pit*20)};
 c.save();head();c.translate(-p.yaw*16,0);strandBack(sw);c.restore();body(t,p);
 c.save();c.globalAlpha=.25;c.beginPath();c.restore();
 c.save();head();
 for(const s of[-1,1]){path(()=>ell(s*318-p.yaw*20,50,42,62),'#f3b497');}
 const face=()=>{c.moveTo(0,-330);c.bezierCurveTo(-230,-330,-328,-160,-318,30);c.bezierCurveTo(-308,200,-180,330+jaw,0,346+jaw);c.bezierCurveTo(180,330+jaw,308,200,318,30);c.bezierCurveTo(328,-160,230,-330,0,-330)};
 c.save();c.shadowColor='rgba(80,20,50,.45)';c.shadowBlur=38;c.shadowOffsetY=24;path(face,SK);c.restore();
 path(face,lg(-300,-200,300,330,'#ffe3cd','#ffd0b3','#f2ab92'));
 c.save();c.beginPath();face();c.clip();
 const X=p.yaw*52,Y=p.pit*30;c.translate(X,Y);
 for(const s of[-1,1]){c.fillStyle=rg(s*210,140,105,`rgba(255,105,120,${.5*p.bs})`,'rgba(255,105,120,0)');c.fillRect(s*210-110,30,220,220)}
 [[-226,118],[-196,134],[-212,152],[226,118],[196,134],[212,152]].forEach(([x,y])=>path(()=>ell(x,y,5,5),'rgba(205,115,90,.5)'));
 path(()=>{c.moveTo(-24+p.yaw*10,126);c.quadraticCurveTo(p.yaw*26,146,24+p.yaw*10,124)},null,'#dd8c76',8);path(()=>ell(p.yaw*22-4,96,15,10),'rgba(255,255,255,.4)');
 mouth(p,m);eye(-1,p);eye(1,p);c.restore();
 // fringe
 c.save();c.translate(p.yaw*24,p.pit*9);const s2=sw*.35;
 path(()=>{c.moveTo(-346,90);c.bezierCurveTo(-372,-170,-285,-425,10,-428);c.bezierCurveTo(300,-425,372,-170,346,90);c.bezierCurveTo(335+s2,170,322+s2,215,300+s2,240);c.bezierCurveTo(318,90,300,-60,232,-172);c.bezierCurveTo(150,-190,30,-225,-60,-292);c.bezierCurveTo(-90,-210,-190,-165,-250,-140);c.bezierCurveTo(-300,-40,-316,90,-300+s2,240);c.bezierCurveTo(-322+s2,215,-335+s2,170,-346,90)},lg(-200,-420,200,200,'#6d3760',HAIR,'#38192f'));
 c.globalAlpha=.55;path(()=>{c.moveTo(-262,-235);c.bezierCurveTo(-205,-330,-120,-372,-30,-384);c.moveTo(70,-300);c.bezierCurveTo(150,-280,225,-245,268,-180)},null,HL,20);c.globalAlpha=1;
 path(()=>{c.moveTo(-60,-292);c.bezierCurveTo(-52,-330,-30,-370,0,-395)},null,'#38192f',6);c.restore();
 // headphones
 path(()=>{c.moveTo(-352,20);c.bezierCurveTo(-400,-300,-230,-450,0,-450);c.bezierCurveTo(230,-450,400,-300,352,20)},null,'#e9eef8',40);
 path(()=>{c.moveTo(-340,-60);c.bezierCurveTo(-370,-310,-215,-436,0,-436);c.bezierCurveTo(215,-436,370,-310,340,-60)},null,'#b9c3dc',10);
 for(const s of[-1,1]){const k=s*(356)-p.yaw*14;path(()=>c.roundRect(k-46,-55,92,190,44),lg(k-46,0,k+46,0,'#f7f9ff','#cdd6ea'));path(()=>c.roundRect(k+s*10-22,-20,44,120,22),lg(0,-20,0,100,'#5be0cf','#24969c'))}
 c.restore();caption(t)}
let CAP=[];
function caps(){const S=[["Hi! I'm Nova,","and I was drawn","entirely with code."],["Wait, my lips actually","match my voice?","Wow!"],["I was so nervous","about my first video."],["But you stayed","till the end!","Thank you!"]];
 T.lines.forEach((l,i)=>{const sp=T.ph.filter(p=>p[1]>=l.start-.01&&p[1]<l.end&&p[0]===' ').map(p=>p[2]);let n=0;S[i].forEach((x,j)=>{const s=j?sp[n-1]:l.start;CAP.push({x,s:s-.04});if(j)CAP[CAP.length-2].e=s-.04;n+=x.split(' ').length});CAP[CAP.length-1].e=l.end+.25})}
function caption(t){const k=CAP.find(k=>t>=k.s&&t<k.e);if(!k)return;c.save();c.globalAlpha=ss((t-k.s)/.1);c.font='800 58px Nunito';c.textAlign='center';c.lineJoin='round';c.shadowColor='rgba(10,20,50,.6)';c.shadowBlur=14;c.strokeStyle='#12304a';c.lineWidth=11;c.strokeText(k.x,540,1700);c.shadowBlur=0;c.fillStyle='#fff';c.fillText(k.x,540,1700);c.restore()}
window.init=async tm=>{await document.fonts.load('800 58px Nunito');prep(tm);acting();caps();return Math.ceil(tm.dur*FPS)};window.draw=draw;

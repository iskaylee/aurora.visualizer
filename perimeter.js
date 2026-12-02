// Aura 0.11 - one closed roundRect path for every effect. No fragmented segments.
(()=>{
'use strict';
const canvas=document.getElementById('perimeterCanvas');
if(!canvas)return;
const ctx=canvas.getContext('2d',{alpha:true});
let W=0,H=0,D=1,last=0,palette=[];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fract=x=>x-Math.floor(x);
function color(key){const v=getComputedStyle(document.documentElement).getPropertyValue(key).trim();const m=/^#([a-f\d]{6})$/i.exec(v);return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[160,160,165];}
function rgba(a,alpha){return `rgba(${a.map(x=>Math.round(x)).join(',')},${clamp(alpha,0,1)})`}
function mix(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
function at(u){const n=palette.length,p=fract(u)*n,i=Math.floor(p),t=p-i;return mix(palette[i],palette[(i+1)%n],t*t*(3-2*t));}
function resize(){const r=canvas.getBoundingClientRect(); W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0)}
window.addEventListener('resize',resize,{passive:true});resize();
function frame(now){requestAnimationFrame(frame);if(now-last<25)return;last=now;if(W<65||H<65)return;
ctx.clearRect(0,0,W,H);
const st=window.auraBorderSettings?.()||{}, mode=st.borderStyle||'flow';if(mode==='off')return;
const next=[1,2,3,4,5].map(i=>color('--c'+i));if(!palette.length)palette=next;else palette=palette.map((p,i)=>mix(p,next[i],.085));
const glow=clamp(Number(st.glow??72)/100,0,1),softness=clamp(Number(st.edgeSoftness??82)/100,0,1),outline=clamp(Number(st.outlineVisibility??18)/100,0,1),width=clamp(Number(st.borderWidth??3),1,10),direction=st.borderDirection==='reverse'?-1:1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const speed=(reduced?.12:1)*clamp(Number(st.borderSpeed??100)/100,.2,2.5)*direction;
const audio=window.auraReactive?.()||{energy:.2,bass:.2,mids:.2,treble:.2};
const energy=clamp(audio.energy||0,0,1.5),bass=clamp(audio.bass||0,0,1.5),treble=clamp(audio.treble||0,0,1.5);
const margin=16,rad=24,ww=W-2*margin,hh=H-2*margin;const circumference=2*(ww+hh-4*rad)+2*Math.PI*rad;
const path=new Path2D();path.roundRect(margin,margin,ww,hh,rad);
const t=now/1000,phase=t*speed;
function stroke(c,w,opacity,blur,dash,offset){ctx.save();ctx.lineWidth=w*(1+softness*1.8);ctx.lineCap='butt';ctx.lineJoin='round';ctx.globalAlpha=opacity*(blur<12?(1-softness*.75):1);ctx.strokeStyle=c;ctx.shadowColor=c;ctx.shadowBlur=blur*(1+softness*1.8);if(dash){ctx.setLineDash(dash);ctx.lineDashOffset=offset}else ctx.setLineDash([]);ctx.stroke(path);ctx.restore()}
function light(head,length,u,opacity=1,scale=1){
 // Canvas dashes remain ON the exact same rounded-rectangle path, including at its wrap point.
 const len=Math.max(25,circumference*length),gap=Math.max(1,circumference-len),offset=-fract(head)*circumference;
 const col=rgba(at(u),1),dash=[len,gap];
 stroke(col,width*5.3*scale,.11*glow*opacity,24+22*glow,dash,offset);
 stroke(col,width*2.8*scale,.25*glow*opacity,12+15*glow,dash,offset);
 stroke(col,width*1.05*scale,.62*opacity,4+5*glow,dash,offset);
}
const base=rgba(at(.12),1);
const isSoft=['softHalo','ambientEdge','velvet','softPulse','breathingMist','reactiveHalo'].includes(mode);
if(isSoft){
  const breathe=.5+.5*Math.sin(phase*1.65);
  const reactive=clamp(bass*1.45,0,1);
  const wave=mode==='breathingMist'?(.38+.55*breathe):mode==='reactiveHalo'?(.3+.7*reactive):.76;
  // Wide translucent passes, followed by an optional extremely faint outline.
  // All drawing uses the same closed Path2D; no beads or cross-screen connector lines.
  const c=rgba(at(.12+t*.012),1);
  const baseSpread=(mode==='ambientEdge'?28:mode==='velvet'?47:mode==='reactiveHalo'?32:37)*(0.55+softness*.9);
  stroke(c,baseSpread,.032*glow*wave,38+55*softness);
  stroke(c,baseSpread*.55,.075*glow*wave,28+40*softness);
  stroke(c,baseSpread*.23,.13*glow*wave,15+24*softness);
  if(outline>0)stroke(c,Math.max(1,width*.8),outline*.34*glow,4+softness*10);
  if(mode==='softPulse' || mode==='reactiveHalo'){
    const head=fract(phase*(mode==='softPulse'?.09:.065));
    const len=circumference*.19;
    const dash=[len,circumference-len], offset=-head*circumference;
    stroke(rgba(at(.42+t*.01),1),baseSpread*1.2,(mode==='reactiveHalo'?.075+reactive*.1:.11)*glow,45+softness*45,dash,offset);
    stroke(rgba(at(.42+t*.01),1),baseSpread*.5,.11*glow,25+softness*25,dash,offset);
  }
  return;
}
stroke(base,width,(.20+.14*glow)*(.15+.85*outline),9+12*glow);
if(mode==='solid')stroke(base,width*1.25,.75,16+glow*12);
else if(mode==='breathe'||mode==='breathBeat') {let level=mode==='breathBeat'?bass:(.5+.5*Math.sin(phase*2.2));stroke(rgba(at(.25),1),width*(1.1+level),.24+level*.55,14+level*22)}
else if(mode==='heartbeat'||mode==='bassBorder'||mode==='frequency'){let level=mode==='bassBorder'?bass:mode==='frequency'?energy:(.5+.5*Math.sin(phase*5)**8);stroke(rgba(at(.18),1),width*(1+level*2.3),.23+.51*level,12+level*26);light(fract(phase*.085),.13,.22,.75+level*.3)}
else if(mode==='ripple'||mode==='rippleBeat') for(let i=0;i<3;i++)light(fract(phase*.08+i/3),.16,fract(i/3+t*.02),mode==='rippleBeat'?clamp(.5+energy*.6,.25,1):.8,1.05);
else if(mode==='corners') for(let i=0;i<4;i++)light(.125+i*.25,.075,i/4,.8,1.05);
else if(mode==='dual'){light(fract(phase*.11),.15,.2,1);light(fract(-phase*.11+.5),.15,.65,1)}
else if(mode==='comet'||mode==='orbit')for(let i=0;i<3;i++)light(fract(phase*.09+i/3),.09,i/3,.9,1.1);
else if(mode==='scan'||mode==='pulse')light(fract(phase*.12),mode==='pulse'?.16:.25,fract(phase*.025),1,mode==='pulse'?1.7:1.25);
else if(mode==='spark')for(let i=0;i<3;i++)light(fract(phase*(.08+i*.025)+i/3),.045,i/3,.45+treble*.55,.9);
else if(mode==='rainbow'){for(let i=0;i<5;i++)light(fract(phase*.065+i/5),.20,i/5,.78,1.1)}
else for(let i=0;i<4;i++)light(fract(phase*.065+i/4),mode==='prism'?.24:.18,i/4,.8,1.05);
}
requestAnimationFrame(frame);
})();

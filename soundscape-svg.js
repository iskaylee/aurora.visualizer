// Aura Update 29: independent transparent SVG soundscape renderer.
// SVG has no full-size fills: even at maximum glow, the rectangle cannot return.
(() => {
'use strict';
const svg=document.getElementById('soundscapeSVG');
if(!svg)return;
const NS='http://www.w3.org/2000/svg';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const el=(tag,props={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);return n};
const cache=[];let priorMode='',priorCount=0,last=0,smoothed=[.12,.10,.08];
let onsetBaseline=.06,impactEnvelope=0,lastHit=-1000,prevTimestamp=0;
let bassHitEnvelope=0,bassBaseline=.07,bassPrev=.0,bassLastHit=-1000,bassLivePreviously=false;
function hash(n){const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
function pickColor(pal,i,spread){return pal[Math.floor((i*spread)%pal.length)]||pal[0]||'#879bb4'}
function build(mode,count){svg.replaceChildren();cache.length=0;
 if(mode==='off'||mode==='clock')return;
 for(let i=0;i<count;i++){
  let item;
  if(['ripples','orbitField','shockwave'].includes(mode))item=el('ellipse',{fill:'none'});
  else if(['particles','starfield','beatBurst'].includes(mode))item=el('circle');
  else if(['bloom','nebula','veil'].includes(mode))item=el('ellipse');
  else item=el('path',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
  svg.append(item);cache.push(item);
 }
}
function render(now){
 if(now-last<28)return;last=now;
 const st=typeof settings!=='undefined'?settings:{};
 const audio=typeof window.auraReactive==='function'?window.auraReactive():{bass:.13,mids:.1,treble:.09,live:false};
 const rawMode=st.soundscapeMode||'trails';
 const mode=rawMode==='sculpture'?'trails':rawMode;
 const opts=typeof window.auraModeProfile==='function'?window.auraModeProfile(mode):{};
 const opt=(name,defaultValue=100)=>clamp(Number(opts[name]??defaultValue)/100,0,3);
 const modeHeight=opt('height'),modeSpeed=opt('speed'),modeSpacing=opt('spacing'),modeGlow=opt('glow'),modeImpact=opt('intensity'),modeSmooth=opt('smooth',85),modeAccent=opt('accent');
 const density=clamp(Number(st.soundscapeDensity??100)/100,.2,2.5);
 const speed=clamp(Number(st.soundscapeActivity??100)/100,.2,2.5)*clamp(Number(st.sculptureMotion??100)/100,.1,2.5)*clamp(modeSpeed,.2,2.2);
 const intensity=clamp(Number(st.soundscapeGlow??85)/100,0,2)*modeGlow;
 const size=clamp(Number(st.soundscapeParticleSize??100)/100,.25,2.5);
 const amp=clamp(Number(st.sculptureAmplitude??100)/100,.2,2.5)*modeHeight;
 const thickness=clamp(Number(st.sculptureThickness??100)/100,.3,2.5);
 const spread=clamp(Number(st.soundscapeColorSpread??100)/100,0,2);
 const globalGain=clamp(Number(st.soundscapeSensitivity??100)/100,.2,4);
 const gains=[st.soundscapeBassGain,st.soundscapeMidsGain,st.soundscapeTrebleGain].map(x=>clamp(Number(x??100)/100,0,4));
 const base=[audio.bass??0,audio.mids??0,audio.treble??0];
 for(let i=0;i<3;i++){
   const target=clamp(1-Math.exp(-Math.max(0,base[i])*globalGain*gains[i]*1.5),0,.97);
   smoothed[i]+=(target-smoothed[i])*(target>smoothed[i]?.24:.10);
 }
 const energy=(smoothed[0]*.55+smoothed[1]*.30+smoothed[2]*.15);
 const dt=clamp(prevTimestamp? (now-prevTimestamp)/1000 : .033,.01,.15);prevTimestamp=now;
 // Adaptive bass onset (approximate hit detection). No false claim of exact beat tracking.
 const live=!!audio.live;
 // Direct low-frequency capture is used for the bass-driven mode, never the
 // boosted main visualiser feed. If capture stops, no simulated bass hits fire.
 const directBass=audio.raw&&audio.live?clamp(Number(audio.raw.bass)||0,0,1):0;
 const directActive=!!audio.live&&!!audio.raw&&Number.isFinite(directBass)&&now-(audio.capturedAt||0)<350;
 const pRest=clamp(opt('rest',90),.35,1.6);
 const pHit=clamp(opt('hit',175),0,3.5);
 const pAttack=clamp(opt('attack',90),.10,1.0);
 const pRecovery=clamp(opt('recovery',65),.10,1.0);
 if(!directActive){bassHitEnvelope=0;bassLivePreviously=false;bassPrev=0;}
 else{
  if(!bassLivePreviously){bassBaseline=directBass;bassPrev=directBass;bassLivePreviously=true;}
  const targetBaseline=bassBaseline+(directBass-bassBaseline)*Math.min(1,dt*(directBass>bassBaseline?1.0:2.5));
  const rise=Math.max(0,directBass-bassPrev);
  const surprise=Math.max(0,directBass-targetBaseline);
  // Two conditions prevent triggering continuously on sustained loud passages.
  const hitThreshold=.022+(1-clamp(Number(st.impactThreshold??65)/100,0,1))*.14;
  const hitLevel=Math.max(rise*1.7,surprise*.83);
  if(hitLevel>hitThreshold && now-bassLastHit>140){
    const newHit=clamp((hitLevel-hitThreshold)*3.4+.25,.0,1.25);
    bassHitEnvelope+=Math.max(0,newHit-bassHitEnvelope)*(.3+.7*pAttack);
    bassLastHit=now;
  }
  // Attack happens quickly; recovery speed independently controls falloff.
  const fallMs=125+(1-pRecovery)*1150;
  bassHitEnvelope*=Math.exp(-dt*1000/fallMs);
  bassBaseline=targetBaseline;bassPrev=directBass;
 }
 const rawBass=clamp(Math.max(0,base[0])*globalGain*gains[0],0,2);
 const threshold=clamp(Number(st.impactThreshold??65)/100,0,1);
 const transient=Math.max(0,rawBass-onsetBaseline);
 const limit=.025+(1-threshold)*.24;
 if(live && transient>limit && now-lastHit>170){impactEnvelope=clamp(impactEnvelope+(transient-limit)*2.5+.32,0,1.6);lastHit=now;}
 onsetBaseline+=(rawBass-onsetBaseline)*Math.min(1,dt*(rawBass>onsetBaseline?2.2:3.5));
 const decayMs=120+clamp(Number(st.impactRelease??65)/100,.1,1)*950;
 impactEnvelope*=Math.exp(-dt*1000/decayMs);
 const impactPower=clamp(Number(st.impactStrength??180)/100,0,5);
 const bassExpansion=clamp(Number(st.impactBass??170)/100,0,4);
 const trebleSpark=clamp(Number(st.impactTreble??125)/100,0,4);
 const strike=live?impactEnvelope*impactPower:0;
 const beatScale=live?(smoothed[0]*bassExpansion*.5+strike*.75)*modeImpact:0;
 const trebleFlare=live?smoothed[2]*trebleSpark*modeAccent:0;
 const count=['trails','impactTrails','prismThreads'].includes(mode)?Math.round(clamp(Number(st.sculptureLayers??6)*density,2,22)):
 mode==='shockwave'?Math.round(8*density):mode==='beatBurst'?Math.round(80*density):
 mode==='curtain'?Math.round(34*density):mode==='ripples'?Math.round(6*density):
 mode==='orbitField'?Math.round(30*density):mode==='particles'?Math.round(66*density):
 mode==='starfield'?Math.round(90*density):mode==='bloom'||mode==='nebula'||mode==='veil'?Math.round(8*density):0;
 if(mode!==priorMode||count!==priorCount){build(mode,count);priorMode=mode;priorCount=count}
 const pal=(typeof paletteForDisplay==='function'?paletteForDisplay():['#74a0d8','#a38bc9','#71c4d8']);
 const t=now*.001*speed;
 const state=document.getElementById('soundscapeState');if(state)state.textContent=live?'LIVE AUDIO':'AMBIENT';
 const hint=document.getElementById('soundscapeHint');if(hint)hint.textContent=live?'LIVE FREQUENCIES':'ATMOSPHERIC MOTION';
 const title=document.getElementById('soundscapeModeLabel');if(title)title.textContent=({trails:'LUMINOUS TRAILS',impactTrails:'IMPACT TRAILS',shockwave:'BASS SHOCKWAVES',beatBurst:'BEAT BURST',bloom:'REACTIVE BLOOM',particles:'PARTICLE CLOUD',ripples:'GLASS RIPPLES',orbitField:'ORBIT FIELD',starfield:'REACTIVE STARFIELD',prismThreads:'PRISM THREADS',veil:'AURORA VEIL',curtain:'LIGHT COLUMNS',nebula:'NEBULA DRIFT',clock:'QUIET CLOCK',off:'HIDDEN'})[mode]||'SOUND ENVIRONMENT';
 ['meterBass','meterMids','meterTreble'].forEach((id,i)=>{let meter=document.getElementById(id);if(meter)meter.style.width=(2+92*smoothed[i]).toFixed(1)+'%'});
 for(let i=0;i<cache.length;i++){
  const item=cache[i],k=i/Math.max(1,cache.length-1),c=pickColor(pal,i,spread);
  const opacity=clamp((.40+energy*.6)*intensity,0,.94);
  item.setAttribute('stroke',c);item.setAttribute('fill','none');
  if(mode==='particles'||mode==='starfield'||mode==='beatBurst'){
    const x=mode==='beatBurst'?400+(hash(i+11)-.5)*(180+strike*340+beatScale*100)*modeSpacing:((hash(i+11)+t*(.013+.027*hash(i+35)))%1)*800;
    const y=mode==='beatBurst'?225+(hash(i+2)-.5)*(110+strike*250+beatScale*95)*modeHeight:(hash(i+2)*.86+.07)*450 + Math.sin(t*.7+i)*energy*18*modeHeight;
    const r=(mode==='starfield'?.75:1.6)*size*(.6+hash(i+5)*1.6)*(1+energy*.55*modeAccent+(mode==='beatBurst'?strike*.9+trebleFlare*.5:0));
    item.setAttribute('cx',x.toFixed(2));item.setAttribute('cy',y.toFixed(2));item.setAttribute('r',r.toFixed(2));
    item.setAttribute('fill',c);item.setAttribute('opacity',clamp(opacity*(.55+.5*hash(i+7))*(mode==='beatBurst'?.45+strike*.5+trebleFlare*.25:1),0,.95));
  }else if(mode==='ripples'||mode==='shockwave'){
    const cycle=(t*(mode==='shockwave'?.07:.10)+k)%1;
    const rx=10+cycle*(mode==='shockwave'?180+beatScale*70:160)*Math.min(1.8,amp),ry=rx*(.40+.06*Math.sin(i));
    item.setAttribute('cx',400+100*Math.sin(i*1.19));item.setAttribute('cy',225+55*Math.sin(i*2.13));
    item.setAttribute('rx',rx);item.setAttribute('ry',ry);
    item.setAttribute('stroke-width',(1.1*thickness).toFixed(2));
    item.setAttribute('opacity',clamp(opacity*(1-cycle)*(mode==='shockwave'?.14+strike*.68+beatScale*.25:.72),0,.93));
  }else if(mode==='orbitField'){
    const lane=i%5,theta=t*(.5+.05*lane)+i*2.399;
    let x=400+Math.cos(theta)*(60+lane*32*modeSpacing)*modeHeight*(1+energy*.1);
    let y=225+Math.sin(theta)*(35+lane*19*modeSpacing)*modeHeight*(1+energy*.18);
    item.setAttribute('cx',x);item.setAttribute('cy',y);
    item.setAttribute('rx',Math.max(1,2.8*size));item.setAttribute('ry',Math.max(1,2.8*size));
    item.setAttribute('fill',c);item.setAttribute('opacity',opacity);
  }else if(mode==='bloom'||mode==='nebula'||mode==='veil'){
    const phase=t*(mode==='nebula'?.18:.4)+i*1.7;
    const x=400+Math.cos(phase)*150,y=225+Math.sin(phase*.8)*80;
    const r=(20+energy*50*modeImpact+10*(i%3))*size*modeHeight;
    item.setAttribute('cx',x);item.setAttribute('cy',y);item.setAttribute('rx',r);item.setAttribute('ry',r*.67);
    item.setAttribute('fill',c);item.setAttribute('opacity',clamp(opacity*.10,0,.16));
  }else{
    let d='',wave=mode==='curtain'?.7:1;
    if(mode==='curtain'){
      const x=25+(i+.5)/cache.length*750,level=(smoothed[Math.min(2,Math.floor(k*3))]+.08*Math.sin(i*.4+t*1.2)**2);
      const h=18+(level*210*amp);d=`M ${x.toFixed(2)} ${(225-h/2).toFixed(2)} L ${x.toFixed(2)} ${(225+h/2).toFixed(2)}`;
    }else{
      for(let x=12;x<=788;x+=8){
        const u=x/800,envelope=.28+.72*Math.sin(Math.PI*u);
        const lane=(k-.5)*138*modeSpacing;
        const bassPulse=mode==='impactTrails'&&directActive?bassHitEnvelope*pHit*89*modeImpact:0;
        const resting=mode==='impactTrails'?26*pRest:22+energy*58;
        const dynamic=(resting+bassPulse)*Math.min(2,amp)*envelope;
        const raw=lane+Math.sin(u*(7.5+k*2)-t*.86+i*.39)*wave*dynamic+Math.cos(u*16+t*.3+i)*7*envelope;
        // Smooth tanh limiter: never produces horizontal flats even on massive bass hits.
        // Detail is centred within the SVG viewBox and has a guaranteed 20px margin.
        const maxHeight=mode==='impactTrails'?152:165+30*(1-modeSmooth);
        const dy=maxHeight*Math.tanh(raw/Math.max(12,maxHeight));
        const y=225+dy;
        d+=(x===12?'M':' L')+x+' '+y.toFixed(2);
      }
    }
    item.setAttribute('d',d);item.setAttribute('stroke-width',((mode==='curtain'?5:2.3)*(mode==='impactTrails'?1+(directActive?bassHitEnvelope*.44:0):1)*thickness*size).toFixed(2));item.setAttribute('opacity',mode==='impactTrails'?clamp(opacity*(.46+(directActive?bassHitEnvelope*.37:0)),0,.92):opacity);
  }
 }
}
window.drawSoundscapeSVG=render;
})();

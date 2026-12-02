// Aura Update 47: independently persisted clock appearance and music-reactive screen companions.
// Screen pets only react to captured audio supplied by auraReactive(). No simulated beat detection.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const defaultPrefs={clockFormat:'24',clockSeconds:false,clockFont:'modern',clockSize:100,clockGlow:35,clockColor:'white',clockReactive:false,
 petEnabled:false,petBreed:'beagle',petPlace:'topRight',petX:80,petY:20,petSize:100,petDance:'bounce',petBand:'bass',petImpact:130,petGlow:110,petColor:'palette',petRelease:65};
let saved={};try{saved=JSON.parse(localStorage.getItem('aura-companions-v1')||'{}')||{}}catch{}
const state={...defaultPrefs,...saved};
const keys=[['auraClockFormat','clockFormat'],['auraClockSeconds','clockSeconds'],['auraClockFont','clockFont'],['auraClockSize','clockSize'],['auraClockGlow','clockGlow'],['auraClockColor','clockColor'],['auraClockReactive','clockReactive'],
 ['auraPetEnabled','petEnabled'],['auraPetBreed','petBreed'],['auraPetPlace','petPlace'],['auraPetSize','petSize'],['auraPetDance','petDance'],['auraPetBand','petBand'],['auraPetImpact','petImpact'],['auraPetGlow','petGlow'],['auraPetColor','petColor'],['auraPetRelease','petRelease']];
const fonts={modern:'"Segoe UI Variable", "Segoe UI", sans-serif',geometric:'"Outfit", "Century Gothic", sans-serif',classic:'"Cormorant Garamond", Georgia, serif',mono:'Consolas, "Courier New", monospace',bold:'"Anton", "Arial Black", sans-serif'};
function cssColor(){return {pink:'#fc8cbf',cyan:'#62dfea',gold:'#f3c77a',purple:'#ba9eff'}[state.petColor]||'var(--c2, #9c9ce8)'}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function persist(){try{localStorage.setItem('aura-companions-v1',JSON.stringify(state))}catch{}}
function updateReadouts(){for(const k of ['ClockSize','ClockGlow','PetSize','PetImpact','PetGlow','PetRelease']){const el=$('aura'+k+'Value');if(el)el.textContent=state[k[0].toLowerCase()+k.slice(1)]+'%'}}
let clockHit=0;
function updateClock(){
 const now=new Date();let h=now.getHours();const suffix=state.clockFormat==='12'?(h>=12?' PM':' AM'):'';if(state.clockFormat==='12')h=h%12||12;
 const digits=String(h).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')+(state.clockSeconds?':'+String(now.getSeconds()).padStart(2,'0'):'');
 const text=digits+suffix;
 for(const id of ['clockSmall','clockLarge','immersiveTime']){const node=$(id);if(node)node.textContent=text;}
}
window.auraClockUpdate=updateClock;
function applyClock(){
 const root=$('app'); if(!root)return;
 root.style.setProperty('--aura-clock-scale',String(Number(state.clockSize)/100));
 root.style.setProperty('--aura-clock-glow',String(Number(state.clockGlow)/100));
 root.style.setProperty('--aura-clock-font',fonts[state.clockFont]||fonts.modern);
 root.style.setProperty('--aura-clock-colour',state.clockColor==='warm'?'#fff1dc':state.clockColor==='ice'?'#a7ddff':state.clockColor==='palette'?'var(--c2, #e5e8fa)':'#f2f1fa');
 updateClock();
}
const breeds={
 tabby:{species:'cat',coat:'#c89567',inner:'#d9929a',patch:'#986941',chest:'#ffe2bd',eyes:'#5bda9d',ear:'point'},
 tuxedo:{species:'cat',coat:'#292a35',inner:'#c98b9e',patch:'#292a35',chest:'#fff9f7',eyes:'#c6e788',ear:'point'},
 ginger:{species:'cat',coat:'#e6a05f',inner:'#dfa7a0',patch:'#bc713c',chest:'#fff0d1',eyes:'#7bcd8b',ear:'point'},
 blackcat:{species:'cat',coat:'#292a35',inner:'#a57994',patch:'#55566b',chest:'#3b3c48',eyes:'#d9d477',ear:'point'},
 beagle:{species:'dog',coat:'#b77e56',inner:'#885744',patch:'#49352e',chest:'#fff4dd',eyes:'#342a29',ear:'flop'},
 pug:{species:'dog',coat:'#e3bd8b',inner:'#765747',patch:'#765747',chest:'#edcba1',eyes:'#322725',ear:'small'},
 corgi:{species:'dog',coat:'#d49b61',inner:'#d5929a',patch:'#b77843',chest:'#fff4e5',eyes:'#302c2b',ear:'point'},
 husky:{species:'dog',coat:'#6f7b90',inner:'#bd99a8',patch:'#434e61',chest:'#eef1ff',eyes:'#5ecafa',ear:'point'}
};
function petDrawing(breed){
 const b=breeds[breed]||breeds.beagle;const isCat=b.species==='cat';
 const open=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 170" role="img" aria-label="${breed} companion" class="pet-illustration">`;
 const defs=''; // Shadow is supplied once by CSS, avoiding duplicate SVG filter IDs.
 if(isCat){
  const stripes=(breed==='tabby'||breed==='ginger')?`<path d="M57 39c3 4 4 9 3 13" stroke="${b.patch}" stroke-width="3.4" stroke-linecap="round" opacity=".76" fill="none"/><path d="M70 34c1 5 1 9 0 13" stroke="${b.patch}" stroke-width="3.4" stroke-linecap="round" opacity=".82" fill="none"/><path d="M83 39c-3 4-4 9-3 13" stroke="${b.patch}" stroke-width="3.4" stroke-linecap="round" opacity=".76" fill="none"/>`:'';
  const chestTone=breed==='blackcat'?'#4a4b59':b.chest;
  return open+defs+`<g stroke-linejoin="round" stroke-linecap="round"><path d="M101 124c20-8 26-22 18-33" fill="none" stroke="${b.coat}" stroke-width="11.5"/><ellipse cx="70" cy="129" rx="39" ry="30" fill="${b.coat}"/><ellipse cx="70" cy="128" rx="20" ry="24" fill="${chestTone}"/><ellipse cx="48" cy="151" rx="13.5" ry="8" fill="${b.coat}"/><ellipse cx="92" cy="151" rx="13.5" ry="8" fill="${b.coat}"/><path d="M29 58 22 18c10 1 22 10 28 27" fill="${b.coat}"/><path d="M111 58 118 18c-10 1-22 10-28 27" fill="${b.coat}"/><path d="M31 46 29 26l14 18" fill="${b.inner}"/><path d="M109 46 111 26 97 44" fill="${b.inner}"/><ellipse cx="70" cy="67" rx="46" ry="41" fill="${b.coat}"/><path d="M44 46c14-13 38-18 52 0" fill="none" stroke="${b.patch}" stroke-width="7" opacity=".34"/>${stripes}<ellipse cx="53" cy="67" rx="7.2" ry="9.2" fill="${b.eyes}"/><ellipse cx="87" cy="67" rx="7.2" ry="9.2" fill="${b.eyes}"/><ellipse cx="54" cy="68" rx="3.2" ry="5.8" fill="#22232a"/><ellipse cx="86" cy="68" rx="3.2" ry="5.8" fill="#22232a"/><circle cx="55.5" cy="64" r="1.4" fill="#fff" opacity=".88"/><circle cx="87.5" cy="64" r="1.4" fill="#fff" opacity=".88"/><path d="M64 81h12l-6 6.5z" fill="#ef9caf" stroke="none"/><path d="M70 87.5c-7 8-14 10-18 4M70 87.5c7 8 14 10 18 4" fill="none" stroke="#493846" stroke-width="2.15"/><path d="M48 86 17 81M49 91 18 93M92 86 123 81M91 91 122 93" fill="none" stroke="#fff7ef" stroke-width="1.45" opacity=".86"/></g></svg>`;
 }
 const dogMark = breed==='beagle'?`<path d="M68 24c4 0 8 2 11 6l-2 39-13-5z" fill="#fff3ea" opacity=".96" stroke="none"/>`:breed==='husky'?`<path d="M68 28c8 9 18 12 28 12l-2 24-24 1z" fill="#eef2fb" opacity=".94" stroke="none"/>`:'';
 const earLeft = breed==='pug'?`<ellipse cx="31" cy="49" rx="12.5" ry="19" fill="${b.patch}" transform="rotate(-16 31 49)"/>`:breed==='husky'||breed==='corgi'?`<path d="M30 58 23 17c10 2 20 12 27 27" fill="${b.coat}"/><path d="M31 45 29 25l13 18" fill="${b.inner}"/>`:`<path d="M34 46c-17-3-25 4-20 25 2 10 8 16 19 12z" fill="${b.patch}"/>`;
 const earRight = breed==='pug'?`<ellipse cx="109" cy="49" rx="12.5" ry="19" fill="${b.patch}" transform="rotate(16 109 49)"/>`:breed==='husky'||breed==='corgi'?`<path d="M110 58 117 17c-10 2-20 12-27 27" fill="${b.coat}"/><path d="M109 45 111 25 98 43" fill="${b.inner}"/>`:`<path d="M106 46c17-3 25 4 20 25-2 10-8 16-19 12z" fill="${b.patch}"/>`;
 const muzzleFill=breed==='pug'?b.patch:b.chest;
 const noseShade=breed==='pug'?'#e1b28a':'#5f4a43';
 return open+defs+`<g stroke-linejoin="round" stroke-linecap="round"><path d="M101 125c18-9 24-20 23-31" fill="none" stroke="${b.coat}" stroke-width="12"/><ellipse cx="70" cy="129" rx="39" ry="30" fill="${b.coat}"/><path d="M50 110c9 10 19 16 20 16s11-6 20-16l-2 36c-12 7-24 7-36 0z" fill="${b.chest}" stroke="none"/><ellipse cx="48" cy="151" rx="13.5" ry="8" fill="${b.coat}"/><ellipse cx="92" cy="151" rx="13.5" ry="8" fill="${b.coat}"/>${earLeft}${earRight}<ellipse cx="70" cy="66" rx="45" ry="41" fill="${b.coat}"/><path d="M42 37c8-9 17-10 19 4l-1 22c-13 0-19-6-22-18z" fill="${b.patch}" opacity=".76" stroke="none"/>${dogMark}<ellipse cx="52" cy="65" rx="6.2" ry="7.2" fill="${b.eyes}"/><ellipse cx="88" cy="65" rx="6.2" ry="7.2" fill="${b.eyes}"/><circle cx="50.2" cy="62.4" r="1.7" fill="#fff" opacity=".88"/><circle cx="86.2" cy="62.4" r="1.7" fill="#fff" opacity=".88"/><ellipse cx="70" cy="86" rx="25" ry="18" fill="${muzzleFill}"/><ellipse cx="70" cy="79" rx="10" ry="7.2" fill="#30292b"/><path d="M70 85.5v5.8M70 91.3c-7 8-14 10-18 4M70 91.3c7 8 14 10 18 4" fill="none" stroke="${noseShade}" stroke-width="2.25"/><ellipse cx="55" cy="96.5" rx="2.2" ry="1.1" fill="#fff" opacity=".22"/><ellipse cx="85" cy="96.5" rx="2.2" ry="1.1" fill="#fff" opacity=".22"/></g></svg>`;
}
const stage=$('stage');const pet=document.createElement('div');pet.id='auraScreenPet';pet.className='aura-screen-pet';pet.setAttribute('aria-hidden','true');pet.innerHTML='<div class="pet-aura"><div class="pet-figure"></div></div>';stage?.append(pet);
const petFigure=pet.querySelector('.pet-figure');const petAura=pet.querySelector('.pet-aura');
// Coordinates are percentages of the stage's usable space, so resizing preserves the position.
const petPlacement={topRight:[95,10],bottomRight:[95,90],topLeft:[5,10],bottomLeft:[5,90]};
function placePet(){
 if(state.petPlace!=='custom') {pet.style.left='';pet.style.top='';pet.style.right='';pet.style.bottom='';return;}
 const w=stage?.clientWidth||window.innerWidth,h=stage?.clientHeight||window.innerHeight;
 const limitX=Math.max(0,w-pet.offsetWidth), limitY=Math.max(0,h-pet.offsetHeight);
 pet.style.left=(clamp(Number(state.petX)||0,0,100)/100*limitX)+'px';
 pet.style.top=(clamp(Number(state.petY)||0,0,100)/100*limitY)+'px';
 pet.style.right='auto';pet.style.bottom='auto';
}
let petDrag=null;
pet.addEventListener('pointerdown',e=>{
 if(e.button!==0||!state.petEnabled)return;
 const rect=pet.getBoundingClientRect(),box=stage.getBoundingClientRect();
 // Convert any corner placement into absolute coordinates before moving.
 const availableX=Math.max(1,box.width-rect.width),availableY=Math.max(1,box.height-rect.height);
 state.petX=clamp((rect.left-box.left)/availableX*100,0,100);
 state.petY=clamp((rect.top-box.top)/availableY*100,0,100);
 state.petPlace='custom';const picker=$('auraPetPlace');if(picker)picker.value='custom';
 pet.dataset.place='custom';placePet();
 petDrag={id:e.pointerId,dx:e.clientX-rect.left,dy:e.clientY-rect.top};
 pet.classList.add('is-dragging');pet.setPointerCapture(e.pointerId);e.preventDefault();
});
pet.addEventListener('pointermove',e=>{
 if(!petDrag||e.pointerId!==petDrag.id)return;
 const box=stage.getBoundingClientRect();
 const availableX=Math.max(0,box.width-pet.offsetWidth),availableY=Math.max(0,box.height-pet.offsetHeight);
 const x=clamp(e.clientX-box.left-petDrag.dx,0,availableX),y=clamp(e.clientY-box.top-petDrag.dy,0,availableY);
 state.petX=availableX?x/availableX*100:0;state.petY=availableY?y/availableY*100:0;
 pet.style.left=x+'px';pet.style.top=y+'px';
});
function finishPetDrag(e){if(!petDrag||e.pointerId!==petDrag.id)return;petDrag=null;pet.classList.remove('is-dragging');persist();}
pet.addEventListener('pointerup',finishPetDrag);pet.addEventListener('pointercancel',finishPetDrag);
window.addEventListener('resize',()=>{if(!petDrag)placePet()});

function applyPet(){
 pet.hidden=!state.petEnabled;pet.dataset.place=state.petPlace;pet.style.setProperty('--pet-size',`${Math.round(140*Number(state.petSize)/100)}px`);
 placePet();
 pet.style.setProperty('--pet-accent',cssColor());
 const graphic=petDrawing(state.petBreed);petFigure.innerHTML=graphic;
 const preview=$('auraPetPreview');if(preview)preview.innerHTML=graphic;
}
for(const [id,key] of keys){const node=$(id);if(!node)continue;node.type==='checkbox'?node.checked=Boolean(state[key]):node.value=String(state[key]);
 node.addEventListener(node.type==='range'?'input':'change',()=>{state[key]=node.type==='checkbox'?node.checked:node.type==='range'?Number(node.value):node.value;persist();updateReadouts();if(key.startsWith('clock'))applyClock();else applyPet();});}
updateReadouts();applyClock();applyPet();
const reducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let smoothed=0,lastBass=0,hit=0,lastTime=performance.now();
function frame(now){
 const dt=clamp((now-lastTime)/1000,.001,.07);lastTime=now;
 const audio=typeof window.auraReactive==='function'?window.auraReactive():null;
 const live=Boolean(audio?.live&&audio?.raw&&performance.now()-Number(audio.capturedAt||0)<900);
 const raw=live?audio.raw:null;
 const rawVal=raw?(state.petBand==='overall'?(raw.bass*.52+raw.mids*.32+raw.treble*.16):Number(raw[state.petBand]||0)):0;
 const band=clamp(rawVal,0,1.7);
 const trans=live?Math.max(0,band-lastBass):0;
 lastBass=live?lastBass*.24+band*.76:0;
 const threshold=.015;
 const attack=Math.max(0,trans-threshold)*11;
 hit=live?Math.max(hit*Math.exp(-dt*(3+Number(state.petRelease)/9)),clamp(attack*Number(state.petImpact)/100,0,1.8)):hit*Math.exp(-dt*9);
 const target=live?clamp(band*.28+hit*.85,0,1.8):0;
 smoothed+= (target-smoothed)*(1-Math.exp(-dt*(target>smoothed?18:5)));
 const idle=reducedMotion?0:Math.sin(now*.0017)*1.2;
 const mag=reducedMotion?0:clamp(smoothed*Number(state.petImpact)/100,0,2.2);
 if(state.petEnabled){
 let y=idle,rot=0,scale=1;
 if(state.petDance==='bounce'){y-=mag*14;scale+=mag*.14;rot=Math.sin(now*.015)*mag*4;}
 if(state.petDance==='wiggle'){y-=mag*7;rot=Math.sin(now*.025)*mag*15;scale+=mag*.07;}
 if(state.petDance==='float'){y+=Math.sin(now*.0019)*3-mag*8;scale+=mag*.19;}
 if(state.petDance==='subtle'){y-=mag*4;rot=Math.sin(now*.012)*mag*3;scale+=mag*.04;}
 petFigure.style.transform=`translate3d(0,${y.toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
 petAura.style.filter=`drop-shadow(0 0 ${(5+mag*18*Number(state.petGlow)/100).toFixed(1)}px var(--pet-accent))`;
 pet.style.opacity=String(clamp(.85+mag*.13,.85,1));
 }
 clockHit=live&&state.clockReactive?clamp((band*.18+hit*.6)*Number(state.clockGlow)/100,0,1.3):0;
 $('app')?.style.setProperty('--aura-clock-hit',String(clockHit));
 const label=$('auraPetCaptureState');if(label){const next=live?'● LIVE AUDIO · pet is following captured frequencies':'○ AMBIENT · enable Windows system audio for beat reactions';if(label.textContent!==next)label.textContent=next;}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();

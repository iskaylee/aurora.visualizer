// Aura 44 — expanded curated font library. All selections stay on this device.
(()=>{
'use strict';
const fonts=[{"name":"Cormorant Garamond","mood":"Dark","profile":"cinematic","description":"Editorial and cinematic","weight":500},{"name":"Instrument Serif","mood":"Dark","profile":"cinematic","description":"Understated and dramatic","weight":400},{"name":"Playfair Display","mood":"Romantic","profile":"intimate","description":"Ornate and emotional","weight":500},{"name":"Fraunces","mood":"Romantic","profile":"intimate","description":"Warm and expressive","weight":500},{"name":"Space Grotesk","mood":"Electronic","profile":"modern","description":"Geometric and futuristic","weight":500},{"name":"Syne","mood":"Electronic","profile":"energetic","description":"Experimental energy","weight":600},{"name":"Anton","mood":"Energetic","profile":"energetic","description":"Condensed and powerful","weight":400},{"name":"Bricolage Grotesque","mood":"Energetic","profile":"energetic","description":"Expressive editorial sans","weight":700},{"name":"Newsreader","mood":"Dreamy","profile":"retro","description":"Soft and nostalgic","weight":500},{"name":"Caveat","autoSafe":false,"mood":"Dreamy","profile":"retro","description":"Handwritten and personal","weight":500},{"name":"Outfit","mood":"Modern","profile":"modern","description":"Minimal and clean","weight":500},{"name":"Manrope","mood":"Modern","profile":"modern","description":"Quietly contemporary","weight":500},{"name":"Cinzel","mood":"Dark","profile":"cinematic","description":"Grand cinematic capitals","weight":500},{"name":"Bodoni Moda","mood":"Dark","profile":"cinematic","description":"High contrast editorial drama","weight":500},{"name":"DM Serif Display","mood":"Dark","profile":"cinematic","description":"Classic dramatic display serif","weight":400},{"name":"Libre Baskerville","mood":"Dark","profile":"cinematic","description":"Literary traditional serif","weight":400},{"name":"Dancing Script","autoSafe":false,"mood":"Romantic","profile":"intimate","description":"Flowing handwritten romance","weight":500},{"name":"Great Vibes","autoSafe":false,"mood":"Romantic","profile":"intimate","description":"Decorative calligraphic flourish","weight":400},{"name":"Sacramento","autoSafe":false,"mood":"Romantic","profile":"intimate","description":"Light personal script","weight":400},{"name":"Pacifico","autoSafe":false,"mood":"Romantic","profile":"intimate","description":"Playful bold script","weight":400},{"name":"Orbitron","mood":"Electronic","profile":"modern","description":"Futuristic geometric display","weight":500},{"name":"Chakra Petch","mood":"Electronic","profile":"modern","description":"Angular technical lettering","weight":500},{"name":"Rajdhani","mood":"Electronic","profile":"energetic","description":"Condensed digital-tech style","weight":500},{"name":"Sora","mood":"Electronic","profile":"modern","description":"Contemporary tech sans","weight":500},{"name":"Bebas Neue","mood":"Energetic","profile":"energetic","description":"Tall bold condensed headline","weight":400},{"name":"Oswald","mood":"Energetic","profile":"energetic","description":"Strong narrow sans","weight":500},{"name":"Archivo Black","mood":"Energetic","profile":"energetic","description":"Heavy punchy headline","weight":400},{"name":"Teko","mood":"Energetic","profile":"energetic","description":"Tall condensed kinetic display","weight":500},{"name":"Abril Fatface","mood":"Dreamy","profile":"retro","description":"Vintage expressive display serif","weight":400},{"name":"Josefin Sans","mood":"Dreamy","profile":"retro","description":"Retro modern geometric","weight":500},{"name":"Quicksand","mood":"Dreamy","profile":"retro","description":"Rounded soft geometry","weight":500},{"name":"Raleway","mood":"Dreamy","profile":"retro","description":"Light and airy elegance","weight":500},{"name":"DM Sans","mood":"Modern","profile":"modern","description":"Precise editorial sans","weight":500},{"name":"Inter","mood":"Modern","profile":"modern","description":"Highly legible modern sans","weight":500},{"name":"Plus Jakarta Sans","mood":"Modern","profile":"modern","description":"Polished contemporary sans","weight":500},{"name":"Urbanist","mood":"Modern","profile":"modern","description":"Stylish minimal geometry","weight":500}];
const key='aura-font-library-v1';
const moods=['All','Favourites','Dark','Romantic','Electronic','Energetic','Dreamy','Modern'];
let state={enabled:{},favourites:[],filter:'All',query:'',preview:'The music takes me somewhere else.',selectionStyle:'balanced',favouriteBias:true,variety:65};
try{const saved=JSON.parse(localStorage.getItem(key)||'{}');if(saved && typeof saved==='object')state={...state,...saved};}catch{}
if(!state.enabled||typeof state.enabled!=='object')state.enabled={};
if(!Array.isArray(state.favourites))state.favourites=[];
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}window.dispatchEvent(new CustomEvent('aura-font-library-changed'));}
function hash(input){let out=2166136261;for(const ch of String(input||'')){out=Math.imul(out^ch.charCodeAt(0),16777619)>>>0;}return out;}
// Only ornate cursive and handwriting families are manual-only; bold display and condensed fonts remain eligible.
function autoSafe(font){return font.autoSafe!==false;}
function enabled(name){return state.enabled[name]!==false && autoSafe(fonts.find(x=>x.name===name)||{});}
const moodByProfile={cinematic:['Dark','Romantic'],intimate:['Romantic','Dreamy'],energetic:['Energetic','Electronic'],modern:['Modern','Electronic'],retro:['Dreamy','Dark']};
function pick(profile,track){
 const eligible=fonts.filter(x=>enabled(x.name));
 if(!eligible.length)return null;
 const priorities=moodByProfile[profile]||['Modern'];
 const sameProfile=eligible.filter(x=>x.profile===profile);
 const related=eligible.filter(x=>priorities.includes(x.mood));
 const candidates=sameProfile.length?sameProfile:(related.length?related:eligible);
 const id=[track?.id,track?.name,track?.artist,track?.album,profile].join('|');
 const isFav=x=>state.favourites.includes(x.name);
 const style=state.selectionStyle||'balanced';
 const ranked=candidates.map(x=>{
  const seed=hash(id+'|'+x.name);
  const random=seed/4294967296;
  const readability={
   'Inter':1.0,'DM Sans':1.0,'Manrope':.99,'Outfit':.98,'Plus Jakarta Sans':.98,
   'Sora':.97,'Space Grotesk':.96,'Urbanist':.95,'Newsreader':.94,
   'Libre Baskerville':.94,'Quicksand':.94,'Raleway':.93,
   'Fraunces':.91,'Playfair Display':.90,'Instrument Serif':.88,
   'Cormorant Garamond':.87,'Josefin Sans':.89,
   'Oswald':.84,'Archivo Black':.81,'Syne':.83,'Rajdhani':.84,
   'Anton':.82,'Orbitron':.84,'Cinzel':.86,'DM Serif Display':.88,
   'Bebas Neue':.82,'Teko':.80,'Abril Fatface':.85
  }[x.name]??.89;
  const weight=style==='clarity'?2.6:(style==='expressive'?.55:1.3);
  const matched=x.profile===profile?.27:0;
  const favourite=state.favouriteBias&&isFav(x)?.24:0;
  const variation=Math.max(0,Math.min(100,Number(state.variety??65)))/100;
  const score=readability*weight+matched+favourite+random*(.14+.65*variation);
  return {x,score};
 }).sort((a,b)=>b.score-a.score);
 return ranked[0].x;
}

const api={fonts,pick,enabled,autoSafe,getState:()=>state};window.AuraFontLibrary=api;
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function button(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
function render(){const root=document.getElementById('fontLibraryUI');if(!root)return;
 root.replaceChildren();
 const control=el('div','fontlib-control');
 const search=el('input','fontlib-search');search.type='search';search.placeholder='Search a font or mood';search.value=state.query||'';
 search.setAttribute('aria-label','Search font library');search.addEventListener('input',()=>{state.query=search.value;drawCards();});control.append(search);
 control.append(button('Enable Auto-ready','fontlib-button',()=>{for(const font of fonts)state.enabled[font.name]=autoSafe(font);save();drawCards();}));
 control.append(button('Disable all','fontlib-button',()=>{for(const font of fonts)state.enabled[font.name]=false;save();drawCards();}));
 root.append(control);
 const chooser=el('div','fontlib-chooser');
 const header=el('div','fontlib-chooser-heading');header.append(el('strong','','SMART FONT CHOOSER'),el('p','','Automatic mode includes bold, condensed and cinematic display fonts. Only ornate cursive and handwriting fonts are manual-only.'));
 chooser.append(header);
 const selector=el('label','fontlib-setting');selector.append(el('span','','Selection personality'));
 const select=el('select','fontlib-choice');
 for(const [value,label] of [['clarity','Maximum readability'],['balanced','Balanced (recommended)'],['expressive','More character']]){const opt=el('option','',label);opt.value=value;select.append(opt);}
 select.value=state.selectionStyle||'balanced';
 select.addEventListener('change',()=>{state.selectionStyle=select.value;save();});selector.append(select);chooser.append(selector);
 const variety=el('label','fontlib-setting');const varietyLabel=el('span','',`Variety between songs · ${state.variety??65}%`);variety.append(varietyLabel);
 const range=el('input','fontlib-range');range.type='range';range.min='0';range.max='100';range.step='5';range.value=String(state.variety??65);
 range.addEventListener('input',()=>{state.variety=Number(range.value);varietyLabel.textContent=`Variety between songs · ${range.value}%`;});range.addEventListener('change',save);variety.append(range);chooser.append(variety);
 const favOpt=el('label','fontlib-toggle');const favCheck=el('input');favCheck.type='checkbox';favCheck.checked=state.favouriteBias!==false;favCheck.addEventListener('change',()=>{state.favouriteBias=favCheck.checked;save();});favOpt.append(favCheck,el('span','','Prioritise favourite Auto-ready fonts'));chooser.append(favOpt);
 root.append(chooser);
 const chips=el('div','fontlib-chips');for(const mood of moods){const b=button(mood,'fontlib-chip'+(state.filter===mood?' active':''),()=>{state.filter=mood;save();render();});chips.append(b);}root.append(chips);
 const previewRow=el('div','fontlib-preview-row');previewRow.append(el('span','','PREVIEW TEXT'));
 const preview=el('input','fontlib-preview-input');preview.value=state.preview||'';preview.maxLength=120;preview.setAttribute('aria-label','Font preview text');preview.addEventListener('input',()=>{state.preview=preview.value;document.querySelectorAll('.fontlib-sample').forEach(x=>x.textContent=state.preview||'Your lyrics, your style.');});preview.addEventListener('change',save);previewRow.append(preview);root.append(previewRow);
 const summary=el('p','fontlib-summary');root.append(summary);
 const cards=el('div','fontlib-cards');root.append(cards);
 function drawCards(){cards.replaceChildren();const q=(state.query||'').trim().toLowerCase();const available=fonts.filter(x=>(state.filter==='All'||(state.filter==='Favourites'?state.favourites.includes(x.name):x.mood===state.filter))&&(!q||(x.name+' '+x.mood+' '+x.description).toLowerCase().includes(q)));
 summary.textContent=fonts.filter(x=>enabled(x.name)).length+' fonts available for Auto · '+fonts.filter(x=>!autoSafe(x)).length+' decorative fonts manual-only · '+state.favourites.length+' favourites';
 if(!available.length)cards.append(el('p','hint','No matching fonts.'));
 for(const font of available){const card=el('div','fontlib-card'+(autoSafe(font)?(enabled(font.name)?'':' disabled'):' fontlib-manual-only'));
  const head=el('div','fontlib-card-head');const label=el('div','fontlib-card-title');label.append(el('strong','',font.name),el('span','',font.mood+' · '+font.description));head.append(label);if(!autoSafe(font))head.append(el('span','fontlib-badge','Manual only'));
  const fav=el('button','fontlib-fav',state.favourites.includes(font.name)?'★':'☆');fav.type='button';fav.setAttribute('aria-label',(state.favourites.includes(font.name)?'Remove favourite ':'Favourite ')+font.name);fav.title='Favourite';fav.addEventListener('click',()=>{const set=new Set(state.favourites);set.has(font.name)?set.delete(font.name):set.add(font.name);state.favourites=[...set];save();drawCards();});head.append(fav);card.append(head);
  const sample=el('p','fontlib-sample',state.preview||'Your lyrics, your style.');sample.style.fontFamily='"'+font.name.replaceAll('"','')+'", "Segoe UI", serif';sample.style.fontWeight=String(font.weight);card.append(sample);
  const actions=el('div','fontlib-card-actions');const togg=el('label','fontlib-toggle');const input=el('input');input.type='checkbox';input.checked=enabled(font.name);input.disabled=!autoSafe(font);input.setAttribute('aria-label','Use '+font.name+' automatically');input.addEventListener('change',()=>{state.enabled[font.name]=input.checked;save();drawCards();});togg.append(input,el('span','',autoSafe(font)?'Use in Auto':'Manual only · cursive/script'));actions.append(togg);
  actions.append(button('Use now','fontlib-button',()=>{const selector=document.getElementById('lyricFont');const custom=document.getElementById('lyricFontCustom');const mode=document.getElementById('adaptiveFontMode');if(!selector||!custom||!mode)return;custom.value=font.name;custom.dispatchEvent(new Event('change',{bubbles:true}));mode.value='manual';mode.dispatchEvent(new Event('change',{bubbles:true}));}));card.append(actions);cards.append(card);
 }
 }
 drawCards();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();

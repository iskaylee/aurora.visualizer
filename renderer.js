const $=id=>document.getElementById(id);
const defaults={impactPreset:'punchy',impactStrength:180,impactThreshold:65,impactBass:170,impactTreble:125,impactRelease:65,lyricFallback:'ambient',soundscapeDensity:100,soundscapeParticleSize:100,soundscapeColorSpread:100,sculptureLayers:6,sculptureAmplitude:100,sculptureMotion:100,sculptureThickness:100,sculptureTrail:40,sculptureBackdrop:0,soundscapeMode:'trails',soundscapeActivity:100,soundscapeGlow:85,soundscapeSensitivity:100,soundscapeBassGain:100,soundscapeMidsGain:100,soundscapeTrebleGain:100,scene:'immersive',artMode:'full',songTransition:'dissolve',songFade:900,lyricTransition:'flow',lyricFade:620,adaptiveFontMode:'auto',adaptivePersonality:'balanced',adaptiveStrength:70,censorFWord:true,lyricFont:'Segoe UI',titleFont:'Segoe UI',lyricFontCustom:'',titleFontCustom:'',lyricSize:100,lyricWeight:500,lyricMode:'scroll',colorMode:'auto',primary:'#ac81f7',secondary:'#3dd9d5',borderStyle:'flow',borderSpeed:100,borderWidth:3,borderDirection:'forward',edgeSoftness:82,outlineVisibility:18,glow:72,effect:'orbs',visualMode:'bars',visualIntensity:70,visualSensitivity:240,reactiveMode:'balanced',reactiveStrength:85,backgroundGlow:75,visualSmooth:72,lyricOffset:450,clockEnabled:false,artEnabled:true,autoAudioCapture:true};
let settings={...defaults,...readJSON('aura-settings',{})};let playing=null,lyricData={lines:[],plain:''},trackStart=Date.now(),currentColors=['#ac81f7','#3dd9d5'],albumPalette=['#ac81f7','#3dd9d5','#7388ff','#d9b6ff','#3dd9d5'],lastId='',demo=true,toastTimer;
function readJSON(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3800)}
function time(ms){const s=Math.floor(Math.max(ms||0,0)/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
function hex(hex){return /^#[0-9a-fA-F]{6}$/.test(hex)}
function displayLyricText(value){
 const text=String(value??'');
 return settings.censorFWord?text.replace(/fuck|fuk|fck|f\*+ck/gi,match=>match[0]+'***'):text;
}
// Deterministic, local typography heuristics. No false genre/tempo certainty.
let adaptiveSelection={font:'Segoe UI',weight:500,spacing:'0em',reason:'Waiting for a track'};
let adaptiveTrackKey='';
const typographyProfiles={
 cinematic:{font:'Georgia',weight:500,spacing:'0.006em',reason:'Cinematic / atmospheric metadata'},
 energetic:{font:'Bahnschrift',weight:650,spacing:'0.025em',reason:'Energetic / electronic metadata'},
 intimate:{font:'Garamond',weight:500,spacing:'0.008em',reason:'Acoustic / intimate metadata'},
 modern:{font:'Century Gothic',weight:500,spacing:'0.01em',reason:'Modern / minimal metadata'},
 retro:{font:'Palatino Linotype',weight:500,spacing:'0.014em',reason:'Retro / nostalgic metadata'},
 neutral:{font:'Segoe UI',weight:500,spacing:'0em',reason:'Waiting for artwork / song information'}
};
// Typography uses metadata when descriptive, then the actual cover-art palette.
// Artwork matching is a visual heuristic, not a Spotify-provided genre analysis.
function artworkTypography(palette){
 const sample=(Array.isArray(palette)?palette:[]).slice(0,5)
  .filter(value=>/^#[0-9a-f]{6}$/i.test(String(value)));
 if(!sample.length)return null;
 let hueX=0,hueY=0,saturation=0,brightness=0,dark=0;
 for(const item of sample){
  const rgb=[1,3,5].map(i=>parseInt(item.slice(i,i+2),16)/255);
  const mx=Math.max(...rgb),mn=Math.min(...rgb),diff=mx-mn;
  let h=0;
  if(diff){if(mx===rgb[0])h=((rgb[1]-rgb[2])/diff)%6;
   else if(mx===rgb[1])h=(rgb[2]-rgb[0])/diff+2;
   else h=(rgb[0]-rgb[1])/diff+4;
   h=((h*60)%360+360)%360;}
  const sat=mx===0?0:diff/mx;
  hueX+=Math.cos(h*Math.PI/180)*sat;hueY+=Math.sin(h*Math.PI/180)*sat;
  saturation+=sat;brightness+=mx;dark+=mx<0.29?1:0;
 }
 const n=sample.length;
 const vivid=saturation/n;
 const value=brightness/n;
 const hue=((Math.atan2(hueY,hueX)*180/Math.PI)%360+360)%360;
 if(vivid<0.17)return {...typographyProfiles.cinematic,reason:'Artwork match · monochrome / muted cover'};
 if(value<0.37||dark/n>=0.6)return {...typographyProfiles.cinematic,reason:'Artwork match · dark atmospheric palette'};
 if(hue>=175&&hue<290)return {...typographyProfiles.modern,reason:'Artwork match · cool blue / violet palette'};
 if(hue>=290||hue<35)return {...typographyProfiles.energetic,reason:'Artwork match · vivid pink / red palette'};
 if(hue>=35&&hue<85)return {...typographyProfiles.retro,reason:'Artwork match · warm golden palette'};
 return {...typographyProfiles.intimate,reason:'Artwork match · natural / soft palette'};
}
function chooseTypography(track,palette){
 const input=[track?.name||'',track?.artist||'',track?.album||''].join(' ').toLowerCase();
 const rules=[
  ['cinematic',/night|dark|shadow|moon|dawn|midnight|cinematic|dream|after hours|starboy|weeknd|trilogy|noir|phantom/],
  ['energetic',/dance|club|disco|electro|techno|remix|dj |hyperpop|rave|bass|party|electric|house mix/],
  ['intimate',/acoustic|unplugged|folk|piano|ballad|quiet|soft|lover|heart|serenade|guitar/],
  ['retro',/classic|vintage|oldies|retro|soul|jazz|motown|70s|80s|90s/],
  ['modern',/future|digital|modern|minimal|ambient|indie|alternative|lofi|lo-fi/]
 ];
 const matched=rules.find(([,pattern])=>pattern.test(input));
 if(matched)return {...typographyProfiles[matched[0]],reason:'Title / artist / album style cue'};
 const fromArt=artworkTypography(palette);
 if(fromArt)return fromArt;
 // Without metadata hints or a cover, choose a stable varied font per track.
 // This is presented as a fallback, never as a confident genre assessment.
 const choices=['cinematic','modern','intimate','retro','energetic'];
 let hash=2166136261;
 for(const char of (input||String(track?.id||''))){hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;}
 return {...typographyProfiles[choices[hash%choices.length]],reason:'Varied fallback · artwork unavailable'};
}
function libraryTypography(track,palette){
 const base=chooseTypography(track,palette);
 const profiles={cinematic:'cinematic',energetic:'energetic',intimate:'intimate',modern:'modern',retro:'retro'};
 const mood=Object.keys(profiles).find(k=>base.font===typographyProfiles[k].font)||'modern';
 const pick=window.AuraFontLibrary?.pick(mood,track);
 const policy=window.AuraFontLibrary?.getState()?.selectionStyle||'balanced';
 return pick?{...base,font:pick.name,weight:pick.weight,reason:base.reason+' · '+pick.mood+' · '+policy+' readable selection'}:{...base,font:'Inter',weight:500,reason:base.reason+' · fallback (enable fonts in the library)'};
}
function setAdaptiveTypography(track){
 const key=String(track?.id||'');
 if(adaptiveTrackKey===key)return;
 adaptiveTrackKey=key;
 adaptiveSelection=libraryTypography(track,albumPalette);
 if(settings.adaptiveFontMode==='hybrid'){
  // Hybrid honours the user's installed / selected font family.
  adaptiveSelection.font=settings.lyricFontCustom?.trim()||settings.lyricFont||'Segoe UI';
  adaptiveSelection.reason+=' · your chosen font family';
 }
 applyTypography();
}
window.addEventListener('aura-font-library-changed',()=>{if(playing){adaptiveSelection=libraryTypography(playing,albumPalette);if(settings.adaptiveFontMode==='hybrid'){adaptiveSelection.font=settings.lyricFontCustom?.trim()||settings.lyricFont||'Segoe UI';}applyTypography();}});
function applyTypography(){
 const mode=settings.adaptiveFontMode||'auto';
 const personality=settings.adaptivePersonality||'balanced';
 const strength=Math.max(0,Math.min(100,Number(settings.adaptiveStrength??70)))/100;
 const manual=settings.lyricFontCustom?.trim()||settings.lyricFont||'Segoe UI';
 const selected=mode==='manual'?manual:(adaptiveSelection.font||'Segoe UI');
 const weight=mode==='manual'?Number(settings.lyricWeight)||500:
   Math.round((500+(adaptiveSelection.weight-500)*strength+(personality==='expressive'?50:0))/100)*100;
 const spacing=mode==='manual'?'0em':personality==='minimal'?'0em':`${(parseFloat(adaptiveSelection.spacing)||0)*strength}em`;
 document.documentElement.style.setProperty('--lyric-font',JSON.stringify(selected));
 document.documentElement.style.setProperty('--lyric-weight',Math.min(800,Math.max(300,weight)));
 document.documentElement.style.setProperty('--adaptive-letter-spacing',spacing);
 const label=$('adaptiveFontStatus');
 if(label)label.textContent=mode==='manual'?`Manual: ${manual}`:`${mode==='hybrid'?'Hybrid':'Auto'}: ${selected} · ${adaptiveSelection.reason}`;
 if(typeof lyricPresentation!=='undefined')lyricPresentation.dirty=true;
}

function paletteForDisplay(){
  const album=albumPalette.length?albumPalette:currentColors;
  if(settings.colorMode==='custom')return createCustomPalette(settings.primary,settings.secondary);
  if(settings.colorMode==='hybrid')return [album[0],settings.secondary,...album.slice(1,4)];
  return album;
}
function createCustomPalette(a,b){return [a,b,mixHex(a,b,.32),mixHex(a,b,.68),mixHex(a,'#ffffff',.22)];}
function mixHex(a,b,t){const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));let A=p(a),B=p(b);return '#'+A.map((n,i)=>Math.round(n*(1-t)+B[i]*t).toString(16).padStart(2,'0')).join('');}
function spectrumColor(t, pal){
 const n=pal.length;const x=Math.max(0,Math.min(.99999,t))*(n-1),i=Math.floor(x),u=x-i;
 const a=pal[i],b=pal[i+1];const rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));const A=rgb(a),B=rgb(b);
 return 'rgb('+A.map((v,k)=>Math.round(v+(B[k]-v)*u)).join(',')+')';
}
function paintGradient(ctx,x1,y1,x2,y2,pal){const grad=ctx.createLinearGradient(x1,y1,x2,y2);pal.forEach((c,i)=>grad.addColorStop(i/(pal.length-1),c));return grad;}
function setColors(){
 const pal=paletteForDisplay();const [a,b]=pal;
 for(let i=0;i<5;i++)document.documentElement.style.setProperty('--c'+(i+1),pal[i%pal.length]);
 document.documentElement.style.setProperty('--p',a);document.documentElement.style.setProperty('--s',b);
 document.documentElement.style.setProperty('--glow',settings.glow/100);
 const swatches=$('paletteSwatches');swatches.innerHTML='';pal.slice(0,6).forEach(c=>{let s=document.createElement('span');s.className='palette-swatch';s.style.background=c;s.title=c;swatches.appendChild(s)});
}

function apply(){for(const [k,v] of Object.entries(settings)){const el=$(k);if(el)if(el.type==='checkbox')el.checked=v;else el.value=v;}for(const key of ['impactStrength','impactThreshold','impactBass','impactTreble','impactRelease']){const label=$(key+'Value');if(label)label.textContent=String(settings[key])+'%'}for(const key of ['sculptureLayers','sculptureAmplitude','sculptureMotion','sculptureThickness','sculptureTrail','sculptureBackdrop']){const label=$(key+'Value');if(label)label.textContent=String(settings[key])+(key==='sculptureLayers'?'':'%')}$('primaryHex').value=settings.primary;$('secondaryHex').value=settings.secondary;$('glowValue').textContent=settings.glow+'%';$('borderSpeedValue').textContent=settings.borderSpeed+'%';$('borderWidthValue').textContent=settings.borderWidth+' px';$('edgeSoftnessValue').textContent=(settings.edgeSoftness??82)+'%';$('outlineVisibilityValue').textContent=(settings.outlineVisibility??18)+'%';$('visualIntensityValue').textContent=settings.visualIntensity+'%';$('visualSensitivityValue').textContent=settings.visualSensitivity+'%';$('reactiveStrengthValue').textContent=settings.reactiveStrength+'%';$('backgroundGlowValue').textContent=settings.backgroundGlow+'%';$('visualSmoothValue').textContent=settings.visualSmooth+'%';$('lyricOffsetValue').textContent=(settings.lyricOffset>0?'+':'')+settings.lyricOffset+' ms';$('songFadeValue').textContent=settings.songFade+' ms';$('lyricFadeValue').textContent=settings.lyricFade+' ms';$('lyricSizeValue').textContent=settings.lyricSize+'%';$('adaptiveStrengthValue').textContent=settings.adaptiveStrength+'%';$('lyricWeightValue').textContent=String(settings.lyricWeight);for(const k of ['impactStrength','impactThreshold','impactBass','impactTreble','impactRelease','soundscapeDensity','soundscapeParticleSize','soundscapeColorSpread']){const el=$(k+'Value');if(el)el.textContent=(settings[k]??100)+'%'}$('soundscapeActivityValue').textContent=settings.soundscapeActivity+'%';$('soundscapeGlowValue').textContent=settings.soundscapeGlow+'%';for(const k of ['soundscapeSensitivity','soundscapeBassGain','soundscapeMidsGain','soundscapeTrebleGain'])$(k+'Value').textContent=settings[k]+'%';$('app').dataset.soundscape=settings.soundscapeMode;$('app').dataset.effect=settings.effect;document.documentElement.style.setProperty('--background-gain',String(Math.min(2,Math.max(0,Number(settings.backgroundGlow??75)/100))));applyTypography();document.documentElement.style.setProperty('--song-font',JSON.stringify(settings.titleFontCustom?.trim()||settings.titleFont||'Segoe UI'));document.documentElement.style.setProperty('--lyric-scale',(Number(settings.lyricSize)||100)/100);$('app').dataset.artMode=['full','vinyl','framed','edge'].includes(settings.artMode)?settings.artMode:'full';$('app').dataset.scene=settings.scene;$('app').dataset.lyric=settings.lyricMode;$('app').dataset.border=settings.borderStyle;$('app').dataset.visual=settings.visualMode;const forceVinyl=settings.scene==='vinyl';$('albumArt').style.display=(settings.artEnabled||forceVinyl)?'grid':'none';$('clockLarge').classList.toggle('hide',!settings.clockEnabled&&settings.scene!=='clock');$('colorModes').querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.mode===settings.colorMode));setColors();if(!playing||settings.lyricMode!==lastRenderedLyricMode){lastLine=-2;renderLyrics()}localStorage.setItem('aura-settings',JSON.stringify(settings))}
function update(k,v){settings[k]=v;if(k==='lyricMode'||k==='censorFWord'){lastLine=-2;lyricRenderGeneration++}if(['lyricSize','lyricFont','lyricFontCustom','lyricFade','lyricTransition','scene'].includes(k) && typeof lyricPresentation!=='undefined')lyricPresentation.dirty=true;apply()}
for(const k of ['soundscapeMode','impactPreset','scene','songTransition','lyricTransition','artMode','lyricMode','adaptiveFontMode','adaptivePersonality','lyricFont','titleFont','borderStyle','borderDirection','effect','visualMode','reactiveMode'])$(k).addEventListener('change',e=>update(k,e.target.value));
for(const k of ['lyricFontCustom','titleFontCustom'])$(k).addEventListener('change',e=>update(k,e.target.value.slice(0,90)));
for(const k of ['clockEnabled','artEnabled','autoAudioCapture','censorFWord'])$(k).addEventListener('change',e=>update(k,e.target.checked));
$('adaptiveStrength').addEventListener('input',e=>update('adaptiveStrength',Number(e.target.value)));
for(const k of ['sculptureLayers','sculptureAmplitude','sculptureMotion','sculptureThickness','sculptureTrail','sculptureBackdrop'])$(k).addEventListener('input',e=>update(k,Number(e.target.value)));
for(const k of ['soundscapeDensity','soundscapeParticleSize','soundscapeColorSpread','soundscapeActivity','soundscapeGlow','soundscapeSensitivity','soundscapeBassGain','soundscapeMidsGain','soundscapeTrebleGain','songFade','lyricFade','lyricSize','lyricWeight','borderSpeed','borderWidth','edgeSoftness','outlineVisibility'])$(k).addEventListener('input',e=>update(k,Number(e.target.value)));
$('glow').addEventListener('input',e=>update('glow',Number(e.target.value)));$('visualIntensity').addEventListener('input',e=>update('visualIntensity',Number(e.target.value)));$('lyricOffset').addEventListener('input',e=>update('lyricOffset',Number(e.target.value)));$('visualSensitivity').addEventListener('input',e=>update('visualSensitivity',Number(e.target.value)));for(const k of ['reactiveStrength','backgroundGlow','visualSmooth'])$(k).addEventListener('input',e=>update(k,Number(e.target.value)));
const impactPresets={smooth:{impactStrength:90,impactThreshold:45,impactBass:100,impactTreble:70,impactRelease:90},punchy:{impactStrength:180,impactThreshold:65,impactBass:170,impactTreble:125,impactRelease:65},explosive:{impactStrength:310,impactThreshold:80,impactBass:260,impactTreble:220,impactRelease:35},cinematic:{impactStrength:220,impactThreshold:55,impactBass:220,impactTreble:80,impactRelease:85}};
$('impactPreset').addEventListener('change',e=>{const p=impactPresets[e.target.value];if(!p)return;Object.assign(settings,p);apply()});
for(const id of ['impactStrength','impactThreshold','impactBass','impactTreble','impactRelease'])$(id).addEventListener('input',()=>{settings.impactPreset='custom';$('impactPreset').value='custom';localStorage.setItem('aura-settings',JSON.stringify(settings))});
$('colorModes').addEventListener('click',e=>{const btn=e.target.closest('button[data-mode]');if(btn)update('colorMode',btn.dataset.mode)});
for(const k of ['primary','secondary']){const input=$(k),field=$(k+'Hex');input.addEventListener('input',()=>{settings[k]=input.value;apply()});field.addEventListener('change',()=>{if(hex(field.value)){settings[k]=field.value;apply()}else field.value=settings[k]})}
$('lyricFallback').addEventListener('change',e=>{settings.lyricFallback=e.target.value;clearLyricStage();apply();renderLyrics()});
$('settingsBtn').onclick=()=>$('panel').classList.toggle('open');
$('closePanel').onclick=event=>{event.stopPropagation();$('panel').classList.remove('open');};
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('panel').classList.contains('open')){$('panel').classList.remove('open');event.stopPropagation();}});
$('savePreset').onclick=()=>{localStorage.setItem('aura-preset',JSON.stringify(settings));toast('Preset saved on this PC')};
$('loadPreset').onclick=()=>{const preset=readJSON('aura-preset',null);if(!preset){toast('No saved preset yet');return}settings={...defaults,...preset};apply();toast('Preset loaded')};
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>toast('Fullscreen unavailable'))};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.key.toLowerCase()==='s')$('panel').classList.toggle('open');if(e.key==='F11'){e.preventDefault();$('fullscreen').click()}});
$('connect').onclick=async()=>{toast('Opening Spotify authorisation in your browser…');const r=await window.aura.connect();if(!r.ok)toast(r.error)};
$('disconnect').onclick=async()=>{await window.aura.disconnect();demo=true;playing=null;lastId='';adaptiveTrackKey='';adaptiveSelection={...typographyProfiles.neutral};lyricData={lines:[],plain:''};$('status').textContent='DEMO MODE';$('song').textContent='The Sound of Tomorrow';$('artist').textContent='AURA • Demo Experience';$('immersiveArt').innerHTML='<div class="immersive-placeholder">AURA</div>';updateLyricAvailability({status:'idle'});$('immersiveAlbum').textContent='YOUR MUSIC';$('albumArt').innerHTML='<div class="mock-art">AURA<br><span>NOCTURNE</span></div>';currentColors=['#ac81f7','#3dd9d5'];albumPalette=['#ac81f7','#3dd9d5','#7388ff','#d9b6ff','#3dd9d5'];apply();toast('Disconnected')};
function pulseButton(btn){btn.classList.remove('pressed');void btn.offsetWidth;btn.classList.add('pressed');setTimeout(()=>btn.classList.remove('pressed'),220)}
for(const [id,cmd] of [['prev','previous'],['play','toggle'],['next','next']])$(id).onclick=async()=>{pulseButton($(id));if(demo){toast('Connect Spotify to control playback');return}await window.aura.control(cmd)};
let searchTimer=0;
async function runSongSearch(){
 const q=$('songSearch').value.trim();const root=$('searchResults');root.replaceChildren();
 if(q.length<2)return;
 const msg=document.createElement('p');msg.className='hint';msg.textContent='Searching Spotify…';root.append(msg);
 try{const tracks=await window.aura.search(q);root.replaceChildren();if(!tracks.length){msg.textContent='No results found';root.append(msg);return}
  for(const track of tracks){const btn=document.createElement('button');btn.className='search-result';btn.type='button';
   if(track.art){const img=document.createElement('img');img.src=track.art;img.alt='';btn.append(img)}
   const info=document.createElement('span');const title=document.createElement('strong');title.textContent=track.name;const artist=document.createElement('small');artist.textContent=track.artist;info.append(title,artist);btn.append(info);
   btn.addEventListener('click',async()=>{btn.disabled=true;const r=await window.aura.playTrack(track.uri);if(r.ok){toast('Playing '+track.name);$('panel').classList.remove('open')}else{toast(r.error||'Spotify could not start playback');btn.disabled=false}});const entry=document.createElement('div');entry.className='aura-song-search-entry';const radioBtn=document.createElement('button');radioBtn.type='button';radioBtn.className='aura-radio-from-search';radioBtn.textContent='Radio ↗';radioBtn.title='Open in Spotify to start Song Radio';radioBtn.onclick=async()=>{const id=String(track.uri||'').split(':').pop();const r=await window.aura.openSpotifyItem('track',id);toast(r?.ok?'In Spotify, open the song menu and choose Go to song radio.':r?.error||'Spotify did not open')};entry.append(btn,radioBtn);root.append(entry)
  }
 }catch(e){root.replaceChildren();msg.textContent='Search unavailable: '+e.message;root.append(msg)}
}
$('searchBtn').onclick=runSongSearch;
$('songSearch').addEventListener('keydown',e=>{if(e.key==='Enter')runSongSearch()});
$('songSearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(runSongSearch,550)});
window.aura.onStatus(msg=>toast(msg));window.aura.onConnected(ok=>{if(ok)toast('Connected to Spotify')});
// Begin on the player event itself, not after lyric or artwork requests.
// Cancel only the previous track's animations so rapid skips never stack fades.
const trackAnimations=new Map();
function animateTrackElements(){
 const duration=Math.max(0,Number(settings.songFade)||0),mode=settings.songTransition||'dissolve';
 for(const anim of trackAnimations.values())try{anim.cancel()}catch{}
 trackAnimations.clear();
 if(!duration||mode==='instant')return;
 const starts=mode==='zoom'?{opacity:0,transform:'scale(.965)',filter:'blur(5px)'}:mode==='float'?{opacity:0,transform:'translateY(15px)',filter:'blur(4px)'}:{opacity:0,transform:'translateY(4px)',filter:'blur(5px)'};
 const ends={opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0px)'};
 for(const [i,id] of ['song','artist','immersiveAlbum'].entries()){
  const node=$(id);if(!node)continue;
  const anim=node.animate([starts,ends],{duration:Math.max(180,duration-i*70),delay:i*55,easing:'cubic-bezier(.18,.7,.22,1)',fill:'backwards'});
  trackAnimations.set(id,anim);
  anim.finished.catch(()=>{}).finally(()=>{if(trackAnimations.get(id)===anim)trackAnimations.delete(id)});
 }
}
function replaceArtSmooth(root,url){
 if(!url)return;
 const img=document.createElement('img');img.alt='Album artwork';img.src=url;
 img.onload=()=>{
   if(!root.isConnected||lastId!==root.dataset.trackId)return;
   const duration=settings.songTransition==='instant'?0:Math.max(0,Number(settings.songFade)||0);
   const previous=[...root.children];root.appendChild(img);
   if(duration){img.animate([{opacity:0,filter:'blur(10px)'},{opacity:1,filter:'blur(0px)'}],{duration,easing:'ease-out'});
     previous.forEach(old=>{old.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{}).finally(()=>old.remove())});
   }else previous.forEach(old=>old.remove());
 };
 img.onerror=()=>{};
}
window.aura.onPlayer(async data=>{
 if(data.empty){$('status').textContent='WAITING FOR MUSIC';return}
 if(!data.id)return;
 demo=false;const changed=data.id!==lastId;
 if(!changed&&Date.now()<seekLockUntil&&playing?.id===data.id){data={...data,progress:currentPosition()};}
 playing={...data,received:Date.now()};
 $('status').textContent=data.device==='YouTube Music'?'YOUTUBE MUSIC • MANUAL SYNC':data.playing?'SPOTIFY • NOW PLAYING':'SPOTIFY • PAUSED';
 if(changed){setAdaptiveTypography(data);lastId=data.id;lastLine=-2;renderedWordMode=false;lyricData={lines:[],plain:'',status:'loading'};updateLyricAvailability(lyricData);lyricRenderGeneration++;clearLyricStage();}
 $('song').textContent=data.name;$('artist').textContent=data.artist;$('immersiveAlbum').textContent=data.album||data.artist;
 $('play').textContent=data.playing?'❚❚':'▶';$('play').classList.toggle('playing',!!data.playing);
 if(changed){
   animateTrackElements();
   renderLyrics();
   $('immersiveArt').dataset.trackId=data.id;$('albumArt').dataset.trackId=data.id;
   if(data.art){replaceArtSmooth($('immersiveArt'),data.art);replaceArtSmooth($('albumArt'),data.art);
     const requestedId=data.id;const copy=await window.aura.art(data.art);
     if(copy){const colors=await extractColors(copy);if(lastId===requestedId){albumPalette=colors;currentColors=colors.slice(0,2);setColors();
       // Re-select once after cover art arrives, before the lyric presentation settles.
       adaptiveSelection=libraryTypography(data,colors);
       if(settings.adaptiveFontMode==='hybrid'){
         adaptiveSelection.font=settings.lyricFontCustom?.trim()||settings.lyricFont||'Segoe UI';
         adaptiveSelection.reason+=' · your chosen font family';
       }
       applyTypography();
     }}}
 }
});
let lastLyricStatus='idle';
function updateLyricAvailability(data){
 lastLyricStatus=data.status||(data.lines?.length?'synced':'not_found');
 const labels={loading:'Searching for timed lyrics…',synced:'Synced lyrics loaded',plain:'Untimed lyrics only · visual fallback active',not_found:'No synced lyrics · visual fallback active',error:'Lyrics lookup failed · visual fallback active; Retry available',idle:'Waiting for music'};
 $('lyricFetchStatus').textContent=labels[lastLyricStatus]||labels.idle;
 $('retryLyrics').disabled=lastLyricStatus==='loading';
}
$('retryLyrics').onclick=async()=>{if(!playing)return;updateLyricAvailability({status:'loading'});try{const response=await window.aura.retryLyrics();if(!response?.ok)updateLyricAvailability({status:'error'})}catch{updateLyricAvailability({status:'error'})}};
window.aura.onLyrics(data=>{
 if(data.id!==lastId)return;
 updateLyricAvailability(data);
 lyricData=data;
 lastLine=-2;lyricRenderGeneration++;
 renderLyrics();
});
async function extractColors(src){return new Promise(resolve=>{
 const img=new Image();img.onload=()=>{try{
  const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,96,96);
  const data=ctx.getImageData(0,0,96,96).data;const bins=new Map();
  // Detect predominantly monochrome artwork *before* filtering low-saturation pixels.
  // A tiny coloured logo or compression artefact must not repaint the scene purple.
  let neutral=0,total=0;const luminances=[];
  for(let y=0;y<96;y+=2)for(let x=0;x<96;x+=2){
   const k=(y*96+x)*4,r=data[k],g=data[k+1],b=data[k+2];
   const delta=Math.max(r,g,b)-Math.min(r,g,b);
   const lum=.2126*r+.7152*g+.0722*b;
   luminances.push(lum);total++;
   if(delta<=Math.max(13,lum*.105))neutral++;
  }
  if(neutral/total>=.79){
   luminances.sort((a,b)=>a-b);
   const quantile=q=>luminances[Math.min(luminances.length-1,Math.round(q*(luminances.length-1)))];
   const gray=n=>{const v=Math.max(26,Math.min(235,Math.round(n)));return '#'+[v,v,v].map(x=>x.toString(16).padStart(2,'0')).join('')};
   const mid=quantile(.55);
   resolve([gray(Math.max(95,mid)),gray(Math.max(175,quantile(.86))),gray(Math.max(62,quantile(.25))),gray(Math.max(205,quantile(.97))),gray(Math.max(110,quantile(.68)))]);
   return;
  }

  // Quantize artwork pixels. Population matters more than an isolated bright pixel.
  for(let y=0;y<96;y+=2)for(let x=0;x<96;x+=2){
   const i=(y*96+x)*4,r=data[i],g=data[i+1],b=data[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
   if(max<24||max>247||max-min<13)continue;
   const key=[r,g,b].map(v=>Math.min(7,Math.floor(v/32))).join(',');
   let cell=bins.get(key);if(!cell){cell={r:0,g:0,b:0,n:0};bins.set(key,cell)}cell.r+=r;cell.g+=g;cell.b+=b;cell.n++;
  }
  let clusters=[...bins.values()].filter(c=>c.n>=3).map(c=>{let rgb=[c.r/c.n,c.g/c.n,c.b/c.n];let hsv=rgbToHsv(...rgb);return {rgb,hsv,n:c.n,weight:Math.sqrt(c.n)*(0.65+Math.min(hsv.s,.8))}}).sort((a,b)=>b.weight-a.weight);
  const chosen=[];for(const c of clusters){
   if(chosen.length>=5)break;
   const hueClose=chosen.some(q=>hueDistance(c.hsv.h,q.hsv.h)<16&&Math.abs(c.hsv.v-q.hsv.v)<.22);
   if(!hueClose)chosen.push(c);
  }
  if(!chosen.length){resolve(['#ac81f7','#3dd9d5','#7388ff','#d9b6ff','#6c88ca']);return}
  // Keep the palette cohesive: enforce controlled saturation and sufficient brightness.
  const base=chosen[0].hsv.h;
  let result=chosen.map((c,i)=>{
   const h=c.hsv.h,s=Math.min(.87,Math.max(.40,c.hsv.s)),v=Math.min(.91,Math.max(.57,c.hsv.v));
   return hsvToHex(h,s,v);
  });
  // Fill gaps with coordinated analogous and split-complement accents, not random hues.
  const seed=chosen[0].hsv;for(const offset of [28,-26,52,-52]){
   if(result.length>=5)break;
   result.push(hsvToHex((base+offset+360)%360,Math.min(.68,Math.max(.40,seed.s)),.79));
  }
  resolve(result.slice(0,5));
 }catch{resolve(['#ac81f7','#3dd9d5','#7388ff','#d9b6ff','#6c88ca'])}};
 img.onerror=()=>resolve(['#ac81f7','#3dd9d5','#7388ff','#d9b6ff','#6c88ca']);img.src=src;
})}
function hueDistance(a,b){return Math.min(Math.abs(a-b),360-Math.abs(a-b))}
function rgbToHsv(r,g,b){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=0;if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h=(h*60+360)%360}return{h,s:max?d/max:0,v:max}}
function hsvToHex(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r=0,g=0,b=0;if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else [r,g,b]=[c,0,x];return '#'+[r,g,b].map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('')}
function currentPosition(){if(!playing)return 0;return Math.min(playing.duration||Infinity,playing.progress+(playing.playing?Date.now()-playing.received:0))}
let lastLine=-2;
let renderedWordMode=false;let lastRenderedLyricMode='';
function buildWordLine(div,line,nextTime){
 const tokens=(line.text||'').match(/\S+\s*/g)||[];
 const available=Math.max(900,(nextTime||line.time+3600)-line.time);
 const weights=tokens.map(w=>Math.max(1,w.trim().length));
 const sum=weights.reduce((a,b)=>a+b,0)||1;let units=0;
 for(let i=0;i<tokens.length;i++){
  const node=document.createElement('span');node.className='word-unit';node.textContent=displayLyricText(tokens[i]);
  // Fallback estimation: word duration weighted by characters within known line boundaries.
  node.dataset.start=String(line.time+available*(units/sum));units+=weights[i];
  node.dataset.end=String(line.time+available*(units/sum));div.appendChild(node);
 }
}
function shadeWords(){
 if(!playing||!['word','wordtrail'].includes(settings.lyricMode))return;
 const pos=currentPosition()+Number(settings.lyricOffset||0);
 for(const el of $('lyrics').querySelectorAll('.lyric.active .word-unit')){
  const start=Number(el.dataset.start),end=Number(el.dataset.end);
  el.classList.toggle('word-sung',pos>=end);
  el.classList.toggle('word-current',pos>=start&&pos<end);
 }
}
// Update 18: persistent lyric rows, animated in place. No cloned/ghost lyric stacks.
// Smooth Scroll interpolates the song-clock position continuously into the next line.
const lyricRows=new Map();
let lastLyricModeForStage='';
let lyricStageKey='';
let lyricRenderGeneration=0;
const LYRIC_EASE=x=>x*x*(3-2*x);
const LYRIC_CLAMP=(x,a,b)=>Math.max(a,Math.min(b,x));
function clearLyricStage(){
 const root=$('lyrics');root.classList.remove('lyrics-fallback-active');
 for(const animation of root.getAnimations())animation.cancel();
 for(const row of lyricRows.values())for(const a of row.getAnimations())a.cancel();
 lyricRows.clear();root.replaceChildren();
 root.parentElement.querySelectorAll('.lyrics-ghost').forEach(el=>el.remove());
 lyricStageKey='';
 if(typeof lyricPresentation!=='undefined'){lyricPresentation.dirty=true;lyricPresentation.activeIndex=-999;lyricPresentation.previousFocus=NaN;lyricPresentation.rowSizes.clear();}
}
function createLyricRow(index,lines,wordMode){
 const div=document.createElement('div');
 div.className='lyric lyric-row';
 div.dataset.lineIndex=String(index);
 const line=lines[index];
 if(wordMode && line)buildWordLine(div,line,lines[index+1]?.time);
 else div.textContent=displayLyricText(line?.text||'');
 return div;
}
// Instrumental hold reuses one stable node, not a newly animated lyric on every frame.
function showInstrumentalNote(interval){
 const key='instrumental:'+lastId+':'+interval.start+':'+interval.end;
 if(lyricStageKey===key)return;
 clearLyricStage();lyricStageKey=key;
 const root=$('lyrics');
 const note=document.createElement('div');
 note.className='lyric lyric-row active lyric-instrumental-note';
 note.textContent='♪';
 note.setAttribute('role','img');
 note.setAttribute('aria-label','Instrumental music');
 root.appendChild(note);
}
function showLyricMessage(message,key){
 if(lyricStageKey===key)return;
 clearLyricStage();
 lyricStageKey=key;
 const div=document.createElement('div');
 div.className='lyric lyric-row active lyric-message';
 div.textContent=message;
 $('lyrics').append(div);
}
// Aura 33: no-timed-lyrics presentation, never fake sync or invent lyrics.
function showLyricFallback(status){
 const fallback=['ambient','track','minimal'].includes(settings.lyricFallback)?settings.lyricFallback:'ambient';
 const key='fallback:'+lastId+':'+fallback+':'+status;
 if(lyricStageKey===key)return;
 clearLyricStage();lyricStageKey=key;
 const root=$('lyrics');root.classList.add('lyrics-fallback-active');
 const panel=document.createElement('div');panel.className='lyric-fallback lyric-fallback-'+fallback;
 const halo=document.createElement('div');halo.className='fallback-halo';halo.setAttribute('aria-hidden','true');
 const pulses=document.createElement('div');pulses.className='fallback-pulses';pulses.setAttribute('aria-hidden','true');
 for(let i=0;i<14;i++){
  const bar=document.createElement('span');bar.style.setProperty('--i',String(i));pulses.append(bar);
 }
 panel.append(halo);
 if(fallback==='track'){
  const name=document.createElement('div');name.className='fallback-song';name.textContent=playing?.name||'Your music';panel.append(name);
  const artist=document.createElement('div');artist.className='fallback-artist';artist.textContent=playing?.artist||'';panel.append(artist);
 }else if(fallback==='ambient'){
  const mark=document.createElement('div');mark.className='fallback-mark';mark.textContent='♫';mark.setAttribute('aria-label','Ambient music visual');panel.append(mark);
 }
 panel.append(pulses);root.append(panel);
}
// Update 20: lyric layout is computed only on a line change/resize, never every tick.
const lyricPresentation={height:0,step:82,dirty:true,activeIndex:-999,previousFocus:NaN,previousMode:'',previousRowCount:0,rowSizes:new Map()};
let lyricFrameTimestamp=0;
let lyricLastClockSecond=-1;
let lyricLastProgressWidth=-1;
function ensureLyricGeometry(){
 if(!lyricPresentation.dirty)return;
 const height=Math.max(140,$('lyrics').clientHeight||250);
 lyricPresentation.height=height;
 lyricPresentation.step=LYRIC_CLAMP(height*.30,58,115);
 lyricPresentation.dirty=false;
}
window.addEventListener('resize',()=>{lyricPresentation.dirty=true;lyricPresentation.rowSizes.clear()},{passive:true});
function lyricIndexAt(lines,pos){
 // Fast binary lookup; the timestamp list can be hundreds of lines long.
 let lo=0,hi=lines.length;
 while(lo<hi){const m=(lo+hi)>>>1;if(Number(lines[m].time)<=pos)lo=m+1;else hi=m}
 return lo-1;
}
function renderLyrics(){
 const root=$('lyrics');
 if(!playing){showLyricMessage('Your music. Your atmosphere.','demo');lastLine=-2;return;}
 const lines=Array.isArray(lyricData.lines)?lyricData.lines:[];
 if(!lines.length){const status=lyricData.status||'not_found';showLyricFallback(status);lastLine=-5;return;}
 const mode=settings.lyricMode||'scroll',wordMode=mode==='word'||mode==='wordtrail';
 const pos=currentPosition()+Number(settings.lyricOffset||0);
 // Determine instrumental state BEFORE reconciling the normal lyric stage.
 // Previously the normal key destroyed the note on every frame, causing flicker.
 const instrumental=window.auraInstrumentalAt?.(lines,pos,playing.duration);
 if(instrumental){showInstrumentalNote(instrumental);return;}
 const key=lastId+'|'+mode+'|'+lyricRenderGeneration;
 if(key!==lyricStageKey){clearLyricStage();lyricStageKey=key;lyricPresentation.dirty=true;lyricPresentation.activeIndex=-999;lyricPresentation.previousFocus=NaN;lyricPresentation.rowSizes.clear();}
 const idx=lyricIndexAt(lines,pos);
 const changed=idx!==lyricPresentation.activeIndex;
 const scroll=mode==='scroll';
 const upcoming=idx+1<lines.length?Number(lines[idx+1].time):Infinity;
 const windowMs=LYRIC_CLAMP(Number(settings.lyricFade)||620,200,1800);
 const fraction=scroll&&Number.isFinite(upcoming)?LYRIC_EASE(LYRIC_CLAMP((pos-(upcoming-windowMs))/windowMs,0,1)):0;
 const focus=idx+fraction;
 const center=Math.max(0,idx);
 const desired=new Set();
 // Limit paint and compositor overhead. Five visible rows plus one spare on each side.
 for(let i=Math.max(0,center-3);i<=Math.min(lines.length-1,center+3);i++)desired.add(i);
 if(!lyricRows.size || changed){
  for(const i of desired){if(!lyricRows.has(i)){const row=createLyricRow(i,lines,wordMode);lyricRows.set(i,row);root.append(row);}}
  for(const [i,row] of [...lyricRows]){if(!desired.has(i)){row.remove();lyricRows.delete(i);}}
 }
 ensureLyricGeometry();
 // Measure text only on line changes and resize. Fixed row spacing overlaps wrapped lyrics.
 if(changed || lyricPresentation.rowSizes.size===0 || lyricPresentation.dirty){
   lyricPresentation.rowSizes.clear();
   for(const [i,row] of lyricRows){lyricPresentation.rowSizes.set(i,Math.max(32,row.offsetHeight));}
 }
 const rowHeight=i=>lyricPresentation.rowSizes.get(i)||lyricPresentation.step;
 const gap=Math.max(22,Math.min(46,lyricPresentation.height*.075));
 const distance=(a,b)=>{let sum=0;if(a<b){for(let k=a;k<b;k++)sum+=(rowHeight(k)+rowHeight(k+1))*.5+gap;}else if(a>b){for(let k=b;k<a;k++)sum-=(rowHeight(k)+rowHeight(k+1))*.5+gap;}return sum;};
 const glide=Number.isFinite(upcoming) ? fraction * ((rowHeight(idx)+rowHeight(idx+1))*.5+gap) : 0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const instant=reduced||settings.lyricTransition==='none'||settings.lyricTransition==='instant';
 const transition=instant?0:LYRIC_CLAMP(Number(settings.lyricFade)||620,120,1400);
 const single=['single','cinema','ambient','typewriter'].includes(mode);
 const positionChanged=!Number.isFinite(lyricPresentation.previousFocus)||Math.abs(focus-lyricPresentation.previousFocus)>.0004;
 if(!changed&&!positionChanged&&lyricPresentation.previousMode===mode){shadeWords();return;}
 for(const [i,row] of lyricRows){
  const d=i-focus;
  const abs=Math.abs(d);
  // No CSS blur filter, no per-frame font-weight changes; both cause expensive text repaints.
  const opacity=(single&&i!==idx)?0:LYRIC_CLAMP(1-abs*.43,0,1);
  const scale=1-Math.min(abs,2)*.09;
  const offset=distance(Math.max(0,idx),i)-glide;
  const posStyle=`translate3d(0,calc(-50% + ${offset.toFixed(2)}px),0) scale(${scale.toFixed(3)})`;
  if(row.style.transform!==posStyle)row.style.transform=posStyle;
  const opacityStyle=opacity.toFixed(3);
  if(row.style.opacity!==opacityStyle)row.style.opacity=opacityStyle;
  // Smooth Scroll uses a clock-driven interpolation; all other modes rely on GPU CSS transitions.
  const dur=scroll?'0ms':`${transition}ms`;
  if(row.style.transitionDuration!==dur)row.style.transitionDuration=dur;
  if(changed){
    row.classList.toggle('active',i===idx);
    row.classList.toggle('prev',i<idx);
    row.classList.toggle('next',i>idx);
  }
 }
 lyricPresentation.activeIndex=idx;
 lyricPresentation.previousFocus=focus;
 lyricPresentation.previousMode=mode;
 lastLine=idx;renderedWordMode=wordMode;lastRenderedLyricMode=mode;
 shadeWords();
}
// Timeline scrubbing: preview during drag, commit one Spotify seek on release.
const seekBar=$('seekBar');
let seeking=false,seekPreview=0,seekPointer=null,seekLockUntil=0;
function seekEnabled(){return !demo&&Boolean(playing?.id)&&Number(playing?.duration)>0;}
function showSeekPosition(ms,preview=false){
 if(!playing)return;
 const dur=Math.max(1,Number(playing.duration)||1),pos=Math.max(0,Math.min(dur,Number(ms)||0));
 $('progressFill').style.width=(100*pos/dur).toFixed(3)+'%';
 $('elapsed').textContent=time(pos);$('duration').textContent=time(dur);
 seekBar.setAttribute('aria-valuenow',String(Math.round(100*pos/dur)));
 seekBar.setAttribute('aria-valuetext',time(pos)+' of '+time(dur));
 seekBar.title=preview?'Release to seek to '+time(pos):'Click or drag to seek · '+time(pos);
}
function progressAtPointer(clientX){const rect=seekBar.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(clientX-rect.left)/Math.max(1,rect.width)))*(Number(playing?.duration)||0));}
async function commitSeek(position){if(!seekEnabled())return;
 const target=Math.max(0,Math.min(Number(playing.duration),Math.round(position)));
 const original=playing.progress,originalReceived=playing.received;
 playing.progress=target;playing.received=Date.now();seekLockUntil=Date.now()+1200;
 showSeekPosition(target);
 try{
  const result=await window.aura.seek(target);
  if(!result?.ok){playing.progress=original;playing.received=originalReceived;seekLockUntil=0;toast(result?.error||'Spotify could not seek');}
 }catch(error){playing.progress=original;playing.received=originalReceived;seekLockUntil=0;toast(error.message||'Seek unavailable');}
}
seekBar.addEventListener('pointerdown',event=>{
 if(!seekEnabled()){toast('Connect Spotify and start a track to seek');return;}
 if(event.button!==0)return;
 event.preventDefault();seeking=true;seekPointer=event.pointerId;
 seekBar.classList.add('is-scrubbing');seekBar.focus({preventScroll:true});
 seekPreview=progressAtPointer(event.clientX);showSeekPosition(seekPreview,true);
 seekBar.setPointerCapture?.(event.pointerId);
});
seekBar.addEventListener('pointermove',event=>{
 if(!seeking||seekPointer!==event.pointerId)return;
 seekPreview=progressAtPointer(event.clientX);showSeekPosition(seekPreview,true);
});
function finishSeek(event,commit){
 if(!seeking||seekPointer!==event.pointerId)return;
 if(commit)seekPreview=progressAtPointer(event.clientX);
 seeking=false;seekPointer=null;seekBar.classList.remove('is-scrubbing');
 if(commit)void commitSeek(seekPreview);
}
seekBar.addEventListener('pointerup',event=>finishSeek(event,true));
seekBar.addEventListener('pointercancel',event=>finishSeek(event,false));
seekBar.addEventListener('keydown',event=>{
 if(!seekEnabled())return;
 const step=event.shiftKey?15000:5000;
 const keys=['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'];if(!keys.includes(event.key))return;
 event.preventDefault();event.stopPropagation();
 const current=currentPosition(),dur=Number(playing.duration);
 const next=event.key==='Home'?0:event.key==='End'?dur:current+(event.key==='ArrowRight'||event.key==='PageUp'?1:-1)*(event.key==='PageUp'||event.key==='PageDown'?30000:step);
 void commitSeek(next);
});
function lyricClock(now){
 requestAnimationFrame(lyricClock);
 // The renderer runs at 30 FPS, synchronised with display frames rather than competing timers.
 if(now-lyricFrameTimestamp<32)return;
 lyricFrameTimestamp=now;
 if(!playing)return;
 seekBar.setAttribute('aria-disabled',String(!seekEnabled()));
 if(seeking)return;
 const ms=currentPosition();
 const secs=Math.floor(ms/1000);
 if(secs!==lyricLastClockSecond){lyricLastClockSecond=secs;$('elapsed').textContent=time(ms);$('duration').textContent=time(playing.duration);}
 const progress=playing.duration?Math.min(100,100*ms/playing.duration):0;
 // Avoid unnecessary style writes on the progress bar as well.
 if(Math.abs(progress-lyricLastProgressWidth)>.12){$('progressFill').style.width=progress.toFixed(2)+'%';lyricLastProgressWidth=progress;}
 renderLyrics();
}
requestAnimationFrame(lyricClock);
setInterval(()=>{if(window.auraClockUpdate){window.auraClockUpdate();return;}const date=new Date();const t=date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});$('clockSmall').textContent=t;$('clockLarge').textContent=t;$('immersiveTime').textContent=t;},1000);
// Shared, locally measured audio levels. Ambient fallback only when capture is off.
const audioLevels={bass:0,mids:0,treble:0,overall:0,live:false};
const directAudio={bass:0,mids:0,treble:0,live:false,sampledAt:0};
function smoothLevel(v,old,attack=.24,release=.09){return old+(v-old)*(v>old?attack:release)}
function updateAudioLevels(){
 const f=readAudioFrequency(); const t=performance.now()/1000;
 let bass=0,mids=0,treble=0;
 if(f&&audioCtx){const nyquist=audioCtx.sampleRate/2,binHz=nyquist/f.length;
  const avg=(a,b)=>{let start=Math.max(1,Math.floor(a/binHz)),end=Math.min(f.length,Math.ceil(b/binHz));let sum=0,n=0;for(let i=start;i<end;i++){sum+=f[i]/255;n++}return n?sum/n:0};
  bass=avg(40,180);mids=avg(180,2300);treble=avg(2300,8500);
 }else{
  let e=playing&&!playing.playing?.22:1;
  bass=(.27+.14*Math.sin(t*1.4)**2)*e;
  mids=(.26+.12*Math.sin(t*1.93+.5)**2)*e;
  treble=(.20+.10*Math.sin(t*2.17+.9)**2)*e;
 }
 directAudio.bass=f?bass:0; directAudio.mids=f?mids:0; directAudio.treble=f?treble:0; directAudio.live=!!f; directAudio.sampledAt=f?performance.now():0;
 const gain=(Number(settings.visualSensitivity)||240)/140;
 for(const [k,v] of Object.entries({bass,mids,treble}))audioLevels[k]=smoothLevel(1-Math.exp(-Math.max(0,v)*gain),audioLevels[k],.42,.10);
 audioLevels.overall=(audioLevels.bass*.5+audioLevels.mids*.32+audioLevels.treble*.18);
 audioLevels.live=!!f;
}
function reactiveEnergy(){const m=settings.reactiveMode||'balanced';let a=m==='bass'?audioLevels.bass:m==='full'?Math.max(audioLevels.bass,audioLevels.mids,audioLevels.treble):m==='gentle'?audioLevels.overall*.55:audioLevels.bass*.55+audioLevels.mids*.3+audioLevels.treble*.15;return Math.min(1.5,a*(Number(settings.reactiveStrength)||85)/85)}
window.auraReactive=()=>({bass:audioLevels.bass,mids:audioLevels.mids,treble:audioLevels.treble,overall:audioLevels.overall,energy:reactiveEnergy(),live:audioLevels.live,raw:directAudio.live?{bass:directAudio.bass,mids:directAudio.mids,treble:directAudio.treble}:null,capturedAt:directAudio.sampledAt});
// Update 31: Fullscreen Canvas background renderer removed. It could leave opaque GPU-backed rectangles.
// All background styles now use CSS-generated light fields. The soundscape stays an independent transparent SVG.
apply();window.aura.authState().then(state=>{if(state.connected){$('status').textContent='RECONNECTING TO SPOTIFY';toast('Restoring Spotify connection…')}});

// Update 30: the deprecated Canvas soundscape renderer has been deleted.
// Only soundscape-svg.js draws the right-hand audio scene.
// Prism visualizer: playback-clock-driven ambient animation. This is NOT real audio FFT.
const spectrum=$('spectrum'),sc=spectrum.getContext('2d');let sw=0,sh=0;
function resizeSpectrum(){const box=spectrum.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);sw=spectrum.width=Math.max(1,Math.round(box.width*dpr));sh=spectrum.height=Math.max(1,Math.round(box.height*dpr))}
window.addEventListener('resize',resizeSpectrum);requestAnimationFrame(resizeSpectrum);
let lastSpectFrame=0;
function renderSpectrum(now){requestAnimationFrame(renderSpectrum);if(now-lastSpectFrame<32)return;lastSpectFrame=now;
 updateAudioLevels();window.drawSoundscapeSVG?.(now);if(!sw||!sh)return;sc.clearRect(0,0,sw,sh);if(settings.visualMode==='off')return;
 const pal=paletteForDisplay(),intensity=(settings.visualIntensity||70)/100;
 const t=playing?currentPosition()/1000:now/1000;const energy=playing&&!playing.playing?.22:1;const frequency=readAudioFrequency();const gain=(Number(settings.visualSensitivity)||240)/125;const amplified=f=>1-Math.exp(-Math.pow(Math.max(0,f),.78)*gain);
 if(['glowBands','glassWave','pulseDisc','lightCurtain'].includes(settings.visualMode)){
  const bins=readAudioFrequency(),energy=reactiveEnergy(),w=sw,h=sh;
  sc.save();sc.globalCompositeOperation='screen';
  if(settings.visualMode==='pulseDisc'){
    const r=Math.min(w*.17,h*.29)*(1+energy*.42),cx=w*.5,cy=h*.5;
    for(let i=5;i>=0;i--){const c=pal[i%pal.length];sc.strokeStyle=c;sc.globalAlpha=.07+(5-i)*.07;sc.lineWidth=(2+i*1.8)*(1+energy*.5);sc.shadowBlur=20+i*7;sc.shadowColor=c;sc.beginPath();sc.ellipse(cx,cy,r+i*11,r*.52+i*5,0,0,Math.PI*2);sc.stroke()}
  }else if(settings.visualMode==='lightCurtain'){
    const count=44;for(let i=0;i<count;i++){const k=i/(count-1),sample=bins?bins[Math.min(bins.length-1,Math.floor(k*k*bins.length))]/255:null;const amp=sample===null?(.3+.27*Math.sin(t*1.2+i*.2)**2):Math.pow(sample,.75);const height=h*(.19+amp*.62)*intensity;
      const c=spectrumColor(k,pal);sc.strokeStyle=c;sc.shadowColor=c;sc.shadowBlur=18;sc.globalAlpha=.24+.34*amp;sc.lineWidth=Math.max(3,w/count*.32);sc.beginPath();sc.moveTo(k*w,h*.5-height*.5);sc.lineTo(k*w,h*.5+height*.5);sc.stroke();}
  }else{
    for(let j=0;j<5;j++){const grad=paintGradient(sc,0,0,w,0,pal);sc.strokeStyle=grad;sc.lineWidth=(settings.visualMode==='glowBands'?10:3)+j*3;sc.globalAlpha=.12+j*.065;sc.shadowBlur=14+j*9;sc.shadowColor=pal[j%pal.length];sc.beginPath();
      for(let x=0;x<=w;x+=7){const k=x/w,loc=bins?bins[Math.min(bins.length-1,Math.floor(k*bins.length))]/255:.3+Math.sin(t+k*18)**2*.3;const v=Math.sin(k*Math.PI)*(.3+loc)*intensity;const y=h*.5+Math.sin(k*12+t*.8+j*.35)*h*.26*v;if(x===0)sc.moveTo(x,y);else sc.lineTo(x,y)}sc.stroke();}
  }sc.restore();
 }else if(settings.visualMode==='bars'){
  const count=Math.max(34,Math.min(96,Math.floor(sw/13))),gap=sw/count;
  for(let i=0;i<count;i++){
   const x=(i+.5)*gap,center=Math.abs((i+.5)/count-.5)*2;
   const slow=Math.abs(Math.sin(t*1.7+i*.28)+.52*Math.sin(t*.93+i*.47)+.24*Math.sin(t*2.6-i*.31))/1.8;
   const fft=frequency?frequency[Math.min(frequency.length-1,Math.floor((i/count)**1.35*frequency.length))]/255:null;const level=fft===null?slow:Math.max(.055,amplified(fft));const h=(.07+(1-center*.43)*level*.78)*sh*intensity*(fft===null?energy:1);
   const col=spectrumColor(i/count,pal);
   sc.fillStyle=col;sc.globalAlpha=.68+.27*Math.sin(Math.PI*i/count);sc.shadowColor=col;sc.shadowBlur=12*intensity;
   const barW=Math.max(2,gap*.42);sc.beginPath();sc.roundRect(x-barW/2,sh/2-h/2,barW,h,barW/2);sc.fill();
  }
  sc.shadowBlur=0;sc.globalAlpha=1;
 }else if(settings.visualMode==='wave'){
  for(let layer=0;layer<5;layer++){
   sc.beginPath();sc.lineWidth=Math.max(1,sw/780)*(1.5+layer*.35);sc.strokeStyle=paintGradient(sc,0,0,sw,0,pal);sc.globalAlpha=.73-layer*.09;
   for(let x=0;x<=sw;x+=5){const k=x/sw;const envelope=Math.sin(Math.PI*k)**1.4;
    const fft=frequency?frequency[Math.min(frequency.length-1,Math.floor(k*frequency.length))]/255:null;const amp=fft===null?energy:(.12+amplified(fft));const y=sh/2+Math.sin(k*(13+layer*1.2)+t*(.8+layer*.09)+layer)*sh*.16*intensity*envelope*amp;
    if(x===0)sc.moveTo(x,y);else sc.lineTo(x,y)}sc.stroke();
  }sc.globalAlpha=1;
 }else if(settings.visualMode==='halo'){
  const cx=sw/2,cy=sh/2,r=Math.min(sw*.23,sh*.28);
  for(let i=0;i<180;i++){const a=i/180*Math.PI*2;const v=(.25+.75*Math.abs(Math.sin(i*.17+t*1.12)*Math.sin(i*.071-t*.83)))*intensity*energy;
   const freq=frequency?frequency[Math.min(frequency.length-1,Math.floor(i/180*frequency.length))]/255:null;const r2=r+(freq===null?v:(.12+amplified(freq))*intensity)*sh*.17;sc.strokeStyle=spectrumColor(i/180,pal);sc.lineWidth=2.3;
   sc.globalAlpha=.85;sc.beginPath();sc.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);sc.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);sc.stroke();
  }sc.globalAlpha=1;
 }else if(settings.visualMode==='pillars'){
  const count=50,gap=sw/count,barW=gap*.54;
  for(let i=0;i<count;i++){
   const k=i/count,f=frequency?frequency[Math.min(frequency.length-1,Math.floor(k*k*(frequency.length-1)))]/255:null;
   let v=f===null?.28+.18*Math.sin(t*1.8+i*.17)**2:amplified(f);
   const ht=sh*.83*Math.min(1,v*intensity);let col=spectrumColor(k,pal);
   sc.fillStyle=col;sc.shadowColor=col;sc.shadowBlur=15;sc.globalAlpha=.72;
   sc.beginPath();sc.roundRect(i*gap+gap*.25,sh-ht,barW,ht,barW*.48);sc.fill();
  }sc.shadowBlur=0;sc.globalAlpha=1;
 }else if(settings.visualMode==='orbitals'){
  const cx=sw/2,cy=sh/2,r=Math.min(sw*.27,sh*.34);
  for(let j=0;j<155;j++){const a=j/155*Math.PI*2+t*.09,k=j/155;
   const f=frequency?frequency[Math.floor(k*(frequency.length-1))]/255:null;
   const v=f===null?.25+.22*Math.sin(t+j*.11)**2:amplified(f);
   const dist=r+v*sh*.20*intensity,rad=1.3+v*2.8;
   sc.fillStyle=spectrumColor(k,pal);sc.globalAlpha=.32+v*.6;sc.shadowColor=sc.fillStyle;sc.shadowBlur=11;
   sc.beginPath();sc.arc(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist,rad,0,Math.PI*2);sc.fill();
  }sc.shadowBlur=0;sc.globalAlpha=1;
 }else if(settings.visualMode==='mountains'){
  sc.save();sc.globalCompositeOperation='screen';
  for(let j=0;j<4;j++){
   const grad=sc.createLinearGradient(0,sh*.2,0,sh);grad.addColorStop(0,pal[j%pal.length]+'00');grad.addColorStop(.5,pal[j%pal.length]+'60');grad.addColorStop(1,pal[j%pal.length]+'00');
   sc.beginPath();for(let x=0;x<=sw;x+=5){const k=x/sw;let idx=frequency?Math.min(frequency.length-1,Math.floor(k*frequency.length)):0;
    const v=frequency?amplified(frequency[idx]/255):.35+.16*Math.sin(t+k*10)**2;
    const y=sh*(.42+j*.085)-Math.sin(Math.PI*k)*sh*.30*v*intensity+Math.sin(k*16+t*.65+j)*sh*.042;
    if(x===0)sc.moveTo(x,y);else sc.lineTo(x,y)}sc.lineTo(sw,sh);sc.lineTo(0,sh);sc.closePath();sc.fillStyle=grad;sc.globalAlpha=.36;sc.filter='blur(10px)';sc.fill();
  }sc.restore();
 }else if(settings.visualMode==='ribbon'){
  for(let j=0;j<7;j++){sc.beginPath();sc.strokeStyle=paintGradient(sc,0,0,sw,0,pal);sc.globalAlpha=.47-j*.045;sc.lineWidth=(j+2)*Math.min(2,sw/800);
   for(let x=0;x<=sw;x+=6){let k=x/sw;const f=frequency?frequency[Math.min(frequency.length-1,Math.floor(k*frequency.length))]/255:.5;
    const y=sh/2+Math.sin(k*16+t*.8+j*.36)*sh*(.08+.18*amplified(f))*intensity*Math.sin(Math.PI*k);if(x===0)sc.moveTo(x,y);else sc.lineTo(x,y)}sc.stroke()}sc.globalAlpha=1;
 }
}
requestAnimationFrame(renderSpectrum);

// Optional local Windows system-audio FFT. The app does not save or transmit samples.
let audioStream=null,audioCtx=null,audioSource=null,audioAnalyser=null,audioBuffer=null;
let audioCaptureInProgress=false, audioUserStopped=false, audioClosing=false;
function readAudioFrequency(){if(!audioAnalyser)return null;if(!audioBuffer||audioBuffer.length!==audioAnalyser.frequencyBinCount)audioBuffer=new Uint8Array(audioAnalyser.frequencyBinCount);audioAnalyser.smoothingTimeConstant=Math.min(.95,Math.max(0,(Number(settings.visualSmooth)||72)/100));audioAnalyser.getByteFrequencyData(audioBuffer);return audioBuffer}
function setAudioStatus(message){$('audioStatus').textContent=message}
function stopAudio(userRequested=false){
 if(userRequested)audioUserStopped=true;
 const source=audioSource, stream=audioStream, ctx=audioCtx;
 audioSource=null; audioStream=null; audioCtx=null; audioAnalyser=null; audioBuffer=null;
 try{source?.disconnect()}catch{}
 try{stream?.getTracks().forEach(track=>track.stop())}catch{}
 if(ctx)ctx.close().catch(()=>{});
 $('audioCapture').textContent='Enable system audio';
 setAudioStatus(userRequested?'Monitoring stopped manually. Press Enable system audio to resume.':'Audio monitoring off — ambient motion is active.');
}
async function startAudio(automatic=false){
 if(audioCaptureInProgress||audioAnalyser||audioClosing||audioUserStopped&&automatic)return;
 audioCaptureInProgress=true;
 $('audioCapture').disabled=true;
 setAudioStatus(automatic?'Starting live Windows audio monitoring automatically…':'Requesting Windows system audio…');
 let stream=null, context=null;
 try{
  // Electron's main process supplies the screen source and loopback audio.
  // Some Chromium versions still require a user gesture; in that case leave the manual button available.
  stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
  if(!stream.getAudioTracks().length)throw new Error('Windows did not provide an audio track');
  context=new AudioContext();
  if(context.state==='suspended')await context.resume();
  const source=context.createMediaStreamSource(stream);
  const analyser=context.createAnalyser();
  analyser.fftSize=2048; analyser.smoothingTimeConstant=.83;
  source.connect(analyser); // Analyse only; never route captured sound back to speakers.
  audioStream=stream; audioCtx=context; audioSource=source; audioAnalyser=analyser;
  stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{if(audioStream===stream)stopAudio(false)},{once:true}));
  $('audioCapture').textContent='Live spectrum enabled';
  audioUserStopped=false;
  setAudioStatus('LIVE • Windows system audio is being analysed locally for the visualiser, borders and backgrounds.');
 }catch(err){
  try{stream?.getTracks().forEach(track=>track.stop())}catch{}
  if(context)context.close().catch(()=>{});
  const message=err?.message||err?.name||'Capture unavailable';
  setAudioStatus((automatic?'Automatic start unavailable: ':'Audio capture unavailable: ')+message+'. Click Enable system audio to start manually. Ambient visuals remain active.');
 }finally{audioCaptureInProgress=false;$('audioCapture').disabled=false}
}
$('audioCapture').onclick=()=>{audioUserStopped=false;startAudio(false)};
$('audioStop').onclick=()=>stopAudio(true);
$('autoAudioCapture').addEventListener('change',e=>{
 // Settings are saved by Aura's existing checkbox listener.
 if(e.target.checked){audioUserStopped=false;startAudio(true)}
});
window.addEventListener('beforeunload',()=>{audioClosing=true;stopAudio(false)});
// A small delay allows Electron's display-media request handler to initialise.
// If Windows rejects a non-gesture capture request, the manual control remains usable.
if(settings.autoAudioCapture){setTimeout(()=>startAudio(true),1100)}
// Read-only UI state used by the isolated, perimeter-safe canvas effect engine.
window.auraBorderSettings=()=>({borderStyle:settings.borderStyle,borderSpeed:settings.borderSpeed,borderWidth:settings.borderWidth,borderDirection:settings.borderDirection,edgeSoftness:settings.edgeSoftness,outlineVisibility:settings.outlineVisibility,glow:settings.glow,reactiveStrength:settings.reactiveStrength,reactiveMode:settings.reactiveMode});

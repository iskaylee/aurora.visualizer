// Aura Update 40 — global searchable settings and task-focused navigation.
(()=>{
'use strict';
const panel=document.getElementById('panel');
const scroll=panel?.querySelector('.scroll');if(!scroll)return;

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function panelBounds(){return {m:12,maxX:window.innerWidth-panel.offsetWidth-12,maxY:window.innerHeight-panel.offsetHeight-12}}
function setDockedPosition(){panel.classList.remove('is-floating');panel.style.left='';panel.style.top='';panel.style.right='22px';panel.style.bottom='';panel.style.transform=panel.classList.contains('open')?'translateX(0)':'translateX(calc(100% + 40px))';try{localStorage.removeItem('aura-panel-position-v1')}catch{}}
function restorePanelPosition(){try{const saved=JSON.parse(localStorage.getItem('aura-panel-position-v1')||'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){const b=panelBounds();panel.classList.add('is-floating');panel.style.right='auto';panel.style.left=clamp(saved.x,b.m,b.maxX)+'px';panel.style.top=clamp(saved.y,b.m,b.maxY)+'px';if(panel.classList.contains('open'))panel.style.transform='translateX(0)';}}catch{}}
function storePanelPosition(){if(!panel.classList.contains('is-floating'))return;try{localStorage.setItem('aura-panel-position-v1',JSON.stringify({x:parseFloat(panel.style.left)||panel.offsetLeft,y:parseFloat(panel.style.top)||panel.offsetTop}))}catch{}}
function makePanelMovable(){const handle=panel.querySelector('.panel-head');const dock=document.getElementById('dockPanel');if(!handle)return;dock?.addEventListener('click',setDockedPosition);handle.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;setDockedPosition()});let drag=null;
 handle.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,input,select,textarea,label,a'))return;const rect=panel.getBoundingClientRect();drag={id:e.pointerId,dx:e.clientX-rect.left,dy:e.clientY-rect.top};panel.classList.add('is-floating','is-dragging','open');panel.style.right='auto';panel.style.left=rect.left+'px';panel.style.top=rect.top+'px';panel.style.bottom='auto';panel.style.transform='translateX(0)';handle.setPointerCapture?.(e.pointerId)});
 handle.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const b=panelBounds();panel.style.left=clamp(e.clientX-drag.dx,b.m,b.maxX)+'px';panel.style.top=clamp(e.clientY-drag.dy,b.m,b.maxY)+'px';});
 const finish=e=>{if(!drag||e.pointerId!==drag.id)return;panel.classList.remove('is-dragging');storePanelPosition();drag=null;};
 handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);
 window.addEventListener('resize',()=>{if(panel.classList.contains('is-floating')){const b=panelBounds();panel.style.left=clamp(parseFloat(panel.style.left)||22,b.m,b.maxX)+'px';panel.style.top=clamp(parseFloat(panel.style.top)||22,b.m,b.maxY)+'px';storePanelPosition();}});
 restorePanelPosition();
}
const fields=Array.from(scroll.children).filter(x=>x.classList.contains('field'));
const defs=[
 {id:'home',name:'Overview',glyph:'⌂',hint:'Jump to your most-used controls',groups:[]},
 {id:'music',name:'Music',glyph:'♫',hint:'Connect Spotify, search and manage playback',groups:[['Spotify',['connect']],['Playlists & radio',['auraMusicLibraryField']],['Find music',['songSearch']]]},
 {id:'scenes',name:'Scenes',glyph:'▣',hint:'Choose how Aura fills your display',groups:[['Scene layout',['scene','artMode']],['Visibility',['clockEnabled','artEnabled']],['Clock appearance',['auraClockFormat']],['Screen pet',['auraPetEnabled']]]},
 {id:'lyrics',name:'Lyrics',glyph:'Aa',hint:'Typography, expression and synchronisation',groups:[['Lyric style & expression',['lyricMode','lyricTransition']],['Font library',['fontLibraryField']],['Fonts & adaptive typography',['adaptiveFontMode','lyricFont']],['Timing & availability',['lyricOffset','retryLyrics','lyricFallback']],['Display filter',['censorFWord']]]},
 {id:'audio',name:'Audio',glyph:'≋',hint:'Live audio capture and music-driven visualisers',groups:[['Windows sound capture',['audioCapture']],['Main visualiser',['visualMode','visualIntensity','visualSensitivity','visualSmooth','reactiveMode']],['Sound environment',['soundscapeMode','soundscapeModeControls']],['Audio impact',['impactPreset']],['Soundscape detail',['soundscapeDensity','soundscapeActivity','soundscapeGlow','soundscapeSensitivity']]]},
 {id:'lighting',name:'Lighting',glyph:'✦',hint:'Colours, glow, borders and atmosphere',groups:[['Album palette',['colorModes','primary','secondary','paletteSwatches']],['Border style & motion',['borderStyle','glow','edgeSoftness','outlineVisibility','borderSpeed','borderWidth','borderDirection']],['Background atmosphere',['backgroundGlow','effect']]]},
 {id:'general',name:'General',glyph:'⚙',hint:'Presets, privacy and preferences',groups:[['Password display mode',['auraDisplayLockField']],['Save & restore',['savePreset']]]}
];
const owned=new Set();const findField=id=>document.getElementById(id)?.closest('.field');
const tabRow=document.createElement('nav');tabRow.className='studio-tabs studio-nav';tabRow.setAttribute('role','tablist');tabRow.setAttribute('aria-label','Scene Studio categories');
const panes=new Map(),buttons=new Map(),groupData=[];
const fragment=document.createDocumentFragment();
for(const def of defs){
 const btn=document.createElement('button');btn.type='button';btn.className='studio-tab';btn.id='studio-tab-'+def.id;btn.setAttribute('role','tab');
 const symbol=document.createElement('span');symbol.className='studio-tab-symbol';symbol.textContent=def.glyph;
 const name=document.createElement('span');name.textContent=def.name;btn.append(symbol,name);tabRow.append(btn);buttons.set(def.id,btn);
 const pane=document.createElement('section');pane.className='studio-section';pane.id='studio-section-'+def.id;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',btn.id);btn.setAttribute('aria-controls',pane.id);
 const head=document.createElement('div');head.className='studio-section-head';head.innerHTML='<h3></h3><p></p>';head.querySelector('h3').textContent=def.name;head.querySelector('p').textContent=def.hint;pane.append(head);
 for(const [title,ids] of def.groups){
  const group=document.createElement('details');group.className='studio-accordion';group.dataset.group=title;
  const summary=document.createElement('summary');const titleEl=document.createElement('span');titleEl.className='studio-accordion-label';titleEl.textContent=title;summary.append(titleEl);
  const body=document.createElement('div');body.className='studio-accordion-body';
  for(const id of ids){const field=findField(id);if(field&&!owned.has(field)){body.append(field);owned.add(field)}}
  if(!body.children.length)continue;
  group.append(summary,body);pane.append(group);groupData.push({group,section:def.id,title,fields:Array.from(body.children)});
 }
 panes.set(def.id,pane);fragment.append(pane);
}
const extras=fields.filter(f=>!owned.has(f));
if(extras.length){const details=document.createElement('details');details.className='studio-accordion';details.dataset.group='Additional settings';
const sum=document.createElement('summary');const s=document.createElement('span');s.className='studio-accordion-label';s.textContent='Additional settings';sum.append(s);const body=document.createElement('div');body.className='studio-accordion-body';extras.forEach(x=>body.append(x));details.append(sum,body);panes.get('general').append(details);groupData.push({group:details,section:'general',title:'Additional settings',fields:extras});}
scroll.replaceChildren(fragment);
// Search and category navigation remain outside the scrolling content.
const toolbar=document.createElement('div');toolbar.className='studio-toolbar';
const search=document.createElement('input');search.type='search';search.id='studioSearch';search.placeholder='Search any setting…';search.setAttribute('aria-label','Search all settings');search.autocomplete='off';
const clear=document.createElement('button');clear.type='button';clear.className='studio-search-clear';clear.textContent='×';clear.title='Clear search';clear.onclick=()=>{search.value='';search.dispatchEvent(new Event('input'));search.focus()};
const searchwrap=document.createElement('div');searchwrap.className='studio-search-wrap';searchwrap.append(search,clear);
const resultInfo=document.createElement('p');resultInfo.className='studio-search-count';resultInfo.setAttribute('role','status');
toolbar.append(searchwrap,resultInfo);
const head=panel.querySelector('.panel-head');head.after(toolbar,tabRow);
let active='home';try{active=localStorage.getItem('aura-studio-active-tab')||'home'}catch{}
if(!panes.has(active))active='home';
const memoryKey='aura-studio-open-groups';let expanded={};try{expanded=JSON.parse(localStorage.getItem(memoryKey)||'{}')||{}}catch{}
for(const data of groupData){data.group.open=expanded[data.section+'|'+data.title]??false;data.group.addEventListener('toggle',()=>{if(search.value.trim())return;expanded[data.section+'|'+data.title]=data.group.open;try{localStorage.setItem(memoryKey,JSON.stringify(expanded))}catch{}})}
// Reveal just the essential group on first visit, keeping advanced controls tucked away.
for(const section of ['music','scenes','lyrics','audio','lighting']){const g=groupData.find(x=>x.section===section);if(g && !(g.section+'|'+g.title in expanded))g.group.open=true;}
const home=panes.get('home');const quick=document.createElement('div');quick.className='studio-quick';
const links=[['Scene layout','scenes','scene'],['Clock appearance','scenes','auraClockFormat'],['Screen pet','scenes','auraPetEnabled'],['Lyric style','lyrics','lyricMode'],['Font Library','lyrics','fontLibraryField'],['Adaptive fonts','lyrics','adaptiveFontMode'],['Live audio capture','audio','audioCapture'],['Sound environment','audio','soundscapeMode'],['Border lighting','lighting','borderStyle'],['Your playlists','music','auraMusicLibraryField'],['Spotify search','music','songSearch'],['Saved presets','general','savePreset']];
for(const [label,section,id] of links){const btn=document.createElement('button');btn.type='button';btn.className='studio-quick-link';btn.innerHTML='<span></span><b>›</b>';btn.firstChild.textContent=label;btn.onclick=()=>{search.value='';filter('');activate(section);const field=findField(id);if(field){const group=field.closest('details');if(group)group.open=true;requestAnimationFrame(()=>field.scrollIntoView({block:'center',behavior:'smooth'}))}};quick.append(btn)}
const quickHead=document.createElement('p');quickHead.className='studio-quick-title';quickHead.textContent='QUICK ACCESS';home.append(quickHead,quick);
const tip=document.createElement('p');tip.className='studio-home-tip';tip.textContent='Choose a category above, or search every setting at once. Advanced controls stay collapsed until you need them.';home.append(tip);
function activate(id,focus=false){if(!panes.has(id))id='home';active=id;
 for(const [name,pane] of panes){const shown=name===id;pane.hidden=!shown;const btn=buttons.get(name);btn.classList.toggle('is-active',shown);btn.setAttribute('aria-selected',String(shown));btn.tabIndex=shown?0:-1;}
 scroll.scrollTop=0;resultInfo.textContent='';if(focus)buttons.get(id).focus();try{localStorage.setItem('aura-studio-active-tab',id)}catch{}
}
const ids=defs.map(x=>x.id);
for(const [id,btn] of buttons){btn.onclick=()=>{if(search.value){search.value='';filter('')}activate(id)};
btn.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const at=ids.indexOf(id);const pos=e.key==='Home'?0:e.key==='End'?ids.length-1:(at+(e.key==='ArrowRight'?1:-1)+ids.length)%ids.length;buttons.get(ids[pos]).click();buttons.get(ids[pos]).focus()};}
function searchableText(field){const labels=[...field.querySelectorAll('label,summary,.hint,option')].map(x=>x.textContent).join(' ');return (labels+' '+field.textContent).toLowerCase()}
function filter(value){const q=value.trim().toLowerCase();tabRow.classList.toggle('studio-nav-searching',Boolean(q));
 if(!q){for(const d of groupData){d.group.hidden=false;d.fields.forEach(f=>f.hidden=false);d.group.open=expanded[d.section+'|'+d.title]??(['music','scenes','lyrics','audio','lighting'].includes(d.section)&&groupData.find(x=>x.section===d.section)===d)}activate(active);return;}
 let count=0;
 for(const [name,pane] of panes)pane.hidden=name==='home';
 for(const d of groupData){let found=0;const groupMatch=d.title.toLowerCase().includes(q)||defs.find(x=>x.id===d.section)?.name.toLowerCase().includes(q);
 for(const f of d.fields){const matches=groupMatch||searchableText(f).includes(q);f.hidden=!matches;if(matches){found++;count++}}
 d.group.hidden=!found;d.group.open=Boolean(found);}
 for(const [name,pane] of panes){if(name==='home')continue;const any=groupData.some(d=>d.section===name&&!d.group.hidden);pane.hidden=!any;}
 resultInfo.textContent=count?`${count} matching settings`:'No matching settings. Try “lyrics”, “bass” or “glow”.';scroll.scrollTop=0;
}
search.addEventListener('input',()=>filter(search.value));
search.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();clear.click()}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();panel.classList.add('open');search.focus();search.select()}});
makePanelMovable();
activate(active);
})();

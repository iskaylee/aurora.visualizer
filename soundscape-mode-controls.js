// Aura 35 — independent sound-environment profiles, no external dependencies.
(()=>{
'use strict';
const root=document.getElementById('soundscapeModeControls');
const selector=document.getElementById('soundscapeMode');
if(!root||!selector)return;
const modes={
 impactTrails:{name:'Impact Trails',options:[['intensity','Bass punch',0,300,155],['height','Wave expansion',20,240,125],['smooth','Curve softness',0,100,85],['spacing','Layer separation',20,200,95],['speed','Flow speed',20,220,95],['glow','Trail glow',0,200,115],['accent','Treble shimmer',0,250,65],['rest','Resting size',35,160,90],['hit','Bass hit expansion',0,350,175],['attack','Hit attack',10,100,90],['recovery','Recovery speed',10,100,65]]},
 trails:{name:'Luminous Trails',options:[['height','Wave height',20,220,90],['spacing','Layer spacing',20,200,100],['speed','Flow speed',20,220,95],['glow','Soft light',0,200,90]]},
 shockwave:{name:'Bass Shockwaves',options:[['intensity','Bass impact',0,300,165],['height','Ripple radius',20,240,125],['speed','Expansion speed',20,220,95],['glow','Edge bloom',0,200,110]]},
 beatBurst:{name:'Beat Burst',options:[['intensity','Burst impact',0,300,180],['height','Burst reach',20,240,115],['spacing','Particle spread',20,200,105],['glow','Spark brightness',0,200,130]]},
 particles:{name:'Particle Cloud',options:[['spacing','Cloud density',20,200,100],['speed','Drift speed',20,220,75],['height','Particle travel',20,240,100],['glow','Particle glow',0,200,115]]},
 ripples:{name:'Glass Ripples',options:[['height','Ripple width',20,240,110],['speed','Propagation speed',20,220,90],['smooth','Fade softness',0,100,80],['glow','Glass reflection',0,200,85]]},
 orbitField:{name:'Orbit Field',options:[['height','Orbit size',20,240,120],['speed','Orbit speed',20,220,100],['spacing','Orbit spacing',20,200,110],['glow','Orbital glow',0,200,100]]},
 starfield:{name:'Reactive Starfield',options:[['spacing','Star density',20,200,120],['speed','Drift speed',20,220,70],['accent','High frequency twinkle',0,250,140],['glow','Star brightness',0,200,120]]},
 prismThreads:{name:'Prism Threads',options:[['height','Thread movement',20,240,85],['spacing','Thread distance',20,200,115],['speed','Flow speed',20,220,90],['glow','Light blending',0,200,115]]},
 bloom:{name:'Reactive Bloom',options:[['intensity','Music response',0,300,125],['height','Bloom radius',20,240,130],['speed','Drift speed',20,220,70],['glow','Bloom luminosity',0,200,125]]},
 veil:{name:'Aurora Veil',options:[['height','Veil breadth',20,240,120],['smooth','Softness',0,100,95],['speed','Drift speed',20,220,65],['glow','Atmospheric light',0,200,110]]},
 curtain:{name:'Light Columns',options:[['intensity','Audio response',0,300,140],['height','Column height',20,240,120],['spacing','Column spacing',20,200,90],['glow','Column bloom',0,200,110]]},
 nebula:{name:'Nebula Drift',options:[['height','Cloud radius',20,240,145],['speed','Drift speed',20,220,60],['smooth','Feathering',0,100,85],['glow','Nebula glow',0,200,125]]},
 clock:{name:'Quiet Clock',options:[['glow','Clock atmosphere',0,200,50]]},
 off:{name:'Hidden',options:[]}
};
const basePresets={
 calm:{intensity:70,height:75,smooth:95,spacing:105,speed:60,glow:65,accent:60},
 balanced:{intensity:120,height:110,smooth:85,spacing:100,speed:100,glow:100,accent:100},
 dynamic:{intensity:190,height:145,smooth:70,spacing:110,speed:125,glow:135,accent:150},
 cinematic:{intensity:150,height:130,smooth:95,spacing:125,speed:72,glow:150,accent:75}
};
function ensure(){if(!settings.modeSettings||typeof settings.modeSettings!=='object'||Array.isArray(settings.modeSettings))settings.modeSettings={}}
function mode(){return selector.value==='sculpture'?'trails':selector.value}
function getConfig(){const m=mode();return modes[m]||modes.trails}
function profile(){ensure();const m=mode(),c=getConfig();return settings.modeSettings[m]||Object.fromEntries(c.options.map(([id,,, ,v])=>[id,v]))}
function save(obj){ensure();settings.modeSettings[mode()]={...obj};localStorage.setItem('aura-settings',JSON.stringify(settings))}
function show(){const m=mode(),cfg=getConfig();root.replaceChildren();
 if(!cfg.options.length){const note=document.createElement('p');note.className='hint';note.textContent='This style needs no effect controls.';root.append(note);return}
 const label=document.createElement('label');label.textContent=cfg.name.toUpperCase()+' PRESET';label.className='mode-control-label';root.append(label);
 const preset=document.createElement('select');preset.className='mode-preset';preset.setAttribute('aria-label',cfg.name+' preset');
 for(const [key,title] of [['custom','Custom'],['calm','Calm'],['balanced','Balanced'],['dynamic','Dynamic'],['cinematic','Cinematic']]){const opt=document.createElement('option');opt.value=key;opt.textContent=title;preset.append(opt)}
 preset.value='custom';root.append(preset);
 preset.addEventListener('change',()=>{if(preset.value==='custom')return;const current=profile();const values={...current};for(const [key,,min,max] of cfg.options){values[key]=Math.min(max,Math.max(min,basePresets[preset.value][key]??current[key]??100))}save(values);show()});
 const p=profile();for(const [key,title,min,max,def] of cfg.options){const wrapper=document.createElement('div');wrapper.className='mode-control';const row=document.createElement('div');row.className='labelrow';const text=document.createElement('label');const id='mode-'+m+'-'+key;text.htmlFor=id;text.textContent=title;const readout=document.createElement('span');readout.textContent=(p[key]??def)+'%';row.append(text,readout);const input=document.createElement('input');input.type='range';input.id=id;input.min=String(min);input.max=String(max);input.step='5';input.value=String(p[key]??def);input.addEventListener('input',()=>{const v=Number(input.value);readout.textContent=v+'%';const values={...profile(),[key]:v};save(values);preset.value='custom'});wrapper.append(row,input);root.append(wrapper)}
 const reset=document.createElement('button');reset.type='button';reset.className='mode-reset';reset.textContent='Reset this mode';reset.onclick=()=>{ensure();delete settings.modeSettings[m];localStorage.setItem('aura-settings',JSON.stringify(settings));show()};root.append(reset)
}
selector.addEventListener('change',show);
document.getElementById('loadPreset')?.addEventListener('click',()=>queueMicrotask(show));
window.auraModeProfile=(m)=>{const name=m==='sculpture'?'trails':m,c=modes[name]||modes.trails;ensure();return {...Object.fromEntries(c.options.map(([id,,, ,v])=>[id,v])),...(settings.modeSettings[name]||{})}};
show();
})();

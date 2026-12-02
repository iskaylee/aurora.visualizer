(()=>{'use strict';
const CLIENT_ID='6464736a0ecf43eab840d3d4246a5bd0', REDIRECT='https://iskaylee.github.io/aurora.visualizer/', SCOPES='user-read-currently-playing user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative';
let accessToken,refreshToken=sessionStorage.getItem('aurora.refresh'),expiry=0,lastTrackId='',pollBusy=false,pollQueued=false,spotifyBackoffUntil=0,manual=false;
const callbacks={}, handlers={};const ipcMain={handle:(k,f)=>handlers[k]=(...a)=>f(null,...a)};
const notify=(k,v)=>(callbacks[k]||[]).forEach(f=>f(v));const on=(k,f)=>(callbacks[k]??=[]).push(f);
const saveAuth=()=>sessionStorage.setItem('aurora.refresh',refreshToken);
const requestPlayerPoll=(delay=0)=>setTimeout(poll,delay);
const shell={openExternal:async url=>window.open(url,'_blank','noopener,noreferrer')};
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function beginAuth(){const verifier=b64(crypto.getRandomValues(new Uint8Array(48))),state=b64(crypto.getRandomValues(new Uint8Array(24)));sessionStorage.setItem('aurora.pkce',JSON.stringify({verifier,state}));const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:CLIENT_ID,response_type:'code',redirect_uri:REDIRECT,scope:SCOPES,state,code_challenge_method:'S256',code_challenge:challenge}));}
async function tokenRequest(data){const res=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data)});const body=await res.json();if(!res.ok)throw new Error(body.error_description||body.error||'Spotify authentication failed');accessToken=body.access_token;expiry=Date.now()+(body.expires_in||3600)*1000;if(body.refresh_token){refreshToken=body.refresh_token;saveAuth()}return body;}
async function ensureAccess(){if(accessToken&&Date.now()<expiry-60000)return accessToken;if(!refreshToken)throw new Error('Not connected');await tokenRequest({grant_type:'refresh_token',refresh_token:refreshToken,client_id:CLIENT_ID});return accessToken;}
async function api(endpoint,method='GET',body){
  const token=await ensureAccess();
  const res=await fetch('https://api.spotify.com/v1'+endpoint,{
    method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined
  });
  // Spotify's player controls return 204 No Content; some endpoints also
  // return an empty 200/202. Never attempt JSON.parse on an empty body.
  const raw=await res.text();
  if(res.status===429){
    const seconds=Number(res.headers.get('retry-after')||5);
    const err=new Error('Spotify rate limit; trying again shortly');
    err.retryAfter=Math.min(120,Math.max(1,seconds));throw err;
  }
  if(!res.ok){
    let message=raw.slice(0,180);
    try{const parsed=JSON.parse(raw);message=parsed.error?.message||parsed.error_description||message;}catch{}
    const detail=res.status===403&&/restriction violated/i.test(message)
      ?'Spotify blocked that playback action on the active device. Try switching to This Computer in Spotify; some device or account restrictions cannot be bypassed.'
      :'Spotify API '+res.status+': '+message;
    throw new Error(detail);
  }
  if(!raw.trim())return null;
  try{return JSON.parse(raw)}catch{
    // Successful responses need not always be JSON. For control endpoints,
    // a non-JSON response is not a playback failure.
    if(method!=='GET')return null;
    throw new Error('Spotify returned an unexpected response while reading playback.');
  }
}
// Lyrics recovery: never permanently suppress lookups for a track after one failed request.
let currentTrack=null;
let lyricFetchSerial=0;
let lyricRetryTimer=null;
const lyricCache=new Map();
function cancelLyricRetry(){ if(lyricRetryTimer){clearTimeout(lyricRetryTimer);lyricRetryTimer=null;} }
function trackSignature(t){return [t.id,t.name,t.artist,t.album].join('|');}
function emitLyrics(t,result){
 if(!currentTrack||currentTrack.id!==t.id)return;
 notify('lyrics',{id:t.id,...result});
}
async function loadLyrics(t,{manual=false}={}){
 if(!t?.id)return;
 cancelLyricRetry();
 const serial=++lyricFetchSerial;
 const key=trackSignature(t);
 if(!manual && lyricCache.has(key)){
   emitLyrics(t,lyricCache.get(key));return;
 }
 emitLyrics(t,{lines:[],plain:'',status:'loading',source:'LRCLIB'});
 try{
   const result=await getLyrics(t);
   if(serial!==lyricFetchSerial||currentTrack?.id!==t.id)return;
   lyricCache.set(key,result);
   if(lyricCache.size>80)lyricCache.delete(lyricCache.keys().next().value);
   emitLyrics(t,result);
   if(result.status==='not_found'&&!manual){
     lyricRetryTimer=setTimeout(()=>{if(currentTrack?.id===t.id)loadLyrics(t,{manual:true})},18000);
   }
 }catch(e){
   if(serial!==lyricFetchSerial||currentTrack?.id!==t.id)return;
   emitLyrics(t,{lines:[],plain:'',status:'error',detail:'Lyrics provider is temporarily unreachable',source:'LRCLIB'});
   if(!manual){lyricRetryTimer=setTimeout(()=>{if(currentTrack?.id===t.id)loadLyrics(t,{manual:true})},12000);}
 }
}
async function poll(){
 if(manual||Date.now()<spotifyBackoffUntil || (!accessToken&&!refreshToken))return;
 if(pollBusy){pollQueued=true;return;}
 pollBusy=true;
 try{
  const p=await api('/me/player');
  if(!p||!p.item){notify('player',{playing:false,connected:true,empty:true});return;}
  const item=p.item;
  const t={id:item.id||'',name:item.name||'',artist:(item.artists||[]).map(a=>a.name).join(', '),album:item.album?.name||'',art:item.album?.images?.[0]?.url||'',duration:item.duration_ms||0,progress:p.progress_ms||0,playing:!!p.is_playing,device:p.device?.name||'',type:item.type||'track'};
  // The renderer owns the fades: publish the new track as soon as Spotify confirms it.
  notify('player',{connected:true,...t});
  if(t.id&&t.id!==lastTrackId){lastTrackId=t.id;currentTrack=t;void loadLyrics(t);}
 }catch(e){
  notify('status',e.message);
  if(e.retryAfter){spotifyBackoffUntil=Date.now()+e.retryAfter*1000;pollQueued=false;}
 }finally{
  pollBusy=false;
  // A skip fired during a request: pick up the latest player state immediately.
  if(pollQueued){pollQueued=false;requestPlayerPoll(120);}
 }
}
const lyricClean=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/\([^)]*(?:feat|ft\.|remaster|version|edit|explicit|live)[^)]*\)/gi,'').replace(/\[[^\]]*\]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
async function lyricLookup(params){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),6500);
 try{
  const res=await fetch('https://lrclib.net/api/search?'+new URLSearchParams(params),{signal:controller.signal});
  if(!res.ok)throw new Error('LRCLIB HTTP '+res.status);
  const body=await res.json();return Array.isArray(body)?body:[];
 }finally{clearTimeout(timer)}
}
async function getLyrics(t){
 const artist=t.artist.split(',')[0].trim();
 const title=t.name.replace(/\s*\((?:feat\.|ft\.).*?\)/ig,'').trim();
 const variants=[{track_name:t.name,artist_name:artist,album_name:t.album},{track_name:title,artist_name:artist},{q:title+' '+artist}];
 const unique=new Set();let all=[],hadSuccess=false;
 for(const v of variants){
  try{const found=await lyricLookup(v);hadSuccess=true;
   for(const row of found){const key=row.id||row.trackName+'-'+row.artistName;if(!unique.has(key)){unique.add(key);all.push(row);}}
   if(all.some(row=>parseLrc(row.syncedLyrics||'').length>=3))break;
  }catch(e){if(e.name!=='AbortError'&&!hadSuccess)continue;}
 }
 if(!hadSuccess)throw new Error('Lyrics lookup failed');
 const titleN=lyricClean(t.name),artistN=lyricClean(artist);
 const score=row=>{
  const tn=lyricClean(row.trackName),an=lyricClean(row.artistName);
  let v=0;
  if(tn===titleN)v+=100;else if(tn.includes(titleN)||titleN.includes(tn))v+=45;
  if(an===artistN)v+=55;else if(an.includes(artistN)||artistN.includes(an))v+=25;
  if(parseLrc(row.syncedLyrics||'').length>=3)v+=30;
  if(t.duration&&row.duration)v-=Math.min(55,Math.abs(Math.round(t.duration/1000)-Number(row.duration))*.8);
  return v;
 };
 all.sort((a,b)=>score(b)-score(a));
 // Do not display unrelated lyrics merely because the provider returned fuzzy matches.
 const best=all.find(row=>score(row)>=65 && parseLrc(row.syncedLyrics||'').length>=3)
  || all.find(row=>score(row)>=65 && row.plainLyrics);
 if(!best)return {lines:[],plain:'',status:'not_found',source:'LRCLIB'};
 const lines=parseLrc(best.syncedLyrics||'');
 return {lines,plain:best.plainLyrics||'',status:lines.length?'synced':'plain',source:'LRCLIB'};
}
function parseLrc(text){const out=[];for(const line of text.split(/\r?\n/)){const matches=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];const words=line.replace(/\[\d+:\d+(?:\.\d+)?\]/g,'').trim();for(const m of matches){if(words)out.push({time:(Number(m[1])*60+Number(m[2]))*1000,text:words})}}return out.sort((a,b)=>a.time-b.time)}
ipcMain.handle('seek',async(_,position)=>{
 try{
  const ms=Number(position);
  if(!Number.isFinite(ms)||ms<0)return {ok:false,error:'Invalid seek position'};
  const current=await api('/me/player');
  if(!current?.item)return {ok:false,error:'Start a Spotify track before seeking'};
  const duration=Math.max(0,Number(current.item.duration_ms)||0);
  const safe=Math.max(0,Math.min(Math.floor(ms),duration>0?duration:86400000));
  await api('/me/player/seek?position_ms='+safe,'PUT');
  requestPlayerPoll(180);requestPlayerPoll(820);
  return {ok:true,position:safe};
 }catch(error){return {ok:false,error:error.message||'Spotify could not seek'};}
});
ipcMain.handle('search-tracks',async(_,query)=>{
 const q=String(query||'').trim().slice(0,100);if(q.length<2)return [];
 const result=await api('/search?'+new URLSearchParams({q,type:'track',limit:'8'}));
 return (result?.tracks?.items||[]).map(t=>({uri:t.uri,name:t.name,artist:(t.artists||[]).map(a=>a.name).join(', '),art:t.album?.images?.[2]?.url||t.album?.images?.[0]?.url||''}));
});

// Update 52: playlist library. Fetch only a page at a time; the API may not
// expose the tracks of playlists not owned or collaborated on in Dev Mode.
ipcMain.handle('my-playlists',async(_,offset=0)=>{
 try{
  const safe=Math.max(0,Math.min(10000,Math.floor(Number(offset)||0)));
  const data=await api('/me/playlists?'+new URLSearchParams({limit:'30',offset:String(safe)}));
  const items=(data?.items||[]).filter(Boolean).map(pl=>({id:pl.id,uri:pl.uri,name:pl.name||'Untitled playlist',art:pl.images?.[0]?.url||'',owner:pl.owner?.display_name||'',total:pl.items?.total??pl.tracks?.total??0,href:pl.external_urls?.spotify||''}));
  return {ok:true,items,total:Number(data?.total)||items.length,offset:safe,more:Boolean(data?.next)};
 }catch(e){return {ok:false,error:e.message,needsReconnect:/403|scope|permission|not connected/i.test(e.message)}}
});
ipcMain.handle('playlist-items',async(_,id,offset=0)=>{
 try{
  if(!/^[A-Za-z0-9]{22}$/.test(String(id)))throw new Error('Invalid playlist ID');
  const safe=Math.max(0,Math.min(10000,Math.floor(Number(offset)||0)));
  const data=await api('/playlists/'+id+'/items?'+new URLSearchParams({limit:'30',offset:String(safe)}));
  const items=(data?.items||[]).map(row=>row?.item||row?.track).filter(t=>t?.type==='track').map(t=>({uri:t.uri,name:t.name||'Untitled',artist:(t.artists||[]).map(a=>a.name).join(', '),art:t.album?.images?.[2]?.url||t.album?.images?.[0]?.url||''}));
  return {ok:true,items,total:Number(data?.total)||items.length,more:Boolean(data?.next)};
 }catch(e){return {ok:false,error:e.message}};
});
ipcMain.handle('play-context',async(_,uri,position)=>{
 try{if(!/^spotify:playlist:[A-Za-z0-9]{22}$/.test(String(uri)))throw new Error('Invalid playlist');
  const body={context_uri:uri};if(Number.isInteger(position)&&position>=0)body.offset={position};
  await api('/me/player/play','PUT',body);requestPlayerPoll(250);requestPlayerPoll(1000);return {ok:true};
 }catch(e){return {ok:false,error:e.message}};
});
ipcMain.handle('open-spotify-item',async(_,type,id)=>{
 try{if(!['track','artist','playlist'].includes(type)||!/^[A-Za-z0-9]{22}$/.test(String(id)))throw new Error('Invalid Spotify link');
  await shell.openExternal('https://open.spotify.com/'+type+'/'+id);return {ok:true};
 }catch(e){return {ok:false,error:e.message}};
});
ipcMain.handle('retry-lyrics',async()=>{if(!currentTrack?.id)return {ok:false};lyricCache.delete(trackSignature(currentTrack));loadLyrics(currentTrack,{manual:true});return {ok:true};});
ipcMain.handle('play-track',async(_,uri)=>{
 try{if(!/^spotify:track:[A-Za-z0-9]{22}$/.test(String(uri)))throw new Error('Invalid Spotify track');
 await api('/me/player/play','PUT',{uris:[uri]});requestPlayerPoll(250);requestPlayerPoll(1050);return {ok:true}
 }catch(e){return {ok:false,error:e.message}}
});

const wrap=k=>(...a)=>handlers[k](...a);
window.aura={connect:async()=>{try{manual=false;await beginAuth();return {ok:true}}catch(e){return {ok:false,error:e.message}}},authState:async()=>({connected:!!refreshToken}),disconnect:async()=>{manual=false;accessToken=refreshToken=null;expiry=0;lastTrackId='';currentTrack=null;cancelLyricRetry();lyricFetchSerial++;sessionStorage.removeItem('aurora.refresh');notify('connected',false);return true},control:async cmd=>{try{if(manual){notify('status','Control playback in YouTube Music and resync manually');return false}const p=await api('/me/player');if(!p)return false;await api('/me/player/'+(cmd==='toggle'?(p.is_playing?'pause':'play'):cmd),cmd==='toggle'?'PUT':'POST');requestPlayerPoll(250);return true}catch(e){notify('status',e.message);return false}},seek:wrap('seek'),search:wrap('search-tracks'),playTrack:wrap('play-track'),playlists:wrap('my-playlists'),playlistItems:wrap('playlist-items'),playContext:wrap('play-context'),openSpotifyItem:wrap('open-spotify-item'),retryLyrics:wrap('retry-lyrics'),art:async url=>{try{const u=new URL(url);if(u.protocol!=='https:'||!['i.scdn.co','image-cdn-ak.spotifycdn.com'].includes(u.hostname))return null;const r=await fetch(url);if(!r.ok)return null;const blob=await r.blob();return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>resolve(null);reader.readAsDataURL(blob)})}catch{return null}},onPlayer:f=>on('player',f),onLyrics:f=>on('lyrics',f),onStatus:f=>on('status',f),onConnected:f=>on('connected',f)};
window.addEventListener('DOMContentLoaded',async()=>{document.getElementById('webYoutubeOpen').onclick=()=>window.open('https://music.youtube.com/','_blank','noopener,noreferrer');document.getElementById('webYoutube').onclick=()=>{const name=prompt('Song title');if(!name)return;const artist=prompt('Artist');if(!artist)return;const duration=Number(prompt('Total track duration in seconds','0'))*1000;const progress=Number(prompt('Current playback position in seconds','0'))*1000;if(!Number.isFinite(progress)||progress<0||!Number.isFinite(duration)||duration<0)return;manual=true;const t={id:'yt:'+name+'|'+artist,name,artist,album:'YouTube Music',art:'',duration,progress,playing:true,device:'YouTube Music',type:'track'};lastTrackId=t.id;currentTrack=t;notify('player',{connected:true,...t});loadLyrics(t,{manual:true});};const q=new URLSearchParams(location.search);if(q.has('code')||q.has('error')){try{const saved=JSON.parse(sessionStorage.getItem('aurora.pkce')||'null');if(!saved||q.get('state')!==saved.state)throw Error('Invalid Spotify login state');if(q.has('error'))throw Error(q.get('error'));await tokenRequest({grant_type:'authorization_code',code:q.get('code'),redirect_uri:REDIRECT,client_id:CLIENT_ID,code_verifier:saved.verifier});notify('connected',true)}catch(e){notify('status',e.message)}finally{sessionStorage.removeItem('aurora.pkce');history.replaceState(null,'',location.pathname)}}if(refreshToken)poll();setInterval(poll,3000)});
})();

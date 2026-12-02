// Aura 37: timed instrumental intervals; no fake lyric timestamps.
// This helper is deliberately independent of animation state, so seeking works immediately.
(function(root){
  'use strict';
  const explicitNote = text => /^(?:[\s\u266a\u266b\u266c\u2669\uD83C\uDFB5\uD83C\uDFB6]+|[\[(]\s*(?:instrumental|music|interlude|solo|instrumental break|music break)\s*[\])])$/i.test(String(text||'').trim());
  function at(lines,position,duration){
    if(!Array.isArray(lines)||!lines.length||!Number.isFinite(position))return null;
    const timed=lines.filter(line=>Number.isFinite(Number(line.time))).map(line=>({time:Number(line.time),text:String(line.text||'')}));
    if(!timed.length)return null;
    // Opening: no vocals have started yet.
    if(timed[0].time>=3500 && position>=0 && position<timed[0].time)return {start:0,end:timed[0].time,type:'intro'};
    let low=0,high=timed.length;
    while(low<high){const mid=(low+high)>>>1;if(timed[mid].time<=position)low=mid+1;else high=mid;}
    const index=low-1;
    if(index<0)return null;
    const current=timed[index];
    const next=timed[index+1];
    if(explicitNote(current.text)){
      const until=next?next.time:Number(duration)||Infinity;
      return position<until?{start:current.time,end:until,type:'marker'}:null;
    }
    if(next){
      const gap=next.time-current.time;
      // Only infer an instrumental break from an unusually long gap.
      // Timestamps mark lyric *beginnings*, not vocal endings: a 6-second lyric
      // may still be sung. Prioritise avoiding false instrumental cues.
      if(gap>=9500){
        const readHold=Math.max(5400,Math.min(8000,gap*.60));
        const start=current.time+readHold;
        if(next.time-start>=2900 && position>=start && position<next.time)
          return {start,end:next.time,type:'break'};
      }
      return null;
    }
    // Outro after the final vocal line, if the recording continues for a few seconds.
    const finish=Number(duration);
    if(Number.isFinite(finish)&&finish>current.time+10500){
      const start=current.time+6500;
      if(position>=start && position<finish)return {start,end:finish,type:'outro'};
    }
    return null;
  }
  root.auraInstrumentalAt=at;
})(typeof window!=='undefined'?window:globalThis);

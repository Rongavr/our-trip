// Voice notes for the journal. The sound is kept on this phone first, and goes up when there is a network.
// The daily video reads what is under video/ in the private repository: the sound files, and a plain copy of the expenses and the journal.
const VOICE=(()=>{
const S=STORE,DIR='video/voice/',DEL='trip-voice-del',LIVE=9e5;
// opened for each use, since iOS drops a connection that was left open in the background
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('trip-voice',1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const use=async(mode,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('v',mode),q=f(t.objectStore('v'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}};
const read=f=>use('readonly',s=>s.get(f)),write=(f,x)=>use('readwrite',s=>s.put(x,f)),drop=f=>use('readwrite',s=>s.delete(f)),names=()=>use('readonly',s=>s.getAllKeys());
const EXT={'audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/webm':'webm','audio/ogg':'ogg'};
const gone=()=>{try{return JSON.parse(S.get(DEL))||[]}catch{return[]}},wait=new Set();
const live=()=>new Set(S.list('journal').map(j=>j.voice?.f).filter(Boolean));

// returns the file's name, or throws when the phone refused to save
async function add(blob){const type=(blob.type||'audio/mp4').split(';')[0],f=Date.now().toString(36)+Math.random().toString(36).slice(2,7)+'.'+(EXT[type]||/\.(m4a|mp3|wav|aac|ogg|opus|caf|amr)$/i.exec(blob.name||'')?.[1].toLowerCase()||'m4a');
  await write(f,{b:await blob.arrayBuffer(),type,at:Date.now(),up:false});wait.add(f);return f}
async function get(f){let x=await read(f);if(!x){const r=await S.api(DIR+f,{signal:AbortSignal.timeout?.(90000)},'application/vnd.github.raw+json');if(!r.ok)throw 0;x={b:await r.arrayBuffer(),type:Object.keys(EXT).find(k=>EXT[k]===f.split('.').pop())||'audio/mp4',at:Date.now(),up:true};await write(f,x).catch(()=>{})}
  return new Blob([x.b],{type:x.type})}
async function remove(f){S.set(DEL,JSON.stringify([...new Set([...gone(),f])]));wait.delete(f);await drop(f).catch(()=>{});send()}

const hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
let busy=false,again=false;
async function send(){if(!S.info().on||!S.info().can)return;if(busy){again=true;return}busy=true;
  try{
    for(const f of gone()){const r=await S.api(DIR+f);if(r.ok){const d=await S.api(DIR+f,{method:'DELETE',body:JSON.stringify({message:'sync',sha:(await r.json()).sha})});if(!d.ok)throw 0}else if(r.status!==404)throw 0;S.set(DEL,JSON.stringify(gone().filter(x=>x!==f)))}
    for(const f of await names()){const x=await read(f);if(!x)continue;
      // a note that was deleted, here or on the other phone. A new one gets time to reach the journal
      if(!live().has(f)){if(Date.now()-x.at>LIVE){await drop(f);wait.delete(f)}continue}
      if(x.up)continue;
      const w=await S.api(DIR+f,{method:'PUT',signal:AbortSignal.timeout?.(90000),body:JSON.stringify({message:'sync',content:S.b64(new Uint8Array(x.b))})});
      // 422 and 409: it may have arrived on an earlier try whose answer was lost
      if(!w.ok&&!([409,422].includes(w.status)&&(await S.api(DIR+f)).ok))throw 0;
      if(await read(f))await write(f,{...x,up:true});wait.delete(f);S.tell()}
    const m=S.all(),o={};for(const k of Object.keys(m).sort())if(/^(expenses|journal)\//.test(k))o[k]=m[k];const t=JSON.stringify(o),h=await hex(t);
    if(h!==S.get('trip-video')&&t!=='{}'){const n='video/'+S.phone+'.json',r=await S.api('video');if(!r.ok&&r.status!==404)throw 0;const old=r.ok&&(await r.json()).find(f=>f.name===S.phone+'.json');
      const w=await S.api(n,{method:'PUT',body:JSON.stringify({message:'sync',content:S.b64(new TextEncoder().encode(t)),...(old?{sha:old.sha}:{})})});if(!w.ok)throw 0;S.set('trip-video',h)}
  }catch{}finally{busy=false;if(again){again=false;setTimeout(send,1500)}}}
S.after(send);
(async()=>{try{for(const f of await names()){const x=await read(f);if(x&&!x.up&&live().has(f))wait.add(f)}if(wait.size)S.tell()}catch{}})();

/* ---------- the microphone ---------- */
const can=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
// starts at once. tick(seconds, heard) runs while recording, end(blob, seconds) once, with no blob when nothing was recorded
async function record({max,tick,end}){const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}}),
    type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t)),parts=[];let r;
  const free=()=>s.getTracks().forEach(t=>t.stop());
  try{r=new MediaRecorder(s,{...(type?{mimeType:type}:{}),audioBitsPerSecond:64000})}catch(e){free();throw e}
  const from=Date.now();let size=0,over=false,timer;const sec=()=>Math.min(max,(Date.now()-from)/1000);
  const stop=()=>{if(over)return;over=true;const n=sec();clearInterval(timer);document.removeEventListener('visibilitychange',hide);
    let told=false;const done=()=>{if(told)return;told=true;free();end(size?new Blob(parts,{type:(r.mimeType||type||'audio/mp4').split(';')[0]}):null,Math.round(n))};
    r.onstop=done;setTimeout(done,3000);try{if(r.state==='inactive')setTimeout(done,300);else r.stop()}catch{done()}};
  const hide=()=>document.hidden&&stop();
  r.ondataavailable=e=>{if(e.data?.size){parts.push(e.data);size+=e.data.size}};r.onerror=stop;r.onstop=stop;s.getAudioTracks()[0].onended=stop;
  document.addEventListener('visibilitychange',hide);
  try{r.start(1000)}catch(e){over=true;document.removeEventListener('visibilitychange',hide);free();throw e}
  timer=setInterval(()=>{const n=sec();tick(n,size>0);if(n>=max)stop()},250);return stop}
return{add,get,remove,send,record,can,waiting:()=>wait.size}})();

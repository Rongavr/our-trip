// What the two of you write: kept on this phone first, then merged with the other phone when there is a network.
// Every record carries the time it last changed, and the newest one wins, so the order of syncing never matters.
const STORE=(()=>{
const K='trip-log',get=k=>{try{return localStorage.getItem(k)}catch{return null}},set=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}},drop=k=>{try{localStorage.removeItem(k)}catch{}};
let m={};try{m=JSON.parse(get(K))||{}}catch{}
const subs=[],tell=()=>subs.forEach(f=>f());
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// returns the record's id, or false when the phone refused to save
function put(c,id,v){id=id||rid();const k=c+'/'+id,old=m[k];m[k]={v,u:Math.max(Date.now(),(old?.u||0)+1)};
  if(!set(K,JSON.stringify(m))){if(old)m[k]=old;else delete m[k];return false}
  set('trip-dirty','1');tell();clearTimeout(soon);soon=setTimeout(sync,1500);return id}
const list=c=>Object.entries(m).filter(([k,r])=>r.v&&k.startsWith(c+'/')).map(([k,r])=>({...r.v,id:k.slice(c.length+1)})),one=(c,id)=>m[c+'/'+id]?.v||null;
function merge(o){let n=0;for(const k in o){const r=o[k];if(r&&Number.isFinite(r.u)&&(!m[k]||r.u>m[k].u)){m[k]={v:r.v??null,u:r.u};n++}}if(n){set(K,JSON.stringify(m));tell()}return n}

/* ---------- the trip sheet: a script puts a copy next to the phones' files ---------- */
let plan=null;try{plan=JSON.parse(get('trip-sheet'))}catch{}if(!SHEET.ok(plan?.x))plan=null;let heard=()=>{};
// a copy that is broken or can't be read leaves the last good one in place, and never stops the two phones
async function pull(f){if(!f||f.sha===plan?.sha||seen[f.name]===f.sha)return;try{const r=await api(f.name,{},'application/vnd.github.raw+json');if(!r.ok)return;const x=await r.json();seen[f.name]=f.sha;if(!SHEET.ok(x))return;plan={sha:f.sha,x};set('trip-sheet',JSON.stringify(plan));heard();tell()}catch{}}

/* ---------- the daily crossword: a file per day, made each night. All of them are kept here, so there is one with no network ---------- */
let fetching=false;async function puzzles(dir){if(!dir||fetching||dir.sha===get('tz-dir'))return;fetching=true;
  try{const r=await api('puzzle');if(!r.ok)return;const t=new Date,now=new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10),l=(await r.json()).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f.name)).map(f=>({...f,d:f.name.slice(0,10)}));let left=0;
    // today and on first, then the days that passed
    l.sort((a,b)=>(a.d<now)-(b.d<now)||a.d.localeCompare(b.d));
    for(const f of l){const old=puzzle(f.d);if(old&&(get('tz-sha-'+f.d)===f.sha||(get('tz-mine-'+f.d)||'{}')!=='{}'))continue;
      const q=await api('puzzle/'+f.name,{},'application/vnd.github.raw+json').catch(()=>null),p=q?.ok?await q.json().catch(()=>null):null;if(PUZZLE.ok(p)&&p.d===f.d&&set('tz-'+f.d,JSON.stringify(p)))set('tz-sha-'+f.d,f.sha);else left++}
    if(!left)set('tz-dir',dir.sha)}catch{}finally{fetching=false}}
const puzzle=d=>{try{const p=JSON.parse(get('tz-'+d));return PUZZLE.ok(p)?p:null}catch{return null}};

/* ---------- the other phone: one encrypted file per phone in a private repository ---------- */
let repo='',done=()=>{},soon,busy=false,again=false,state='',at=+get('trip-sync-at')||0;const seen={};
const token=()=>get('trip-sync')||'';let me=get('trip-phone');if(!me){me=rid();set('trip-phone',me)}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt());
const key=()=>crypto.subtle.importKey('raw',un(get('trip-key')),'AES-GCM',false,['encrypt','decrypt']);
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12));return JSON.stringify({iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),new TextEncoder().encode(JSON.stringify(o)))))})}
async function unseal(s){const b=JSON.parse(s);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(b.iv)},await key(),un(b.data))))}
const api=(p,o={},accept='application/vnd.github+json')=>fetch(`https://api.github.com/repos/${repo}/contents/${p}`,{cache:'no-store',signal:AbortSignal.timeout?.(20000),...o,headers:{Authorization:'Bearer '+token(),Accept:accept}});
const say=s=>{if(s!==state){state=s;tell()}};
async function sync(){if(!repo||!token()||!get('trip-key'))return;if(busy){again=true;return}busy=true;
  try{let r=await api('');if(r.status===401||r.status===403){say('auth');return}
    // an empty repository answers 404, and so does a key that can't see it: the first write tells them apart
    if(!r.ok&&r.status!==404)throw 0;const files=r.ok?await r.json():[],blank=!r.ok,mine=files.find(f=>f.name===me+'.json');let bad=0;
    for(const f of files)if(f.name.endsWith('.json')&&f!==mine&&seen[f.name]!==f.sha){const q=await api(f.name,{},'application/vnd.github.raw+json');if(!q.ok)throw 0;try{merge(await unseal(await q.text()));seen[f.name]=f.sha}catch{bad++}}
    await pull(files.find(f=>f.name==='sheet.data'));
    if(get('trip-dirty')||!mine){drop('trip-dirty');const w=await api(me+'.json',{method:'PUT',body:JSON.stringify({message:'sync',content:btoa(await seal(m)),...(mine?{sha:mine.sha}:{})})}).catch(()=>null);
      if(!w?.ok){set('trip-dirty','1');if(w&&(w.status===401||w.status===403||w.status===404&&blank)){say('auth');return}throw 0}}
    if(bad){say('key');return}at=Date.now();set('trip-sync-at',at);state='';say('ok');done();puzzles(files.find(f=>f.name==='puzzle'))}
  catch{say('wait')}finally{busy=false;if(again){again=false;soon=setTimeout(sync,1500)}}}
addEventListener('online',sync);addEventListener('focus',sync);document.addEventListener('visibilitychange',()=>document.hidden||sync());setInterval(()=>document.hidden||sync(),60000);
navigator.storage?.persist?.().catch(()=>{});
return{puzzle,api,b64,tell,phone:me,all:()=>m,after:f=>done=f,put,list,one,sync,on:f=>subs.push(f),plan:()=>plan?.x||null,onPlan:f=>heard=f,get,set,
  setup(r){repo=r||'';sync()},connect(t){if(t)set('trip-sync',t);else drop('trip-sync');state='';return sync()},
  info:()=>({can:!!repo,on:!!token(),state,at})}})();

// Lays the latest copy of the trip sheet over the trip that came with the app.
// T.snap is the sheet as it was when the trip was written: only what changed since then replaces the wording here.
const SHEET=(()=>{
const str=x=>typeof x==='string',day=/^\d{4}-\d\d-\d\d$/,cl=o=>JSON.parse(JSON.stringify(o));
const ok=x=>!!x&&x.v===1&&['places','hotels','flights'].every(k=>Array.isArray(x[k])&&x[k].every(r=>r&&str(r.id)&&r.id&&str(r.n)&&r.n&&Object.values(r).every(str)))&&x.places.length>0&&x.places.every(p=>str(p.r))&&[...x.hotels,...x.flights].every(r=>day.test(r.from))&&x.hotels.every(h=>day.test(h.to))&&!!x.booked&&Object.values(x.booked).every(Number.isFinite);
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const code=n=>(n.match(/\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z]) ?\d{2,4}\b/)||[])[0]?.replace(' ','')||'';
const sorted=l=>l.sort((a,b)=>a[0].localeCompare(b[0]));
function apply(base,x){const T=cl(base),was=T.snap;if(was&&ok(x)){
  const old=k=>new Map(was[k].map(r=>[r.id,r])),diff=(r,o)=>Object.keys(r).filter(k=>r[k]!==(o?.[k]??''));
  const area=r=>{const k=r.trim().toLowerCase();return Object.keys(T.reg).find(q=>q.toLowerCase()===k||T.reg[q]===r.trim())||r.trim()};

  const wp=old('places'),mine=new Map(T.places.map(p=>[p.id,p]));
  T.places=x.places.flatMap(r=>{const o=wp.get(r.id),p=mine.get(r.id),ch=diff(r,o);if(o&&!p&&!ch.length)return[];const n={...(p||r)};for(const k of ch)n[k]=r[k];n.r=area(n.r);if(!n.m||ch.includes('n')&&!ch.includes('m'))n.m=p&&!ch.length?p.m:maps(n.n+', '+n.r);return[n]});

  const wh=old('hotels'),keyOf=id=>Object.keys(T.hotels).find(k=>T.hotels[k].b===id),live=new Set(x.hotels.map(h=>h.id));
  for(const o of was.hotels)if(!live.has(o.id)){const k=keyOf(o.id);if(k){T.days.forEach(d=>{if(d.h===k)d.h=''});delete T.hotels[k]}}
  // changed and new ones go last, so a replacement wins the night
  for(const r of x.hotels){const o=wh.get(r.id),ch=diff(r,o);if(!ch.length)continue;const k=keyOf(r.id)||'s:'+r.id,h=T.hotels[k]||{n:'',a:'',i:'',o:'',c:'',t:'',b:r.id};for(const f of['n','a','i','o','c'])if(ch.includes(f))h[f]=r[f];T.hotels[k]=h;
    if(!o||ch.includes('from')||ch.includes('to')){T.days.forEach(d=>{if(d.h===k)d.h=''});T.days.forEach(d=>{if(d.d>=r.from&&d.d<r.to)d.h=k})}}

  const wf=old('flights'),lf=new Set(x.flights.map(f=>f.id)),at=d=>T.days.find(q=>q.d===d);
  const off=o=>{const k=o.from.slice(5),c=code(o.n),d=at(o.from);if(T.fly[k]&&(T.fly[k][2]===o.c||T.fly[k][0]===c))delete T.fly[k];T.events[k]=(T.events[k]||[]).filter(e=>!(e[0]===o.i&&/^המראה/.test(e[1])||e[0]===o.o&&/^נחיתה/.test(e[1])));if(d&&c)d.f=d.f.split(/\. (?=\S)/).filter(s=>!s.includes(c)&&!(o.c&&s.includes(o.c))).join('. ')};
  const on=r=>{const k=r.from.slice(5),d=at(r.from);if(!d)return;const c=code(r.n)||r.n,same=!r.to||r.to===r.from,e=T.events[k]||(T.events[k]=[]);
    if(!T.fly[k]||r.i<T.fly[k][1])T.fly[k]=[c,r.i,r.c,r.r];e.push([r.i,'המראה, '+c]);if(same&&r.o)e.push([r.o,'נחיתה, '+c]);sorted(e);d.fl=1;
    d.f=[d.f,`טיסה ${c} ב-${r.i}${r.r?', '+r.r:''}${r.o?', נחיתה '+r.o:''}${r.c?'. אישור '+r.c:''}`].filter(Boolean).join('. ')};
  for(const o of was.flights)if(!lf.has(o.id))off(o);
  for(const r of x.flights){const o=wf.get(r.id);if(!diff(r,o).length)continue;if(o)off(o);on(r)}

  for(const[c,k]of[['USD','booked_usd'],['ILS','booked_ils'],['MXN','booked_mxn']])T[k]=Math.round(((T[k]||0)+(x.booked[c]||0)-(was.booked[c]||0))*100)/100}
  // what is still missing is worked out, not written down
  for(const d of T.days)if(d.open){const f=d.open.includes('f')&&!d.fl,b=d.open.includes('b')&&!T.hotels[d.h];d.w=[d.w,f&&b?'הטיסה והלינה עוד לא נסגרו':f?'הטיסה עוד לא נסגרה':b?'הלינה עוד לא נסגרה':''].filter(Boolean).join('. ')}
  return T}
return{ok,apply}})();

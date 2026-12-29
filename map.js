// The live map: the whole route on one screen, what is behind us, what is ahead, and where we are now.
// Land, borders, main roads and the route come with the app and work with no network. Streets are added from OpenFreeMap when there is one.
const MAP=({T,$,bi,esc,nice,ymd,say,today,calm})=>{
const S=STORE,G=T.geo,TILES='https://tiles.openfreemap.org/planet',R=Math.PI/180;
const km=(a,b)=>{const x=Math.sin((b[0]-a[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((b[1]-a[1])*R/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const ll=p=>[p[1],p[0]],num=n=>`<bdi dir="ltr">${Math.round(n).toLocaleString('en-US')}</bdi> ק״מ`,FC=f=>({type:'FeatureCollection',features:f});
const legs=G.legs.map(l=>({...l,at:l.p.reduce((s,q,i)=>(s.push(i?s[i-1]+km(l.p[i-1],q):0),s),[])}));for(const l of legs)l.len=l.at.at(-1);
const drive=legs.filter(l=>l.k==='car'),total=drive.reduce((s,l)=>s+l.len,0);
const PAL={day:{sea:'#a9cfe6',land:'#f3efe4',road:'#d9cdb4',hi:'#fff',edge:'#cdbf9f',line:'#b9ad95',park:'#dbe8c8',built:'#e6e0d3',txt:'#3d4a5c',halo:'#fffdf6',ahead:'#1666b8',done:'#0c2140'},
 gold:{sea:'#b9b6d6',land:'#fbe9d6',road:'#e6c9a8',hi:'#fff6ea',edge:'#dcb78f',line:'#cda988',park:'#e6dcb2',built:'#f0d9c2',txt:'#603544',halo:'#fff6ea',ahead:'#c2501a',done:'#3a1420'},
 night:{sea:'#070b22',land:'#121945',road:'#3a4688',hi:'#48549a',edge:'#28326a',line:'#4a5694',park:'#1d3358',built:'#263064',txt:'#c6ccee',halo:'#141b45',ahead:'#8792f2',done:'#f2f3ff'}};
const mood=()=>['night','gold'].find(m=>$('app').classList.contains(m))||'day';

/* ---------- what is on the map ---------- */
const real=()=>ymd(new Date),where=h=>G.h[h];
// a new stay from the sheet has no pin of its own yet, so it stands at the middle of its city
function stops(){const o=[];for(const d of T.days){const h=T.hotels[d.h],r=d.r.at(-1);if(d.pre||!r)continue;const c=h&&where(d.h)||T.loc[r];if(!c)continue;const p=o.at(-1);
    if(p&&p.r===r&&(p.h===(d.h||'')||!d.h&&!p.h))p.to=d.d;else o.push({c,r,h:d.h||'',from:d.d,to:d.d,exact:!!(h&&where(d.h))})}return o}
let ST=[],sel=null,me=null,watch=null,follow=false,map=null,box=null,dot=null,scope='all',gl=null,ready=false,skin='',net=false,wait=0,day=null;
const spots=()=>{const s=new Set(S.list('visited').map(v=>v.id));return T.places.filter(p=>G.p[p.id]).map(p=>({type:'Feature',properties:{id:p.id,n:p.n,s:s.has(p.id)?2:p.p==='חובה'?1:0},geometry:{type:'Point',coordinates:ll(G.p[p.id])}}))};
const stopF=()=>FC(ST.map((s,i)=>({type:'Feature',properties:{i,t:String(i+1),n:T.reg[s.r]||s.r,s:s.to<real()?0:s.from<=real()?2:1},geometry:{type:'Point',coordinates:ll(s.c)}})));

/* ---------- how far along we are ---------- */
// the closest point on a leg, and how much of the leg lies behind it
function along(l,p){let best={d:1e9,at:0},c=Math.cos(p[0]*R);for(let i=1;i<l.p.length;i++){const a=l.p[i-1],b=l.p[i],x=(b[1]-a[1])*c,y=b[0]-a[0],q=x*x+y*y,t=q?Math.max(0,Math.min(1,((p[1]-a[1])*c*x+(p[0]-a[0])*y)/q)):0,m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d=km(m,p);if(d<best.d)best={d,at:l.at[i-1]+(l.at[i]-l.at[i-1])*t}}return best}
function progress(){const t=real(),mine=drive.filter(l=>l.d===t);let done=drive.reduce((s,l)=>s+(l.d<t?l.len:0),0),live=null;
  if(me)for(const l of mine){const a=along(l,me.p);if(a.d<30&&(!live||a.d<live.d))live={...a,l}}
  if(live)for(const l of mine){if(l===live.l){done+=live.at;break}done+=l.len}
  return{done,live}}
const cut=(l,m)=>{const k=l.at.findIndex(a=>a>=m),i=k<1?1:k,t=(m-l.at[i-1])/(l.at[i]-l.at[i-1]||1),a=l.p[i-1],b=l.p[i],c=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return[[...l.p.slice(0,i),c],[c,...l.p.slice(i)]]};
function lineF(){const t=real(),{live}=progress(),f=[],add=(p,k,s,d)=>p.length>1&&f.push({type:'Feature',properties:{k,s,d},geometry:{type:'LineString',coordinates:p.map(ll)}});let passed=!!live;
  for(const l of legs){if(live&&l===live.l){const[a,b]=cut(l,live.at);add(a,l.k,'done',l.d);add(b,l.k,'ahead',l.d);passed=false}else add(l.p,l.k,l.d<t||l.d===t&&passed&&l.k==='car'?'done':'ahead',l.d)}return FC(f)}
// until the afternoon of a moving day the plan has us where we slept
const planned=()=>{const t=real(),n=new Date,y=ymd(new Date(n.getTime()-864e5)),s=n.getHours()<15&&ST.find(s=>s.from<=y&&y<=s.to)||ST.findLast(s=>s.from<=t);return s&&t<=T.last?s.c:null};

/* ---------- how it looks ---------- */
function style(){const c=PAL[skin=mood()],z=(...a)=>['interpolate',['exponential',1.5],['zoom'],...a],is=(k,...v)=>['match',['get',k],v,true,false],name=['coalesce',['get','name:latin'],['get','name_en'],['get','name']],font=['Heebo'];
  const base=(id,k,type,paint,o={})=>({id,type,source:'base',filter:['==',['get','k'],k],paint,...o}),tile=(id,src,type,paint,o={})=>({id,type,source:'omt','source-layer':src,minzoom:7,paint,...o}),sel=(p,a,b)=>['case',['==',['get','d'],day||''],a,b];
  return{version:8,sources:{base:{type:'geojson',data:new URL('map-base.json',location.href).href},omt:{type:'vector',url:TILES},route:{type:'geojson',data:lineF()},spots:{type:'geojson',data:FC(spots())},stops:{type:'geojson',data:stopF()}},layers:[
   {id:'bg',type:'background',paint:{'background-color':c.sea}},
   base('land','land','fill',{'fill-color':c.land}),base('lake','lake','fill',{'fill-color':c.sea}),
   base('b-road','road','line',{'line-color':c.road,'line-width':z(3,.5,7,1.6,12,5)}),base('state','state','line',{'line-color':c.line,'line-width':.8,'line-dasharray':[3,3]}),base('border','border','line',{'line-color':c.line,'line-width':1.6}),
   {id:'cover',type:'background',minzoom:7,layout:{visibility:net?'visible':'none'},paint:{'background-color':c.land}},
   tile('park','park','fill',{'fill-color':c.park}),tile('wood','landcover','fill',{'fill-color':c.park,'fill-opacity':.6},{filter:is('class','wood','grass')}),tile('water','water','fill',{'fill-color':c.sea}),
   tile('river','waterway','line',{'line-color':c.sea,'line-width':z(8,.5,14,3)}),tile('built','building','fill',{'fill-color':c.built},{minzoom:13.5}),
   tile('minor','transportation','line',{'line-color':c.hi,'line-width':z(12,.6,14,3,17,12)},{minzoom:12,filter:is('class','minor','service')}),
   tile('mid','transportation','line',{'line-color':c.hi,'line-width':z(9,.6,12,2,14,5,17,16)},{minzoom:9,filter:is('class','secondary','tertiary')}),
   tile('big-e','transportation','line',{'line-color':c.edge,'line-width':z(7,1.4,12,5,14,9,17,24)},{filter:is('class','motorway','trunk','primary')}),
   tile('big','transportation','line',{'line-color':c.hi,'line-width':z(7,.6,12,3,14,7,17,20)},{filter:is('class','motorway','trunk','primary')}),
   {id:'fly',type:'line',source:'route',filter:['==',['get','k'],'fly'],layout:{'line-cap':'round'},paint:{'line-color':['match',['get','s'],'done',c.done,c.ahead],'line-width':sel(0,3,1.6),'line-opacity':sel(0,1,.7),'line-dasharray':[.2,2.4]}},
   {id:'halo',type:'line',source:'route',filter:['==',['get','k'],'car'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c.halo,'line-width':sel(0,10,6.5),'line-opacity':z(11,1,13.5,.25)}},
   {id:'car',type:'line',source:'route',filter:['==',['get','k'],'car'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','s'],'done',c.done,c.ahead],'line-width':sel(0,6,3.4),'line-opacity':z(11,1,13.5,.4)}},
   {id:'street',type:'symbol',source:'omt','source-layer':'transportation_name',minzoom:13,layout:{'symbol-placement':'line','text-field':name,'text-font':font,'text-size':12},paint:{'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':1.5}},
   {id:'town',type:'symbol',source:'omt','source-layer':'place',minzoom:5,filter:is('class','city','town','village','suburb'),layout:{'text-field':name,'text-font':font,'text-size':z(5,11,13,16),'text-padding':6,'symbol-sort-key':['coalesce',['get','rank'],20]},paint:{'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':1.6}},
   {id:'spots',type:'circle',source:'spots',minzoom:6.5,paint:{'circle-radius':z(6.5,3,10,6,14,10),'circle-color':['match',['get','s'],1,'#d9361f',2,'#7b8794','#f08a3c'],'circle-stroke-color':'#fff','circle-stroke-width':z(6.5,1,12,2.4)}},
   {id:'spot-n',type:'symbol',source:'spots',minzoom:12,layout:{'text-field':['get','n'],'text-font':font,'text-size':13,'text-anchor':'top','text-offset':[0,.8],'text-optional':true},paint:{'text-color':c.txt,'text-halo-color':c.halo,'text-halo-width':1.8}},
   {id:'stops',type:'circle',source:'stops',paint:{'circle-radius':z(2,4,5,7,8,14),'circle-color':['match',['get','s'],0,c.done,2,'#ffd21f',c.ahead],'circle-stroke-color':'#fff','circle-stroke-width':z(3,1.5,8,2.6)}},
   {id:'stop-t',type:'symbol',source:'stops',minzoom:5.5,layout:{'text-field':['get','t'],'text-font':['Heebo Bold'],'text-size':z(5.5,9,8,15),'text-allow-overlap':true},paint:{'text-color':['match',['get','s'],2,'#2a1838',0,skin==='night'?'#192150':'#fff',skin==='night'?'#141b45':'#fff']}},
   {id:'stop-n',type:'symbol',source:'stops',minzoom:2,layout:{'text-field':['get','n'],'text-font':['Heebo Bold'],'text-size':z(2,11,8,16),'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':z(3,.7,8,1.7),'text-padding':4},paint:{'text-color':c.done,'text-halo-color':c.halo,'text-halo-width':2}}]}}

/* ---------- the card under the map ---------- */
const go=(q,n)=>`<a class="btn main" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(q)}">ניווט ב-Google</a><a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=${encodeURIComponent(q)}">ב-Apple</a>`;
const far=c=>me?`, ${num(km(me.p,c))} מכם בקו ישר`:'';
function card(){if(!box)return;const e=box.querySelector('.mc');
  if(sel?.id){const p=T.places.find(p=>p.id===sel.id);if(p){const on=S.one('visited',p.id);e.innerHTML=`<button class="cl" data-mapx="1" aria-label="סגירת הפרטים">${X}</button><b>${bi(p.n)}</b><p>${p.p==='חובה'?'חובה, ':''}${bi([p.c,p.t].filter(Boolean).join(', '))}${far(G.p[p.id])}</p>${p.d?`<p>${bi(p.d)}</p>`:''}<div class="acts">${go(p.n+', '+p.r)}<button class="btn" data-been="${esc(p.id)}">${on?'ביטול הסימון':'היינו כאן'}</button></div>`;return}sel=null}
  if(sel){const s=ST[sel.i],h=T.hotels[s.h],dn=d=>+d.slice(8)+'.'+ +d.slice(5,7),q=h?[h.n,h.a].filter(Boolean).join(', '):s.r;e.innerHTML=`<button class="cl" data-mapx="1" aria-label="סגירת הפרטים">${X}</button><b>${bi(T.reg[s.r]||s.r)}</b><p>${bi(s.from===s.to?dn(s.from):'לילות '+dn(s.from)+' עד '+dn(s.to))}${far(s.c)}</p><p>${bi(h?h.n:'הלינה עוד לא נרשמה')}</p><div class="acts">${go(q)}</div>`;return}
  const{done,live}=progress(),d=T.days.find(d=>d.d===day),dl=legs.filter(l=>l.d===day&&l.k==='car').reduce((s,l)=>s+l.len,0),left=live&&day===real()?legs.filter(l=>l.d===day&&l.k==='car').reduce((s,l)=>s+l.len,0)-(done-drive.reduce((s,l)=>s+(l.d<day?l.len:0),0)):0;
  e.innerHTML=`<b>${bi(d&&scope==='day'?d.t:done?'המסלול שלנו':'המסלול שמחכה לנו')}</b><p>${d&&scope==='day'?(left>1?`נשארו היום ${num(left)}`:dl>25?`היום בנסיעה: ${num(dl)}`:'בלי נסיעה ארוכה היום'):done?`נסענו ${num(done)} מתוך ${num(total)}`:`${num(total)} נסיעה, ${ST.length} תחנות`}</p><div class="bar" aria-hidden="true"><i style="transform:scaleX(${Math.min(1,done/total).toFixed(4)})"></i></div><small>${me?'המיקום שלכם בזמן אמת':planned()?'הרכב עומד לפי התוכנית. להפעלת המיקום החי לוחצים על הכוונת.':'במהלך הטיול הקו שמאחוריכם ייצבע, והרכב יעמוד איפה שאתם.'}</small>${scope==='all'?saver():''}`}
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',AIM='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';

/* ---------- a copy of the map for places with no reception ---------- */
// OpenFreeMap allows saving an area when a person starts it: up to 3,000 tiles and 50 MB each time, 4 at once.
// What doesn't fit in one go waits for another tap.
const SAVED='map-saved',MOST=2900,BYTES=47e6,key=t=>'https://tiles.openfreemap.org/saved/'+t;let list=null,left=null,job=null;
function wanted(){if(list)return list;const all=new Set,add=(p,z,r)=>{const n=2**z,q=r/(40075*Math.cos(p[0]*R)/n),s=Math.sin(p[0]*R),x=(p[1]+180)/360*n,y=(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n;for(let i=Math.floor(x-q);i<=x+q;i++)for(let j=Math.floor(y-q);j<=y+q;j++)all.add(z+'/'+i+'/'+j)};
  // a region with a double name is open country: parks and coast. There the map is kept down to the trails, and along the roads that lead there
  const wild=T.places.filter(p=>p.r.includes(' / ')&&G.p[p.id]).map(p=>G.p[p.id]),near=(p,d)=>wild.some(w=>km(w,p)<d),up=(p,z,r)=>{for(let i=0;i<=z;i++)add(p,i,r)};
  for(const l of drive){const pts=l.p.flatMap((b,i)=>{if(!i)return[b];const a=l.p[i-1],n=Math.ceil(km(a,b));return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n])}),far=pts.some(p=>near(p,40));
    for(const p of pts){up(p,far?12:9,2);if(near(p,20)){add(p,13,1);add(p,14,.5)}}}
  for(const p of wild){up(p,12,8);add(p,13,6);add(p,14,3)}
  return list=[...all].sort((a,b)=>parseInt(a)-parseInt(b))}
const missing=async()=>{const c=await caches.open(SAVED),have=new Set((await c.keys()).map(q=>q.url.split('/saved/')[1]));return wanted().filter(t=>!have.has(t))};
const count=()=>self.caches&&missing().then(m=>{left=m.length;card()}).catch(()=>{});
const saver=()=>left===null?'':job?`<div class="sv"><p>שומר את המפות. משאירים את המסך פתוח. <bdi dir="ltr">${job.pc}%</bdi></p><div class="bar"><i style="transform:scaleX(${job.pc/100})"></i></div></div>`:left?`<div class="sv"><button class="btn main wide" data-save="1">${left<wanted().length?'המשך הורדת המפות':'הורדת הפארקים והדרכים'}</button><small>${left<wanted().length?'חלק כבר שמור. לחיצה מביאה את השאר.':'פעם אחת, ב-Wi-Fi. אחר כך המפה עובדת שם גם בלי קליטה.'}</small></div>`:'<small class="sv">הפארקים והדרכים שמורים בטלפון הזה.</small>';
async function save(){if(job)return;job={pc:0};card();let lock=null,size=0,done=0,bad=0;try{
    lock=await navigator.wakeLock?.request('screen').catch(()=>null);const todo=(await missing()).slice(0,MOST),total=todo.length,url=(await(await fetch(TILES)).json()).tiles[0],c=await caches.open(SAVED);
    const one=async()=>{while(todo.length&&size<BYTES&&bad<12){const t=todo.shift(),[z,x,y]=t.split('/');try{const r=await fetch(url.replace('{z}',z).replace('{x}',x).replace('{y}',y),{cache:'no-store',signal:AbortSignal.timeout?.(30000)});if(!r.ok&&r.status!==404)throw 0;
          const b=r.status===200?await r.arrayBuffer():null;size+=+r.headers.get('content-length')||b?.byteLength||0;await c.put(key(t),new Response(b,{status:b?200:204,headers:{'content-type':'application/x-protobuf'}}));bad=0}catch(e){if(e?.name==='QuotaExceededError')throw e;bad++;await new Promise(r=>setTimeout(r,500))}
        const pc=Math.floor(++done/total*100);if(job&&pc!==job.pc){job.pc=pc;card()}}};
    await Promise.all([one(),one(),one(),one()])}catch(e){bad=e?.name==='QuotaExceededError'?-1:99}
  lock?.release?.().catch(()=>{});job=null;await count();say(bad<0?'אין מספיק מקום פנוי בטלפון.':bad>11?'ההורדה נעצרה. בדקו את הרשת ולחצו שוב.':left?'החלק הזה נשמר. לחצו שוב להמשך.':'המפות שמורות בטלפון הזה.')}

/* ---------- moving the map ---------- */
const pad=()=>({top:92,left:44,right:44,bottom:box.clientHeight-(box.querySelector('.mb')?.offsetTop||box.clientHeight-280)+20});
function fit(pts,anim=true,max=12.5){if(!pts.length)return;const la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]);map.fitBounds([[Math.min(...lo),Math.min(...la)],[Math.max(...lo),Math.max(...la)]],{padding:pad(),maxZoom:max,animate:anim&&!calm,duration:900})}
const america=p=>p[1]<-70;
function aim(anim){if(scope==='day'&&day){const l=legs.filter(l=>l.d===day),d=T.days.find(d=>d.d===day),s=ST.find(s=>s.from<=day&&day<=s.to),p=[...l.flatMap(l=>l.p),...(s?[s.c]:[]),...(l.some(l=>l.k==='car'&&l.len>25)||l.some(l=>l.k==='fly')?[]:T.places.filter(p=>d?.r.includes(p.r)&&G.p[p.id]&&s&&km(G.p[p.id],s.c)<90).map(p=>G.p[p.id]))];if(p.length)return fit(p,anim)}
  fit([...drive.flatMap(l=>l.p),...ST.map(s=>s.c)].filter(america),anim)}
function put(){const p=me?.p||planned();if(!p){dot?.remove();dot=null;return}if(!dot){const e=document.createElement('div');e.className='here';e.innerHTML='<i></i>'+SCENE.car;dot=new gl.Marker({element:e,anchor:'center'}).setLngLat(ll(p)).addTo(map)}dot.setLngLat(ll(p));dot.getElement().classList.toggle('live',!!me)}
function refresh(){if(!map)return;ST=stops();if(sel&&!sel.id&&!ST[sel.i])sel=null;if(ready){map.getSource('route')?.setData(lineF());map.getSource('spots')?.setData(FC(spots()));map.getSource('stops')?.setData(stopF());put()}card()}

/* ---------- where we are ---------- */
const stop=()=>{if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null};
function locate(ask){if(!navigator.geolocation)return ask&&say('הדפדפן הזה לא נותן מיקום.');if(ask){follow=true;if(me)jump()}if(watch!==null)return;
  watch=navigator.geolocation.watchPosition(g=>{S.set('trip-geo','1');const first=!me;me={p:[g.coords.latitude,g.coords.longitude]};refresh();if(follow)jump(first)},e=>{if(e.code===1){stop();S.set('trip-geo','');me=null;follow=false;refresh();if(ask)say('המיקום חסום. פותחים אותו בהגדרות האייפון, בשירותי המיקום.')}else if(ask&&!me)say('עוד אין מיקום. נסו שוב תחת כיפת השמיים.')},{enableHighAccuracy:true,maximumAge:10000,timeout:30000})}
const jump=()=>map&&me&&map.easeTo({center:ll(me.p),zoom:Math.max(map.getZoom(),11),offset:[0,(pad().top-pad().bottom)/2],duration:calm?0:800});

const cover=on=>{if(net!==on){net=on;map.getLayer('cover')&&map.setLayoutProperty('cover','visibility',on?'visible':'none')}};
// the page reads right to left, and letters drawn for the map would inherit that and flip their brackets
const upright=()=>{for(const C of[self.HTMLCanvasElement,self.OffscreenCanvas]){const g=C?.prototype.getContext;if(g)C.prototype.getContext=function(...a){const x=g.apply(this,a);if(a[0]==='2d'&&x&&'direction'in x)x.direction='ltr';return x}}};
async function build(el){upright();gl=await import('./lib/maplibre-gl.mjs');gl.setWorkerUrl(new URL('lib/maplibre-gl-worker.mjs',location.href).href);await document.fonts.load('700 16px Heebo','אa').catch(()=>{});ST=stops();
  map=new gl.Map({container:el,style:style(),center:[-103,31],zoom:3,minZoom:1.5,maxZoom:16,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:calm?0:200,localIdeographFontFamily:'Heebo, Arial, sans-serif'});
  map.touchZoomRotate.disableRotation();map.keyboard.disableRotation?.();
  map.on('style.load',()=>{ready=true;put()});map.on('dragstart',()=>{follow=false});
  map.on('error',e=>{if(e.sourceId==='omt'||/openfreemap/.test(e.error?.url||e.error?.message||'')){wait=Date.now()+15000;cover(false)}});
  map.on('sourcedata',e=>{if(e.sourceId==='omt'&&e.tile&&Date.now()>wait&&navigator.onLine)cover(true)});
  map.on('click',e=>{const r=16,q=map.queryRenderedFeatures([[e.point.x-r,e.point.y-r],[e.point.x+r,e.point.y+r]],{layers:['stops','spots']}),d=f=>{const p=map.project(f.geometry.coordinates);return Math.hypot(p.x-e.point.x,p.y-e.point.y)},f=q.sort((a,b)=>d(a)-d(b))[0];sel=f?f.layer.id==='stops'?{i:f.properties.i}:{id:f.properties.id}:null;card()})}

// the map is built once and kept: leaving the screen only puts it aside
let shell=null,building=null;
function mount(host){box=host;const t=today(),was=day;day=t.pre?null:t.d;if(was!==day||!shell){scope=day?'day':'all';sel=null}
  if(!shell){shell=document.createElement('div');shell.id='mapbox';shell.innerHTML=`<div id="map" role="application" aria-label="מפת המסלול"></div><div class="mb"><div class="mr"><div class="ms"></div><button class="mf" data-locate="1" aria-label="איפה אנחנו עכשיו">${AIM}</button></div><div class="mc" role="status"></div><p class="cr" dir="ltr">OpenFreeMap <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p></div>`}
  host.append(shell);const fresh=was!==day;scopes();ST=stops();card();count();
  (building||=build($('map')).then(()=>{aim(false)}).catch(()=>{building=null;map=null;shell.querySelector('#map').innerHTML='';box.querySelector('.mc').innerHTML='<b>המפה לא נטענה</b><p>צריך רשת בפעם הראשונה. אחר כך היא עובדת גם בלי.</p>'})).then(()=>{if(!map||!shell.isConnected)return;map.resize();if(skin!==mood()||day!==drawn){drawn=day;ready=false;map.setStyle(style())}refresh();if(fresh)aim(false);if(S.get('trip-geo'))locate()})}
let drawn=null;
const scopes=()=>{const e=shell.querySelector('.ms');e.innerHTML=day?[['all','כל המסלול'],['day',day===real()?'היום':nice(day).split(', ')[1]]].map(([k,t])=>`<button data-scope="${k}" aria-pressed="${k===scope}">${bi(t)}</button>`).join(''):''};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.scope){scope=d.scope;sel=null;follow=false;scopes();card();map&&aim(true)}else if(d.save)save();else if(d.locate)locate(true);else if(d.mapx){sel=null;card()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(shell?.isConnected&&shell.checkVisibility?.()!==false&&S.get('trip-geo'))locate()});
// the network is back: ask for the streets again
addEventListener('online',()=>{if(map&&ready){wait=0;ready=false;map.setStyle(style(),{diff:false})}});
return{mount,refresh,leave:stop,_:()=>({map,me,progress,total,ST})}};

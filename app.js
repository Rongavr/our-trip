{
const $=i=>document.getElementById(i),app=$('app'),box=$('days'),rail=$('rail'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),T3=(x,y,r='')=>`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${r}`;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
// Hebrew text with each English name, number or time held together left to right
const bi=s=>String(s??'').replace(/[\u200e\u200f\u2066-\u2069]/g,'').split(/([A-Za-z\u00c0-\u024f0-9$#₪](?:[A-Za-z\u00c0-\u024f0-9 .,:;'’&#%$()/+\-–—]*[A-Za-z\u00c0-\u024f0-9$%°)])?)/).map((p,i)=>{if(!(i%2))return esc(p);const x=p.endsWith(')')&&!p.includes('(');return`<bdi dir="ltr">${esc(x?p.slice(0,-1):p)}</bdi>${x?')':''}`}).join('');
const hm=m=>{m=Math.round(m)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},mm=s=>{const[a,b]=s.split(':');return a*60+ +b};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

const altAt=([la,lo,tz],iso,min)=>{const[y,m,d]=iso.split('-'),n=(Date.UTC(y,m-1,d)-Date.UTC(y,0,0))/864e5+min/1440,R=Math.PI/180,B=2*Math.PI*(n-81)/365,dec=23.44*R*Math.sin(B),eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),h=((min+eq+4*(lo-15*tz))/4-180)*R;
  return Math.asin(Math.sin(la*R)*Math.sin(dec)+Math.cos(la*R)*Math.cos(dec)*Math.cos(h))/R};
// wake up where last night was, go to sleep at today's destination
const sun=(d,m)=>{const a=altAt(d.from,d.d,m),b=altAt(d.to,d.d,m),t=clamp((m-660)/120,0,1);return lerp(a,b,t)};
const SKY=[[-16,'#060b22,#101a45 34%,#2a3470 62%'],[-7,'#121b4d,#3b3a7e 34%,#a0587f 62%'],[-1,'#23377a,#7d4784 34%,#ff8f63 62%'],[5,'#28549b,#8a6290 34%,#ffbd74 62%'],[14,'#14559f,#2f78bd 34%,#b3d9ee 62%'],[40,'#0f4a94,#2871ba 34%,#9ccdf0 62%']];
$('sky').innerHTML=SKY.map(s=>`<i style="background:linear-gradient(${s[1]});opacity:0"></i>`).join('');const skies=[...$('sky').children];
const WMO=c=>c===0?'בהיר':c<=2?'מעונן חלקית':c===3?'מעונן':c<=48?'ערפל':c<=67||c>=80&&c<=82?'גשם':c<=77||c===85||c===86?'שלג':'סופת רעמים',isWet=c=>c>=51&&c<=67||c>=80&&c<=82||c>=95;

let T,pages,OFF=0,TRY=[],LOC,EV,FLY,N,W,H,di=0,pick='now',moment=-1,demo=null,L={},wx={};
const clk={x:1050,v:0,t:1050},lensX={x:0,v:0,t:0},car={x:0,v:0},pop={x:0,v:0,t:0};
let drag=null,hot=null,base=1050,lastP=0,slow=0,frames=0;
const spring=(o,k,c,dt)=>{for(let i=0,n=Math.ceil(dt/.008),h=dt/n;i<n;i++){o.v+=(-k*(o.x-o.t)-c*o.v)*h;o.x+=o.v*h}return Math.abs(o.x-o.t)>.05||Math.abs(o.v)>.5};
const hotel=d=>T.hotels[d.h];

function prep(){T.days.forEach((d,i)=>{const p=T.days[i-1],h=hotel(d),k=d.d.slice(5);d.to=LOC[d.r.at(-1)||'']||LOC[''];d.from=p?p.to:d.to;d.bio=T.scenes[d.r.at(-1)||'']||'city';
  if(i-OFF===1||i-OFF===42)d.from=d.to; // these mornings are in the air
  for(let m=1;m<1440;m++){const a=sun(d,m-1),b=sun(d,m);if(a<-.8&&b>=-.8)d.rise=m;if(a>=-.8&&b<-.8)d.set=m}
  const l=(EV[k]||[]).map(e=>({m:mm(e[0]),t:e[1]})),ph=p&&T.hotels[p.h];
  if(ph?.o&&p.h!==d.h&&!l.length)l.push({m:mm(ph.o),t:'יציאה מהחדר'});
  if(h?.i&&p?.h!==d.h)l.push({m:mm(h.i),t:'צ׳ק-אין'});
  d.ev=l.sort((a,b)=>a.m-b.m).slice(0,4);d.all=[...d.ev,{m:d.rise,t:'זריחה',s:1},{m:d.set,t:'שקיעה',s:1}]})}

// time to place: daylight takes most of the width, morning on the right
const U=(d,m)=>{const n=.15;return m<d.rise?m/d.rise*n:m<=d.set?n+(m-d.rise)/(d.set-d.rise)*(1-2*n):1-n+(m-d.set)/(1440-d.set)*n};
const invU=(d,u)=>{const n=.15;return u<n?u/n*d.rise:u<=1-n?d.rise+(u-n)/(1-2*n)*(d.set-d.rise):d.set+(u-1+n)/n*(1440-d.set)};
const X=(d,m)=>W-22-U(d,m)*(W-44),uOf=x=>(W-22-x)/(W-44);
const Yu=u=>{const n=.15;if(u<n||u>1-n){const q=(u<n?n-u:u-1+n)/n;return L.hz+L.dip*Math.sin(q*Math.PI/2)}return L.hz-L.pk*Math.sin((u-n)/(1-2*n)*Math.PI)};
const curve=()=>{let p='';for(let i=0;i<=90;i++)p+=(p?'L':'M')+(W-22-i/90*(W-44)).toFixed(1)+' '+Yu(i/90).toFixed(1);return p};
const shield=(n,what)=>`<svg viewBox="0 0 86 92" role="img" aria-label="${what}"><path d="M43 2C35 9 22 11 12 5 5 15 2 25 5 38c4 23 17 40 38 52 21-12 34-29 38-52 3-13 0-23-7-33C64 11 51 9 43 2z" fill="#fff"/><path d="M10 27c-2 27 12 45 33 57 21-12 35-30 33-57z" fill="#1c3fae"/><path d="M13 9c10 5 22 3 30-3 8 6 20 8 30 3 3 4 4 9 4 14H9c0-5 1-10 4-14z" fill="#c4182b"/><text x="43" y="63" text-anchor="middle" font-size="36" font-weight="800" fill="#fff" font-family="Heebo,Arial">${n}</text></svg>`;
const nice=s=>{const[y,m,d]=s.split('-').map(Number);return 'יום '+['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'][new Date(y,m-1,d).getDay()]+', '+d+'.'+m};

/* ---------- card ---------- */
const nav=(q,t)=>({href:'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(q),t}),toHotel=h=>nav([h.n,h.a].filter(Boolean).join(', '),'ניווט למלון');
const stay=(d,i)=>{const h=hotel(d);return h?{h:h.n,p:[[h.i&&'כניסה מ-'+h.i,h.o&&'יציאה עד '+h.o].filter(Boolean).join(', '),h.c&&'אישור: '+h.c,h.t].filter(Boolean).join('. '),b:toHotel(h)}:{h:i>OFF&&i<41+OFF?'הלינה עוד לא נרשמה':i===42+OFF?'ישנים בבית':'לילה בטיסה',p:''}};
const flight=f=>({h:'טיסה '+f[0],p:[f[3],f[2]&&'אישור: '+f[2]].filter(Boolean).join('. '),b:f[2]?{copy:f[2],t:'העתקת מספר האישור'}:nav('airport','ניווט לשדה התעופה')});
function now(d,i){const f=FLY[d.d.slice(5)],h=hotel(d),n=d.ev.find(e=>e.m>=base),m=base;
  // a fixed stop of that hour, such as the car counter or a second flight, comes before everything else
  const g=(T.now?.[d.d]||[]).find(g=>m>=mm(g.from)&&m<mm(g.to));if(g)return{k:g.k,h:g.h,p:g.p,b:g.copy?{copy:g.copy,t:'העתקת מספר האישור'}:nav(g.q,g.t)};
  if(f&&m<mm(f[1]))return{k:'המראה '+f[1],...flight(f)};
  if(h&&T.days[i-1]?.h!==d.h&&m<1200)return{k:h.i?'היעד הבא, כניסה מ-'+h.i:'היעד הבא',h:h.n,p:d.a?'בדרך: '+d.a:h.a,b:toHotel(h)};
  if(m>=1035)return{h:d.e||'ערב פתוח',p:h?'לינה: '+h.n:'',b:m>=1200||!h?{write:1,t:'כתיבת רגע ביומן'}:toHotel(h)};
  const been=new Set(STORE.list('visited').map(v=>v.id)),p=T.places.filter(p=>d.r.includes(p.r)&&!been.has(p.id)).sort((a,b)=>(a.p!=='חובה')-(b.p!=='חובה'))[0];
  return{k:n?`בהמשך: ${n.t} ${hm(n.m)}`:'',h:d.a||d.t,p:p?'מומלץ: '+p.n+(p.d?'. '+p.d:''):'',b:p?nav(p.n+', '+p.r,p.n.length<20?'ניווט ל-'+p.n:'ניווט למקום המומלץ'):h&&toHotel(h)}}
const VIEW={now:['עכשיו',now],plan:['כל היום',d=>({h:d.a||d.f||d.t,p:[d.a&&d.f,d.e&&'בערב: '+d.e].filter(Boolean).join('. '),b:{whole:1,t:'כל פרטי היום'}})],bed:['המלון',stay],warn:['לשים לב',d=>({h:d.w||'אין משהו מיוחד היום',p:''})]};
// before the flight the first screen is about getting ready
const PRE={now:['הכנות',()=>{const l=pages.prep(),o=l.filter(x=>!x.done);return{h:o[0]?.t||'הכול מוכן',k:l.length?`${l.length-o.length} מתוך ${l.length} הושלמו`:'',p:'',b:{act:'prep',t:'רשימת ההכנות'}}}],
  plan:['הטיסה',()=>{const f=FLY[T.first.slice(5)];return f?{k:nice(T.first)+' בשעה '+f[1],...flight(f)}:{h:nice(T.first),p:'',b:{act:'all',t:'פתיחת הלו״ז'}}}],
  bed:['המלון',()=>{const d=T.days.find(hotel),h=hotel(d);return{k:nice(d.d)+(h.i?', כניסה מ-'+h.i:''),h:h.n,p:h.a,b:toHotel(h)}}],
  warn:['לו״ז',()=>({k:nice(T.first)+' עד '+nice(T.last),h:`${N-OFF} ימים`,p:'',b:{act:'all',t:'פתיחת הלו״ז'}})]};
const views=i=>T.days[i].pre?PRE:VIEW;
const slides=()=>rail.querySelectorAll('.day-s');const fit=b=>{b.classList.remove('fit');b.classList.toggle('fit',b.scrollHeight>b.clientHeight+1)};let S=[],cur=[],ctaKey='';
function cards(anim){for(let i=Math.max(0,di-1);i<=Math.min(N-1,di+1);i++){const c=views(i)[pick][1](T.days[i],i),h=`<div><h2 class="${c.h.length>44?'long':''}">${bi(c.h)}</h2>${c.k?`<p class="when">${bi(c.k)}</p>`:''}${c.p?`<p>${bi(c.p)}</p>`:''}</div>`;
    if(cur[i]!==h){cur[i]=h;const b=S[i].body;b.innerHTML=h;b.scrollTop=0;fit(b);if(anim&&i===di){b.classList.remove('in');void b.offsetWidth;b.classList.add('in')}}}
  const d=T.days[di],b=views(di)[pick][1](d,di).b||now(d,di).b||stay(d,di).b||{href:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(d.r.at(-1)||d.t),t:'פתיחת המפה'},k=JSON.stringify(b);
  if(k!==ctaKey){ctaKey=k;$('cta').innerHTML=b.href?`<a class="go in" target="_blank" rel="noopener" href="${esc(b.href)}"><span>${bi(b.t)}</span></a>`:`<button class="go in" ${b.copy?`data-copy="${esc(b.copy)}"`:`data-${b.act||(b.whole?'whole':'write')}="1"`}><span>${bi(b.t)}</span></button>`}}
function segs(){const k=Object.keys(VIEW);if(!$('seg').children.length)$('seg').innerHTML=k.map(v=>`<button data-pick="${v}">${VIEW[v][0]}</button>`).join('');[...$('seg').children].forEach(b=>{const t=views(di)[b.dataset.pick][0];if(b.textContent!==t)b.textContent=t;b.setAttribute('aria-pressed',b.dataset.pick===pick)});$('seg').style.setProperty('--i',k.indexOf(pick))}

/* ---------- layout, only on load and resize ---------- */
const inset=()=>{const c=getComputedStyle($('eye')),b=getComputedStyle($('sheet'));return[parseFloat(c.top)-(app.classList.contains('clean')?13:4),parseFloat(b.paddingBottom)-14]};
function layout(){W=app.clientWidth;H=app.clientHeight;const[t,b]=inset(),clean=app.classList.contains('clean'),tight=H<620,bh=tight?88:H>780?122:114,ch=8+44+4+bh+4+52+12,tabB=Math.max(10,b-12),cb=tabB+66+10,cy=H-cb-ch,hy=t+(clean?8:52),land=tight?46:78,ay=hy+62,ah=Math.min(300,cy-land-ay);
  const mg=clamp(ah*.33,56,96);L={cy,hy,ay,ah,hz:ah-Math.min(34,ah*.2),land:cy-land-66,off:mg-64};L.pk=L.hz-mg;L.dip=Math.min(L.pk*.36,ah-L.hz+8);
  $('tabs').style.bottom=tabB+'px';$('read').style.top=hy+'px';$('land').style.top=L.land+'px';
  for(const p of['back','front']){$(p).style.width=W+'px';$(p).style.marginInlineEnd=-W+'px'}
  Object.assign($('glass').style,{top:cy+'px',height:ch+'px'});$('seg').style.top=cy+8+'px';$('cta').style.top=cy+ch-64+'px';rail.style.width=N*W+'px';
  const c=curve(),zone=38;let day='';for(let i=0;i<=60;i++){const u=.15+i/60*.7;day+=(i?'L':'M')+(W-22-u*(W-44)).toFixed(1)+' '+Yu(u).toFixed(1)}
  S.forEach((s,i)=>{const d=T.days[i];s.el.style.width=W+'px';s.hd.style.top=hy+'px';Object.assign(s.arc.style,{top:ay+'px',height:ah+'px'});Object.assign(s.body.style,{top:cy+56+'px',height:bh+'px'});
    s.arc.innerHTML=`<svg aria-hidden="true"><path d="M0 ${L.hz}H${W}" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="1 7" stroke-linecap="round"/><path d="${c}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></svg><div class="past"><div><svg aria-hidden="true"><path d="${day}z" fill="#fff" fill-opacity=".14"/><path d="${c}" fill="none" stroke="#fff3c4" stroke-width="4.5" stroke-linecap="round"/></svg></div></div>`+
      `<div class="end" style="left:${W-zone-32}px;top:${L.hz-37}px"><b><bdi dir="ltr">${hm(d.rise)}</bdi></b>זריחה</div><div class="end" style="left:${zone-32}px;top:${L.hz-37}px"><b><bdi dir="ltr">${hm(d.set)}</bdi></b>שקיעה</div>`+
      [d.rise,d.set].map(m=>`<i class="node sm" data-m="${m}" style="left:${X(d,m)}px;top:${L.hz}px"></i>`).join('')+d.ev.map(e=>`<i class="node" data-m="${e.m}" style="left:${X(d,e.m)}px;top:${Yu(U(d,e.m))}px"></i>`).join('')+`<div class="orb"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ffe08a" opacity=".22"/><circle cx="32" cy="32" r="19" fill="#ffe08a" opacity=".4"/><circle cx="32" cy="32" r="12.500" fill="#fff6d2"/></svg><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="#dfe6ff" opacity=".18"/><path d="M36 20a12.500 12.500 0 1 0 8 18 10.500 10.500 0 0 1-8-18z" fill="#eef1ff"/></svg></div>`;
    [s.past,s.orb]=[s.arc.querySelector('.past'),s.arc.querySelector('.orb')];s.in=s.past.firstElementChild;[s.sun,s.moon]=s.orb.children;const x=X(d,clk.x);s.past.style.transform=T3(x,0);s.in.style.transform=T3(-x,0);s.orb.style.transform=T3(x,Yu(U(d,clk.x)));s.moon.style.opacity=sun(d,clk.x)>0?0:1;s.moon._opacity=s.sun._opacity=null});
  S.forEach(s=>fit(s.body));box.scrollTo({left:-di*W,behavior:'instant'});lastP=di;wake()}

/* ---------- one frame: transform and opacity only ---------- */
const bios={};function biome(k){return bios[k]||=(()=>{const e=document.createElement('div');e.innerHTML=SCENE.B[k]().map(h=>`<div class="l">${SCENE.svg(h)}</div>`).join('');$('biomes').append(e);return e})()}
const shift=(p,s)=>((p*s)%SCENE.P+SCENE.P)%SCENE.P-SCENE.P+0;
const sty=(e,k,v)=>{if(e['_'+k]!==v){e['_'+k]=v;e.style[k]=v}};
function weatherAt(d,m){if(demo)return demo;const w=wx[d.d];return w?{t:w.t[Math.floor(m/60)],c:w.c[Math.floor(m/60)],k:w.k[Math.floor(m/60)]}:null}
let mood='',tempKey='';
function paint(dt){
  const p=clamp(Math.abs(box.scrollLeft)/W,0,N-1),i=Math.floor(p),j=Math.min(i+1,N-1),f=p-i,m=clk.x,A=T.days[i],B=T.days[j],a=lerp(sun(A,m),sun(B,m),f);
  let s=SKY.findIndex(k=>k[0]>=a);if(s<0)s=SKY.length;const q=s>0&&s<SKY.length?(a-SKY[s-1][0])/(SKY[s][0]-SKY[s-1][0]):1;skies.forEach((e,n)=>sty(e,'opacity',n===s-1||s===0&&n===0?1:n===s?+q.toFixed(3):0));
  sty($('stars'),'opacity',+clamp((-a-5)/9,0,1).toFixed(2));sty($('dim'),'opacity',+clamp((-a-1)/14,0,.62).toFixed(2));
  const w=weatherAt(T.days[Math.round(p)],m),cover=w?w.c/100:0,lit=clamp((a+8)/14,.15,1);sty($('grey'),'opacity',+(cover*cover*.72*lit).toFixed(2));sty($('clouds'),'opacity',+(cover*lit*.85).toFixed(2));const wet=w&&isWet(w.k)?1:0;sty($('wet'),'opacity',wet*.7);
  const md=a<-5?'night':a<9?'gold':'day';if(md!==mood){app.classList.remove('day','gold','night');app.classList.add(md);mood=md}
  // scenery: far moves least; regions melt into each other
  const roadX=shift(p,150),ka=A.bio,kb=B.bio;biome(ka);biome(kb);for(const k in bios){const e=bios[k],o=k===ka&&k===kb?1:k===ka?1-f:k===kb?f:0;sty(e,'opacity',+o.toFixed(3));sty(e,'visibility',o>.002?'visible':'hidden');if(o>.002){e.children[0].style.transform=T3(shift(p,38),0);e.children[1].style.transform=T3(shift(p,82),0)}}
  $('near').style.transform=T3(roadX,0);
  // the car trails the finger, leans and hops
  const v=(p-lastP)/dt;lastP=p;car.v+=(-190*car.x-13*car.v-clamp(v,-7,7)*330)*dt;car.x=clamp(car.x+car.v*dt,-46,46);
  const cx=W*.5-29+lerp(W*.3,-W*.3,p/(N-1))+car.x,rx=cx+29-roadX,y=SCENE.road(rx),sl=(SCENE.road(rx+14)-SCENE.road(rx-14))/28,hop=Math.min(13,Math.abs(car.v)*.03);
  $('car').style.transform=T3(cx,y-37-hop,` rotate(${(sl*46-clamp(car.v*.05,-11,11)).toFixed(2)}deg)`);for(const g of wheels)g.style.transform=`rotate(${(-(p*150-car.x)*9.5).toFixed(0)}deg)`;
  // arc
  for(const n of new Set([i,j])){const d=T.days[n],e=S[n],u=drag&&n===di?uOf(lensX.x):U(d,m),x=W-22-u*(W-44),yy=Yu(u);e.past.style.transform=T3(x,0);e.in.style.transform=T3(-x,0);e.orb.style.transform=T3(x,yy);const up=clamp((sun(d,m)+2.5)/3,0,1);sty(e.sun,'opacity',+up.toFixed(2));sty(e.moon,'opacity',+(1-up).toFixed(2));sty(e.body,'opacity',+clamp(1-Math.abs(p-n)*2.1,0,1).toFixed(2))}
  // lens
  const o=clamp(pop.x,0,1);sty($('lens'),'opacity',+o.toFixed(2));if(o>.01){const lx=lensX.x,ly=Yu(uOf(lx)),Z=1.7;$('lens').style.transform=T3(lx,L.ay+ly-L.off,` scale(${(.55+.45*pop.x).toFixed(3)})`);zoomIn&&(zoomIn.style.transform=T3(60-lx*Z,60-ly*Z,` scale(${Z})`))}
  const n=Math.round(p);if(n!==di){di=n;if(moment>=0&&n!==TRY[moment].i&&!travel){moment=-1;demo=null;tryRow()}segs();cards();if(!demo)weather()}
  const c=w&&Number.isFinite(w.t)?`${Math.round(w.t)}° ${WMO(w.k)}`:'',tk=di+c;if(tk!==tempKey){tempKey=tk;S[di].sub.innerHTML=bi(nice(T.days[di].d))+(c?', '+bi(c):'')}
}
let raf=0,t0=0,travel=0;const wake=()=>{if(!raf&&T){t0=0;raf=requestAnimationFrame(loop)}};let still=0;
function loop(t){raf=0;const real=t0?(t-t0)/1000:1/60,dt=clamp(real,.004,.034);t0=t;let busy=false;
  if(drag){busy=true;spring(lensX,520,drag.snap?25:42,dt);clk.x=clk.t=clamp(invU(T.days[di],clamp(uOf(lensX.x),0,1)),0,1439);clk.v=0}
  else{if(calm){clk.x=clk.t;clk.v=0}busy=spring(clk,travel?26:60,travel?9.6:13.5,dt);if(!busy){clk.x=clk.t;clk.v=0;travel=0}else clk.x=clamp(clk.x,0,1439);lensX.x=X(T.days[di],clk.x)}
  if(calm){pop.x=pop.t;pop.v=0}else busy=spring({get x(){return pop.x*100},set x(v){pop.x=v/100},get v(){return pop.v},set v(v){pop.v=v},t:pop.t*100},420,26,dt)||busy;
  const before=lastP;paint(dt);if(Math.abs(lastP-before)>1e-5||Math.abs(car.x)>.1||Math.abs(car.v)>1)busy=true;
  // a phone that can't keep up loses the blur, never the motion
  if(real<.2&&++frames>20){slow=slow*.96+(real>.026?1:0)*.04;if(slow>.45&&!app.classList.contains('lite'))app.classList.add('lite')}
  still=busy?0:still+1;if(still<6)raf=requestAnimationFrame(loop)}
box.addEventListener('scroll',wake,{passive:true});
// focusing a field must never push the whole screen
app.addEventListener('scroll',()=>{app.scrollTop=0});

/* ---------- lens with magnetic moments ---------- */
let zoomIn=null,peek=0;const D0=()=>T.days[di];
function aim(e){const r=drag.el.getBoundingClientRect(),d=D0(),fx=clamp(e.clientX-r.left,22,W-22);let best=null,bd=30;for(const v of d.all){const g=Math.abs(X(d,v.m)-fx);if(g<bd){bd=g;best=v}}
  drag.snap=best;lensX.t=best?X(d,best.m)+(fx-X(d,best.m))*.14:fx;
  if(hot!==best){hot=best;S[di].arc.querySelectorAll('.node').forEach(n=>n.classList.toggle('hot',!!best&&+n.dataset.m===best.m));zoomIn.querySelectorAll('.node').forEach(n=>n.classList.toggle('hot',!!best&&+n.dataset.m===best.m))}
  const at=best?best.m:invU(d,clamp(uOf(fx),0,1)),b=$('read').firstElementChild,s=b.nextElementSibling;b.innerHTML=`<bdi dir="ltr">${hm(at)}</bdi>`;s.innerHTML=best?bi(best.t):'';wake()}
box.addEventListener('pointerdown',e=>{const el=e.target.closest('.arc');if(!el||!e.isPrimary||drag||el!==S[di].arc)return;clearTimeout(peek);
  drag={el,id:e.pointerId,t:e.timeStamp};lensX.x=X(D0(),clk.x);lensX.v=0;travel=0;hot=null;const c=el.cloneNode(true);c.querySelector('.orb').remove();c.querySelectorAll('.end').forEach(n=>n.remove());$('zoom').innerHTML='';zoomIn=document.createElement('div');zoomIn.style.cssText=`width:${W}px;height:${L.ah}px`;zoomIn.innerHTML=c.innerHTML;zoomIn.querySelector('.past').remove();$('zoom').append(zoomIn);
  try{el.setPointerCapture(e.pointerId)}catch{}app.classList.add('scrub');pop.t=1;aim(e)});
box.addEventListener('pointermove',e=>drag&&e.pointerId===drag.id&&aim(e));
function drop(e){if(!drag||e.pointerId!==drag.id)return;const hold=e.timeStamp-drag.t<260?1100:350;const mine=drag;clearTimeout(peek);peek=setTimeout(()=>drag===mine&&letGo(),hold);mine.id=-1}
function letGo(){drag=null;hot=null;rail.querySelectorAll('.hot').forEach(n=>n.classList.remove('hot'));app.classList.remove('scrub');pop.t=0;clk.t=base;wake()}
for(const n of['pointerup','pointercancel'])box.addEventListener(n,drop);
box.addEventListener('pointerdown',()=>{if(drag&&drag.id===-1){clearTimeout(peek);letGo()}},true);
const leap=i=>{if(Math.abs(i-di)>3){const k=i+(i>di?-1:1);box.scrollTo({left:-k*W,behavior:'instant'});lastP=k}goDay(i)};
const goDay=i=>box.scrollTo({left:-clamp(i,0,N-1)*W,behavior:calm?'instant':'smooth'});
box.addEventListener('keydown',e=>{const s={ArrowLeft:1,ArrowRight:-1}[e.key];if(s){e.preventDefault();goDay(di+s)}});

/* ---------- weather: real when there is a network, silent when not ---------- */
let asked={};async function weather(){const d=D0(),k=d.d,left=(new Date(k+'T12:00')-Date.now())/864e5;const old=ls('wx-'+k);if(old&&!wx[k])try{wx[k]=JSON.parse(old)}catch{}
  if(left<-1||left>15||asked[k]&&Date.now()-asked[k]<36e5||wx[k]&&Date.now()-wx[k].at<36e5)return wake();asked[k]=Date.now();
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d.to[0]}&longitude=${d.to[1]}&hourly=temperature_2m,weather_code,cloud_cover&timezone=auto&start_date=${k}&end_date=${k}`,{signal:AbortSignal.timeout?.(8000)});if(!r.ok)throw 0;const h=(await r.json()).hourly;if(!(h?.temperature_2m?.length>=24))throw 0;wx[k]={t:h.temperature_2m.map(Number),k:h.weather_code.map(Number),c:h.cloud_cover.map(Number),at:Date.now()};ls('wx-'+k,JSON.stringify(wx[k]))}catch{}wake()}

/* ---------- test row ---------- */
const tryRow=()=>{$('try').innerHTML=TRY.map((t,i)=>`<button data-try="${i}" aria-pressed="${i===moment}">${t.t}</button>`).join('')};
$('eye').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 12C5 6 9 5 12 5s7 1 10 7c-3 6-7 7-10 7S5 18 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
let tt;const say=s=>{$('toast').innerHTML=bi(s);$('toast').classList.add('up');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('up'),2400)};

/* ---------- the sheet: one layer, any content ---------- */
let back;const sh=$('sheet');
const lift=on=>{sh.style.transform=sh.style.transition='';sh.classList.toggle('up',on);sh.inert=!on;$('shade').style.cssText=on?'opacity:.5;pointer-events:auto':'';if(on)$('x').focus({preventScroll:true});else{if(sh.contains(document.activeElement))document.activeElement.blur();back?.isConnected&&back.focus({preventScroll:true})}};
const sheet=(title,html)=>{if(title===null)return lift(false);back=document.activeElement;$('st').innerHTML=bi(title);$('sb').innerHTML=html;$('sb').scrollTop=0;lift(true)};
let sy=null,dy=0,st=0;$('grab').addEventListener('pointerdown',e=>{if(e.target.closest('#x'))return;sy=e.clientY;st=e.timeStamp;dy=0;$('grab').setPointerCapture(e.pointerId);sh.style.transition='none'});
$('grab').addEventListener('pointermove',e=>{if(sy===null)return;const g=e.clientY-sy;dy=g>0?g:g/6;sh.style.transform=T3(0,dy);$('shade').style.opacity=.5*(1-Math.max(0,dy)/sh.offsetHeight)});
for(const n of['pointerup','pointercancel'])$('grab').addEventListener(n,e=>{if(sy===null)return;sy=null;lift(!(dy>110||dy/(e.timeStamp-st+1)>.6))});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lift(false)});$('shade').addEventListener('click',()=>lift(false));

document.addEventListener('pointerdown',e=>{const b=e.target.closest('.go,.keys button,#plus,.btn');if(!b||calm)return;const r=b.getBoundingClientRect(),g=document.createElement('i');g.className='glow';g.style.left=e.clientX-r.left+'px';g.style.top=e.clientY-r.top+'px';b.append(g);setTimeout(()=>g.remove(),600)});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.pick){pick=d.pick;segs();cards(true)}
  else if(d.try){const t=TRY[moment=+d.try];demo=t.w||null;pick='now';segs();tryRow();base=clk.t=t.m;travel=1;leap(t.i);cards();wake()}
  else if(b.id==='eye'){const c=app.classList.toggle('clean');ls('proto-row',c?'':'1');layout()}
  else if(d.copy){try{await navigator.clipboard.writeText(d.copy);say('הועתק: '+d.copy)}catch{say('מספר האישור: '+d.copy)}}
  else if(b.id==='x')lift(false);else if(d.puz){const p=STORE.puzzle(d.puz);p?PUZZLE.open(p,app,{get:STORE.get,set:STORE.set}):say(STORE.info().on?'התשחץ עוד לא הגיע למכשיר. נדרשת רשת לרגע.':'התשחץ מגיע אחרי שמחברים את המכשיר, במסך ההוצאות.')}
  else if(d.whole)pages.whole(T.days[di],di);else if(d.write)pages.moment();else if(d.prep)pages.ready();else if(d.all)pages.schedule()
  else if(d.day){lift(false);demo=null;moment=-1;tryRow();if(pages.page()!=='day')pages.show('day');leap(+d.day);wake()}
  else if(d.home){if(pages.page()!=='day')pages.show('day');else{demo=null;goHome()}}});

/* ---------- start ---------- */
const I={day:'M4 21 9 3M20 21 15 3M12 5v2M12 11v2M12 17v2',pl:'M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 6.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',mo:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',jr:'M5 4h11l3 3v13H5zM8 10h8M8 14h6'},ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
$('tabs').innerHTML=`<button data-home="1" data-page="day" aria-pressed="true">${ic(I.day)}היום</button><button data-page="places" aria-pressed="false">${ic(I.pl)}מקומות</button><button id="plus" aria-label="הוצאה חדשה">${ic('M12 5v14M5 12h14')}</button><button data-page="money" aria-pressed="false">${ic(I.mo)}הוצאות</button><button data-page="log" aria-pressed="false">${ic(I.jr)}יומן</button>`;
{let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;$('stars').innerHTML='<svg viewBox="0 0 400 440" preserveAspectRatio="xMidYMin slice" fill="#fff">'+Array.from({length:90},()=>`<circle cx="${(r()*400).toFixed(0)}" cy="${(r()*430).toFixed(0)}" r="${(.4+r()*1.1).toFixed(1)}" opacity="${(.3+r()*.7).toFixed(1)}"/>`).join('')+'</svg>';
$('clouds').innerHTML=[[60,190,0],[130,130,-24],[200,240,-43],[40,150,-52]].map(([y,w,d])=>`<svg viewBox="0 0 200 74" width="${w}" style="top:${y}px;animation-delay:${d}s;animation-duration:${50+w/6}s"><path d="M24 66C6 66 4 44 24 42 26 22 52 16 64 30 78 4 124 6 130 34 152 24 174 36 170 50 188 52 186 66 172 66z" fill="#fff" fill-opacity=".62" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></svg>`).join('')}
$('wet').innerHTML='<i></i>';$('car').innerHTML=SCENE.car;$('near').innerHTML=SCENE.near();const wheels=[...document.querySelectorAll('#car .w')];
function goHome(){const n=new Date,x=T.days.findIndex(d=>d.d===ymd(n));moment=-1;base=clk.t=n.getHours()*60+n.getMinutes();travel=1;tryRow();leap(x<0?N-1:x);cards();wake()}
/* the trip travels encrypted; the key is made from the passphrase and stays on this phone */
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt());
const open=async(box,raw)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(box.iv)},await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']),b64(box.data))));
const derive=async(box,pass)=>new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(box.salt),iterations:box.iter},await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.trim().toLowerCase().replace(/[\s-]+/g,'-')),'PBKDF2',false,['deriveBits']),256));
async function load(){let r=await fetch('trip.enc.json').catch(()=>null);if(!r?.ok){r=await fetch('trip.json');if(!r.ok)throw 0;return r.json()}
  const box=await r.json(),kept=ls('trip-key');if(kept)try{return await open(box,b64(kept))}catch{}
  return new Promise(done=>{const g=$('gate');g.hidden=false;g.addEventListener('submit',async e=>{e.preventDefault();const m=$('gm'),b=$('gb');b.disabled=true;m.textContent='פותח';try{const k=await derive(box,$('gp').value),t=await open(box,k);ls('trip-key',btoa(String.fromCharCode(...k)));$('gp').blur();g.hidden=true;done(t)}catch{m.textContent='הסיסמה לא נכונה. נסו שוב.';b.disabled=false}})})}
let BASE;const lay=()=>{try{return SHEET.apply(BASE,STORE.plan())}catch{return SHEET.apply(BASE,null)}};
// the sheet changed while the app is open: the same day stays on screen, with the new details
function replan(){if(drag||!S.length)return setTimeout(replan,1000);const n=lay(),by=new Map(n.days.map(d=>[d.d,d]));for(const k of['hotels','places','events','fly','booked_usd','booked_ils','booked_mxn'])T[k]=n[k];EV=T.events;FLY=T.fly;for(const d of T.days)if(!d.pre){const q=by.get(d.d);for(const k of['h','f','w'])d[k]=q[k]}prep();layout();ctaKey='';cards();pages.redraw()}
async function start(st){try{T=await load();BASE=T;T=lay()}catch{say('התוכנית לא נטענה. בדקו חיבור ורעננו.');return}
  TRY=T.demo||[];LOC=T.loc;EV=T.events;FLY=T.fly;
  T.first=T.days[0].d;T.last=T.days.at(-1).d;const left=Math.round((new Date(T.first+'T12:00')-new Date(ymd(new Date)+'T12:00'))/864e5);
  if(left>0){OFF=1;TRY.forEach(t=>t.i++);T.days.unshift({d:ymd(new Date),pre:1,t:left===1?'מחר טסים':left===2?'עוד יומיים לטיול':`עוד ${left} ימים לטיול`,r:[],h:'',f:'',a:'',e:'',w:''})}
  N=T.days.length;prep();if(!ls('proto-row'))app.classList.add('clean');
  $('front').insertAdjacentHTML('beforebegin',T.days.map((d,i)=>`<article class="day-s"><header class="hd">${d.pre?shield(left,left+' ימים לטיסה'):shield(i+1-OFF,'יום '+(i+1-OFF))}<div><h1>${bi(d.t)}</h1><p><span>${bi(nice(d.d))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></p></div><button data-all="1" aria-label="לו״ז הטיול"></button>${T.geo?`<button class="tomap" data-map="1" aria-label="המסלול על המפה">${ic('M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20')}</button>`:''}<button class="topuz" data-puz="${d.pre?T.first:d.d}" aria-label="התשחץ היומי">${ic('M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16M9.300 9.300h5.400v5.400H9.300z')}</button></header><div class="arc" role="img" aria-label="${esc('קשת היום. זריחה '+hm(d.rise)+', שקיעה '+hm(d.set)+d.ev.map(e=>', '+e.t+' '+hm(e.m)).join(''))}"></div><section class="body"></section></article>`).join(''));
  S=[...slides()].map(el=>({el,hd:el.querySelector('.hd'),sub:el.querySelector('.hd p span'),arc:el.querySelector('.arc'),body:el.querySelector('.body')}));rail.prepend($('front'));rail.prepend($('back'));
  pages=PAGES({T,$,bi,esc,nice,ymd,say,sheet,wake,today:()=>T.days[di]});
  const n=new Date,x=T.days.findIndex(d=>d.d===ymd(n));di=x<0?N-1:x;base=n.getHours()*60+n.getMinutes();STORE.on(cards);STORE.onPlan(replan);
  if(st){di=st.di;base=st.base;pick=st.pick;moment=-1}
  clk.t=base;clk.x=calm||st?base:base-150;tryRow();segs();if(!TRY.length)app.classList.add('clean','real');layout();cards();weather();if(T.geo&&location.hash==='#maps')pages.show('places','map');
  new ResizeObserver(()=>{if(app.clientWidth!==W||app.clientHeight!==H)layout()}).observe(app);
  // follows the phone's own clock and date. A new day moves the screen to it, but never under an open form
  let date=ymd(new Date);const busy=()=>drag||sh.classList.contains('up')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
  const tick=back=>{const n=new Date,t=ymd(n);if(t!==date){if(busy())return;const stayed=T.days[di].d===date;
      if(OFF)return location.reload();if(!back&&!stayed){date=t;return}
      date=t;demo=null;return goHome()}
    if(moment<0&&!drag&&T.days[di].d===t){base=clk.t=n.getHours()*60+n.getMinutes();cards();wake()}};
  document.addEventListener('visibilitychange',()=>document.hidden||tick(true));addEventListener('pageshow',e=>e.persisted&&tick(true));setInterval(()=>document.hidden||tick(false),30000)}
const live=window.claude?.hot;live?.snapshot?.(()=>({di,base,pick}));live?.ready?live.ready(d=>start(d&&'di'in d?d:null)):start();
// installed copy: works with no network. Inside Claude the browser refuses this, and the page carries on
if('serviceWorker'in navigator&&!window.claude&&self===top)navigator.serviceWorker.register('sw.js').catch(()=>{});
}

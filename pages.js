// The three other screens and everything that opens from the bottom. app.js hands over the trip and the sheet.
const PAGES=({T,$,bi,esc,nice,ymd,say,sheet,today,wake})=>{
const S=STORE,V=VOICE,MIC='M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21',CUR={USD:'$',MXN:'MX$',ILS:'₪'},CUT={USD:'דולר',MXN:'פזו',ILS:'שקל'},CATS=['אוכל','קניות','דלק ונסיעות','לינה','אטרקציות','אחר'],ORD={'חובה':0,'גבוה':1,'מותנה':2,'אופציה':3};
const NEED=[['תחנת דלק','gas station'],['סופרמרקט','supermarket'],['Target','Target'],['Walmart','Walmart'],['בית מרקחת','pharmacy'],['כביסה','laundromat'],['חניה','parking'],['רופא דחוף','urgent care'],['כספומט','ATM bank'],['ציוד טיולים','outdoor gear store']];
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q),web=u=>/^https:\/\//.test(u||'');
const ltr=s=>`<bdi dir="ltr">${esc(s)}</bdi>`,cash=(n,c)=>ltr(CUR[c]+(+n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})),nis=n=>ltr('₪'+Math.round(n).toLocaleString('en-US'));
const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`,DEL='M9 5h12v14H9l-6-7zM12.500 9.500l5 5M17.500 9.500l-5 5',CHK='M5 13l4.500 4.500L19 7';
const now=()=>ymd(new Date),rates=()=>({USD:3.3058,MXN:.1664,...S.one('settings','rates')}),who=()=>S.get('trip-who')||T.who[0];
// one segmented control for the whole app
const seg=(name,label,opts,val)=>`<div class="seg" role="group" aria-label="${label}" style="--n:${opts.length};--i:${opts.findIndex(o=>o[0]===val)}">${opts.map(o=>`<button type="button" data-seg="${name}" data-v="${esc(o[0])}" aria-pressed="${o[0]===val}">${bi(o[1])}</button>`).join('')}</div>`;
const move=b=>{const g=b.parentElement,l=[...g.children];g.style.setProperty('--i',l.indexOf(b));l.forEach(x=>x.setAttribute('aria-pressed',x===b))};
let page='day',reg='*',cat='',q='',tab='rec',live=null,anchor='me',open='',E=null,J=null,sure=false,dup='';

/* ---------- places ---------- */
const seen=()=>new Set(S.list('visited').map(v=>v.id)),all=()=>[...T.places,...S.list('places').map(p=>({...p,own:1}))];
const regs=()=>[...new Set([...T.days.flatMap(d=>d.r),...T.places.map(p=>p.r)])];
const place=(p,on)=>{const o=open===p.id;return`<li class="${on?'been':''}"><button class="rw" data-open="${esc(p.id)}" aria-expanded="${o}"><span><b>${bi(p.n)}</b><small>${p.p==='חובה'?'<em>חובה</em>, ':''}${bi([p.c,p.t].filter(Boolean).join(', '))}</small></span>${on?`<i class="ok" role="img" aria-label="היינו">${ic(CHK)}</i>`:''}</button>${o?`<div class="more">${p.d?`<p>${bi(p.d)}</p>`:''}<div class="acts">${web(p.m)?`<a class="btn main" target="_blank" rel="noopener" href="${esc(p.m)}">פתיחה במפה</a>`:''}${web(p.w)?`<a class="btn" target="_blank" rel="noopener" href="${esc(p.w)}">לאתר</a>`:''}<button class="btn" data-been="${esc(p.id)}">${on?'ביטול הסימון':'היינו כאן'}</button>${p.own?`<button class="btn" data-rmplace="${esc(p.id)}">מחיקת המקום</button>`:''}</div></div>`:''}</li>`};
function plist(){const s=seen(),base=all().filter(p=>reg==='*'||p.r===reg),cs=[...new Set(base.map(p=>p.c))];if(cat&&!cs.includes(cat))cat='';
  $('pc').innerHTML=['',...cs].map(c=>`<button data-pcat="${esc(c)}" aria-pressed="${c===cat}">${esc(c||'הכול')}</button>`).join('');
  const w=q.trim().toLowerCase(),l=base.filter(p=>(!cat||p.c===cat)&&(!w||[p.n,p.d,p.c].join(' ').toLowerCase().includes(w))).sort((a,b)=>s.has(a.id)-s.has(b.id)||(ORD[a.p]??1)-(ORD[b.p]??1));
  $('pl').innerHTML=l.map(p=>place(p,s.has(p.id))).join('')||`<li class="none">${reg==='*'||base.length?'לא נמצא מקום מתאים.':'אין עדיין המלצות לאזור הזה.'}</li>`}
function need(){const h=stay();if(!h)anchor='me';return`${h?seg('anchor','ליד מה לחפש',[['me','לידי'],['hotel','ליד המלון']],anchor):''}<ul class="ls">${NEED.map(n=>`<li><a class="rw" target="_blank" rel="noopener" href="${esc(maps(n[1]+(anchor==='hotel'&&h?' near '+(h.a||h.n):' near me')))}"><b>${bi(n[0])}</b>${ic('M14 6l-6 6 6 6')}</a></li>`).join('')}</ul>`}
const stay=()=>T.hotels[today().h];
const TABS=[['rec','המלצות'],['need','צריך עכשיו'],...(T.geo?[['map','מפה']]:[])];
function places(){const b=$('b-places'),m=tab==='map';b.classList.toggle('mapped',m);if(m){b.innerHTML=seg('tab','מה להציג',TABS,tab);return(live||=MAP({T,$,bi,esc,nice,ymd,say,today,calm})).mount(b)}live?.leave();
  b.innerHTML=seg('tab','מה להציג',TABS,tab)+(tab==='need'?`<div id="nd">${need()}</div>`:
  `<div class="two"><label><span>אזור</span><select id="pr"><option value="*">כל האזורים</option>${regs().map(r=>`<option value="${esc(r)}">${esc(T.reg[r]||r)}</option>`).join('')}</select></label><label><span>חיפוש</span><input id="pq" type="search" enterkeyhint="search" autocomplete="off"></label></div><div class="cats run" id="pc"></div><ul class="ls" id="pl"></ul><button class="btn wide" data-addplace="1">הוספת מקום</button>`);
  if(tab==='rec'){$('pr').value=reg;$('pq').value=q;plist()}}
function placeForm(){sheet('הוספת מקום',`<form id="pf"><label><span>שם</span><input id="pn" required maxlength="90" autocomplete="off"></label><label><span>למה כדאי</span><input id="pd" maxlength="200" autocomplete="off"></label><label><span>אזור</span><select id="pfr">${regs().map(r=>`<option value="${esc(r)}">${esc(T.reg[r]||r)}</option>`).join('')}</select></label><button class="go">הוספת המקום</button></form>`);$('pfr').value=reg==='*'?today().r.at(-1)||regs()[0]:reg}

/* ---------- expenses ---------- */
const key=e=>(e.day||'')+(e.at||''),ils=l=>l.reduce((s,e)=>s+(+e.ils||0),0),byDay=l=>{const g=[];for(const e of l.filter(e=>e.day).sort((a,b)=>key(b).localeCompare(key(a)))){if(g.at(-1)?.[0].day===e.day)g.at(-1).push(e);else g.push([e])}return g};
function money(){const x=S.list('expenses'),pre=T.booked_usd*3.3058+(T.booked_ils||0)+(T.booked_mxn||0)*.1664,sp=ils(x),sum=pre+sp,mx=Math.max(T.ceil,sum),by=CATS.map(c=>[c,ils(x.filter(e=>(CATS.includes(e.cat)?e.cat:'אחר')===c))]).filter(c=>c[1]).sort((a,b)=>b[1]-a[1]),r=rates();
  $('b-money').innerHTML=`<div class="sum"><h2>${nis(sum)}</h2><p class="${sum>T.base?'bad':''}">${sum<=T.base?`נשארו ${nis(T.base-sum)} עד היעד של ${nis(T.base)}`:sum<=T.ceil?`${nis(sum-T.base)} מעל היעד, ${nis(T.ceil-sum)} עד התקרה`:`${nis(sum-T.ceil)} מעל התקרה של ${nis(T.ceil)}`}</p><div class="bar" aria-hidden="true"><i style="transform:scaleX(${(sum/mx).toFixed(4)})"></i><i class="p" style="transform:scaleX(${(pre/mx).toFixed(4)})"></i><u style="inset-inline-start:${(T.base/mx*100).toFixed(2)}%"></u></div><dl><dt><i class="p"></i>הוזמן מראש</dt><dd>${nis(pre)}</dd><dt><i></i>נרשם בדרך</dt><dd>${nis(sp)}</dd></dl></div>
  ${by.length?`<h2>לפי נושא</h2><dl class="by">${by.map(c=>`<dt>${esc(c[0])}</dt><dd>${nis(c[1])}</dd>`).join('')}</dl>`:''}
  <h2>הרישומים</h2>${byDay(x).map(g=>`<h3><span>${bi(nice(g[0].day))}</span>${nis(ils(g))}</h3><ul class="ls">${g.map(e=>`<li><button class="rw" data-ex="${esc(e.id)}"><span><b>${bi(e.what||e.cat)}</b><small>${esc([e.what&&e.cat,e.who].filter(Boolean).join(', '))}</small></span>${cash(e.amt,e.cur)}</button></li>`).join('')}</ul>`).join('')||'<p class="none">עוד אין רישומים. הוצאה חדשה מוסיפים בכפתור הפלוס.</p>'}
  <h2>מה כבר כלול</h2><p>${bi(T.prenote)}</p>
  <h2>שערי מטבע</h2><form id="rf"><div class="two"><label><span>דולר בשקלים</span><input id="ru" inputmode="decimal" dir="ltr" value="${r.USD}"></label><label><span>פזו בשקלים</span><input id="rm" inputmode="decimal" dir="ltr" value="${r.MXN}"></label></div><button class="btn wide">עדכון השערים</button></form>${link()}`}
const num=s=>{const n=parseFloat(String(s).replace(/,/g,'.').replace(/[^\d.]/g,''));return Number.isFinite(n)?n:0},full=()=>Math.round(num(E.amt)*(1+E.tip/100)*100)/100;
const defCur=d=>d<T.first||d>T.last?'ILS':d>=T.mxn[0]&&d<T.mxn[1]?'MXN':'USD';
function amount(){$('amt').innerHTML=ltr(CUR[E.cur]+(E.amt||'0'));const a=full();$('save').innerHTML=`<span>${a?(E.id?'עדכון ל-':'שמירת ')+cash(a,E.cur):E.id?'עדכון ההוצאה':'שמירת ההוצאה'}</span>`}
function expense(id){const o=id&&S.one('expenses',id);sure=false;dup='';if(o)E={...o,id,amt:String(o.amt),tip:0,edit:1};else if(!E||E.edit||!+E.amt&&!E.what)E={amt:'',tip:0,cat:CATS[0],what:'',who:who(),day:now(),cur:defCur(now())};
  sheet(o?'עריכת הוצאה':'הוצאה חדשה',`<div id="amt"></div><div class="mix">${seg('cur','מטבע',Object.entries(CUT),E.cur)}${seg('who','מי שילם',T.who.map(w=>[w,w]),E.who)}</div><div class="cats">${CATS.map(c=>`<button data-ecat="${c}" aria-pressed="${c===E.cat}">${c}</button>`).join('')}</div>${seg('tip','טיפ',[[0,'בלי טיפ'],[18,'18%'],[20,'20%'],[22,'22%']],E.tip)}<div class="two"><input id="what" aria-label="על מה" placeholder="על מה" maxlength="120" autocomplete="off" enterkeyhint="done"><input id="eday" type="date" aria-label="יום"></div><div class="keys">${[1,2,3,4,5,6,7,8,9,'.',0,'del'].map(k=>`<button data-key="${k}" ${k==='del'?'aria-label="מחיקת ספרה"':''}>${k==='del'?ic(DEL):k}</button>`).join('')}</div><div class="end2"><button class="go" id="save"></button>${o?'<button class="btn" id="rm-ex">מחיקה</button>':''}</div>`);
  $('what').value=E.what||'';$('eday').value=E.day;amount()}
function keep(){if(!E)return;const a=full();if(!a)return say('צריך סכום.');const day=$('eday').value||now(),k=[a,E.cur,day].join();
  if(!E.id&&dup!==k&&S.list('expenses').some(z=>[+z.amt,z.cur,z.day].join()===k)){dup=k;return say('כבר רשום אותו סכום באותו יום. לחיצה נוספת תשמור אותו שוב.')}
  const old=E.id&&S.one('expenses',E.id),same=old&&old.amt===a&&old.cur===E.cur,v={amt:a,cur:E.cur,ils:same?old.ils:Math.round(a*(E.cur==='ILS'?1:rates()[E.cur])*100)/100,cat:E.cat,what:$('what').value.trim(),who:E.who,day,at:old?.at||new Date().toISOString()};
  if(!S.put('expenses',E.id,v))return say('לא נשמר, אין מקום פנוי בטלפון.');E=null;sheet(null);say('נשמר: '+CUR[v.cur]+a.toFixed(2))}

/* ---------- journal ---------- */
function log(){const l=S.list('journal'),w=V.waiting();$('b-log').innerHTML=`<div class="two"><button class="btn main" data-rec="1">${ic(MIC)}הקלטה</button><button class="btn" data-jr="">כתיבת רגע</button></div>${w?`<p class="none">${w===1?'הקלטה אחת מחכה':w+' הקלטות מחכות'} לרשת. ${S.info().on?(w===1?'היא תעלה':'הן יעלו')+' כשהאפליקציה תהיה פתוחה.':'צריך לחבר את הטלפון במסך הוצאות.'}</p>`:''}${byDay(l).map(g=>`<h3><span>${bi(nice(g[0].day))}</span></h3><ul class="ls">${g.map(j=>`<li><button class="rw jr" data-jr="${esc(j.id)}"><span><small>${esc(j.who)}</small>${j.voice?`<b class="vo">${ic(MIC)}<span>הקלטה${j.voice.sec?', '+ltr(clock(j.voice.sec)):''}</span></b>`:''}${j.text?`<q>${bi(j.text)}</q>`:''}</span></button></li>`).join('')}</ul>`).join('')||'<p class="none">עוד אין כאן כלום. מה הפתיע, מה הצחיק, מה השתבש.</p>'}`}
function moment(id){const o=id&&S.one('journal',id);sure=false;J=o?{...o,id}:{who:who(),day:today().d,text:S.get('trip-draft')||''};
  const v=J.voice;sheet(v?'הקלטה':o?'עריכת רגע':'רגע חדש',`<form id="jf">${v?`<div id="ja"><p class="none">טוען את ההקלטה</p></div>`:''}<div class="two"><input id="jday" type="date" aria-label="יום">${seg('jwho','מי כותב',T.who.map(w=>[w,w]),J.who)}</div><textarea id="jt" rows="${v?3:7}" ${v?'placeholder="אפשר להוסיף כמה מילים"':'required'} maxlength="4000" aria-label="מה קרה"></textarea><div class="end2"><button class="go">${v?'שמירה':'שמירת הרגע'}</button>${o?'<button type="button" class="btn" id="rm-jr">מחיקה</button>':V.can()?`<button type="button" class="btn" data-rec="1">${ic(MIC)}הקלטה</button>`:''}</div></form>`);$('jt').value=J.text||'';$('jday').value=J.day;
  if(v)V.get(v.f).then(b=>{if(J?.voice?.f!==v.f||!$('ja'))return;URL.revokeObjectURL(heard);heard=URL.createObjectURL(b);$('ja').innerHTML=`<audio controls preload="auto" src="${heard}"></audio>`}).catch(()=>{if($('ja'))$('ja').innerHTML='<p class="none">ההקלטה עוד לא כאן. היא תגיע מהטלפון השני כשתהיה רשת בשניהם.</p>'})}
// recording starts with the press. Closing the sheet, a phone call and leaving the app all save what was said so far
let heard='',stop=null,asking=false,file=false;const MAX=180,clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
async function keepVoice(blob,sec,at){try{const f=await V.add(blob);if(!S.put('journal','',{text:'',voice:{f,sec},day:today().d,at,who:who()})){V.remove(f);throw 0}say('ההקלטה נשמרה ביומן.');V.send()}catch{say('לא נשמר, אין מקום פנוי בטלפון.')}}
const fileRow=()=>`<label class="btn wide">הוספת קובץ קול<input id="vf" type="file" accept="audio/*,.m4a" hidden></label>`;
async function rec(){if(stop||asking)return;file=false;const at=new Date().toISOString();
  sheet('הקלטה',`<div id="rec"><p id="rt" role="timer">0:00</p><p id="rm" role="status">${V.can()?'מחכה למיקרופון':'אי אפשר להקליט כאן. אפשר להקליט ב-Voice Memos ולהוסיף את הקובץ.'}</p></div>${V.can()?`<button class="go" id="rs" disabled><span>סיום ושמירה</span></button>`:''}${fileRow()}`);
  if(!V.can())return;asking=true;const mine=$('rec'),open=()=>mine.isConnected&&$('sheet').classList.contains('up');
  try{const s=await V.record({max:MAX,tick(n,ok){if(!open())return stop?.();$('rt').textContent=clock(n);$('rm').textContent=!ok&&n>4?'המיקרופון לא מגיב. אפשר לסגור את האפליקציה לגמרי ולפתוח, או להוסיף קובץ קול.':n>MAX-20?'עוד רגע נגמר הזמן':'מקליט'},
      end(blob,sec){stop=null;if(file)return;if(open())sheet(null);if(blob)keepVoice(blob,sec,at);else say('לא נקלט קול. נסו שוב.')}});
    stop=s;if(!open())return s();mine.classList.add('on');$('rs').disabled=false}
  catch(e){stop=null;if(open())$('rm').textContent=e?.name==='NotAllowedError'?'אין אישור למיקרופון. מאשרים בחלון שנפתח, או בהגדרות האייפון.':'המיקרופון לא נפתח. אפשר לסגור את האפליקציה לגמרי ולפתוח, או להוסיף קובץ קול.'}
  finally{asking=false}}
const lengthOf=f=>new Promise(ok=>{const a=new Audio(),u=URL.createObjectURL(f),out=n=>{URL.revokeObjectURL(u);ok(Number.isFinite(n)?Math.round(n):0)};a.onloadedmetadata=()=>out(a.duration);a.onerror=()=>out(0);setTimeout(()=>out(0),3000);a.src=u});
async function fromFile(f){if(!f)return;if(f.size>2e7)return say('הקובץ גדול מדי. עד 20 מגה.');const n=await lengthOf(f);sheet(null);await keepVoice(f,n,new Date().toISOString())}

/* ---------- the whole day ---------- */
function whole(d,i){const h=T.hotels[d.h],rows=[['קבוע',[d.f,...(T.fixed||[]).filter(f=>f.day===d.d).sort((a,b)=>a.time.localeCompare(b.time)).map(f=>f.time+' '+f.text)].filter(Boolean)],['ביום',[d.a]],['בערב',[d.e]],['לינה',h?[h.n,h.a,[h.i&&'כניסה מ-'+h.i,h.o&&'יציאה עד '+h.o].filter(Boolean).join(', '),h.c&&'אישור: '+h.c,h.t]:[]],['לשים לב',[d.w]]];
  sheet(d.t,`<div class="whole">${rows.map(([k,l])=>(l=l.filter(Boolean)).length?`<h2>${k}</h2>${l.map(t=>`<p>${bi(t)}</p>`).join('')}`:'').join('')||'<p>יום פתוח, אין תוכנית קבועה.</p>'}</div>`)}

/* ---------- all the days, and what to do before the first one ---------- */
function schedule(){const at=today().d;sheet('לו״ז הטיול',`<ul class="ls">${T.days.map((d,i)=>d.pre?'':`<li><button class="rw" data-day="${i}" ${d.d===at?'aria-current="date"':''}><i class="n">${i+1-(T.days[0].pre?1:0)}</i><span><b>${bi(d.t)}</b><small>${[nice(d.d),T.hotels[d.h]?.n].filter(Boolean).map(bi).join(', ')}</small></span></button></li>`).join('')}</ul>`);
  const c=$('sb').querySelector('[aria-current]');if(c)$('sb').scrollTop=c.offsetTop-$('sb').offsetTop-120}
const prep=()=>{const s=new Map(S.list('prep').map(x=>[x.id,x])),l=(T.pre||[]).map((t,i)=>({id:'t'+i,t,done:!!(s.get('t'+i)?.done??T.predone?.includes(i))}));for(const x of s.values())if(x.own)l.push(x);return l};
const plan=()=>prep().map(x=>`<li class="${x.done?'been':''}"><button class="rw" role="checkbox" aria-checked="${!!x.done}" data-tick="${esc(x.id)}"><i class="tick">${x.done?ic(CHK):''}</i><span><b>${bi(x.t)}</b></span></button></li>`).join('');
const ready=()=>sheet('הכנות לטיסה',`<ul class="ls" id="rl">${plan()}</ul><form id="of" class="add"><input id="on" aria-label="מה עוד להכין" placeholder="מה עוד להכין" maxlength="120" autocomplete="off" enterkeyhint="done"><button class="btn">הוספה</button></form>`);

/* ---------- the other phone ---------- */
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'ממש עכשיו':m<60?`לפני ${m} דקות`:m<1440?`לפני ${Math.round(m/60)} שעות`:'ב'+nice(ymd(new Date(t)))};
function link(){const s=S.info();if(!s.can)return'';const t=!s.on?'המכשיר הזה עוד לא מחובר. מה שנרשם כאן נשמר רק בו.':s.state==='auth'?'מפתח הגישה לא מתקבל. צריך להדביק אותו שוב.':s.state==='key'?'רישום מהטלפון השני לא נפתח. צריך אותה סיסמה בשניהם.':(s.state==='wait'?'אין חיבור כרגע. הרישומים שמורים כאן ויעברו כשתהיה רשת.':'מחובר.')+(s.at?' עודכן '+ago(s.at)+'.':'');
  const p=S.plan(),bad=p?.skipped||[];
  return`<h2>חיבור בין המכשירים</h2><p>${bi(t)}</p>${p?`<p>${bi('השינוי האחרון מהגיליון נקלט '+ago(p.at)+'.')}</p>`:''}${bad.length?`<p>שורות בגיליון שלא נקלטו: ${bad.slice(0,5).map(b=>bi(b.id)+', '+bi(b.why)).join('. ')}${bad.length>5?`. ועוד ${bad.length-5}`:''}.</p>`:''}<button class="btn wide" data-link="1">${s.on?'החלפת מפתח הגישה':'חיבור המכשיר הזה'}</button>${s.on?'<button class="btn wide" data-copykey="1">העתקת המפתח לאייפד</button>':''}`}
const linkForm=()=>sheet('חיבור המכשיר',`<form id="lf"><label><span>מפתח גישה</span><input id="lk" type="password" dir="ltr" required autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><button class="go">חיבור</button></form>`);

/* ---------- moving between them ---------- */
const DRAW={places,money,log},app=$('app');
function show(p,at){const from=page;page=p;document.querySelectorAll('#tabs [data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===p));
  if(p==='places'&&from!=='places'){const r=today().r.at(-1)||'*';if(r!==reg){reg=r;cat='';q=''}open='';tab=at||'rec'}else if(at)tab=at;if(p!=='places')live?.leave();
  for(const k in DRAW){const e=$('p-'+k),on=k===p;if(on){DRAW[k]();e.lastElementChild.scrollTop=0}e.classList.toggle('on',on);e.inert=!on}
  app.classList.toggle('paged',p!=='day');$('days').inert=p!=='day';wake()}
// a change from the other phone never redraws a field that is being typed in
const redraw=()=>{if($('rl'))$('rl').innerHTML=plan();if(page==='day')return;if(page==='places'&&tab==='map')return live?.refresh();const a=document.activeElement,box=$('b-'+page);if(box.contains(a)&&/INPUT|SELECT/.test(a.tagName)){if(page==='places'&&tab==='rec')plist();return}const y=box.scrollTop;DRAW[page]();box.scrollTop=y};S.on(redraw);
const confirmed=(b,t)=>{if(sure)return true;sure=true;b.textContent=t;return false};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.page)show(d.page);else if(d.map)show('places','map');
  else if(d.seg){move(b);const v=d.v;({cur:()=>{E.cur=v;amount()},who:()=>{E.who=v;S.set('trip-who',v)},jwho:()=>{J.who=v;S.set('trip-who',v)},tip:()=>{E.tip=+v;amount()},tab:()=>{tab=v;setTimeout(places,calm?0:180)},anchor:()=>{anchor=v;setTimeout(()=>$('nd')&&($('nd').innerHTML=need()),calm?0:180)}})[d.seg]()}
  else if('pcat'in d){cat=d.pcat;const x=$('pc').scrollLeft;plist();$('pc').scrollLeft=x}
  else if(d.open){open=open===d.open?'':d.open;plist();$('pl').querySelector(`[data-open="${CSS.escape(d.open)}"]`)?.focus({preventScroll:true})}
  else if(d.been){const on=seen().has(d.been);if(!on)open='';S.put('visited',d.been,on?null:{day:now(),who:who()})||say('הסימון לא נשמר.')}
  else if(d.rmplace){if(confirmed(b,'למחוק את המקום?')){sure=false;open='';S.put('places',d.rmplace,null)}}
  else if(d.tick){const x=prep().find(x=>x.id===d.tick);S.put('prep',x.id,{t:x.t,done:!x.done,...(x.own?{own:1}:{})})||say('הסימון לא נשמר.')}
  else if(d.addplace)placeForm();else if(d.link)linkForm();else if(d.copykey)(navigator.clipboard?.writeText(S.get('trip-sync')||'')??Promise.reject()).then(()=>say('הועתק. מדביקים באייפד, ולא בשום מקום אחר.')).catch(()=>say('ההעתקה לא הצליחה.'))
  else if(b.id==='plus')expense();else if(d.ex)expense(d.ex);else if('jr'in d)moment(d.jr);else if(d.rec)rec();else if(b.id==='rs')stop?.()
  else if(d.ecat){E.cat=d.ecat;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(d.key){const k=d.key;let a=E.amt;if(k==='del')a=a.slice(0,-1);else if(k==='.'?!a.includes('.'):!/\.\d\d$/.test(a)&&a.length<8)a=(a==='0'&&k!=='.'?'':a)+(k==='.'&&!a?'0.':k);E.amt=a;amount();const s=$('amt');s.classList.remove('bump');void s.offsetWidth;s.classList.add('bump')}
  else if(b.id==='save')keep()
  else if(b.id==='rm-ex'){if(confirmed(b,'למחוק?')){S.put('expenses',E.id,null);E=null;sheet(null);say('ההוצאה נמחקה.')}}
  else if(b.id==='rm-jr'){if(confirmed(b,'למחוק?')){S.put('journal',J.id,null);if(J.voice)V.remove(J.voice.f);J=null;sheet(null);say('הרגע נמחק.')}}});
document.addEventListener('click',e=>{if(e.target.id!=='vf')return;file=true;stop?.();const m=$('rm');if(m){m.textContent='בוחרים קובץ קול';$('rec').classList.remove('on');$('rs')?.setAttribute('disabled','')}});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('input',e=>{const t=e.target;if(t.id==='pq'){q=t.value;plist()}else if(t.id==='what')E.what=t.value;else if(t.id==='jt'&&!J.id)S.set('trip-draft',t.value)});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='pr'){reg=t.value;cat='';open='';plist();t.blur()}else if(t.id==='eday')E.day=t.value||now();else if(t.id==='vf')fromFile(t.files[0])});
document.addEventListener('submit',e=>{const id=e.target.id;if(!['pf','jf','rf','lf','of'].includes(id))return;e.preventDefault();document.activeElement?.blur?.();
  if(id==='pf'){const n=$('pn').value.trim(),r=$('pfr').value;if(!n)return;if(!S.put('places','',{n,d:$('pd').value.trim(),r,c:'הוספנו',p:'גבוה',t:'',m:maps(n+', '+r)}))return say('המקום לא נשמר.');reg=r;cat='';q='';sheet(null);places();say('המקום נוסף.')}
  else if(id==='jf'){const text=$('jt').value.trim();if(!text&&!J.voice)return;if(!S.put('journal',J.id,{text,...(J.voice?{voice:J.voice}:{}),day:$('jday').value||now(),at:J.at||new Date().toISOString(),who:J.who}))return say('לא נשמר, אין מקום פנוי בטלפון.');if(!J.id)S.set('trip-draft','');sheet(null);say('הרגע נשמר ביומן.')}
  else if(id==='of'){const t=$('on').value.trim();if(t&&S.put('prep','',{t,done:false,own:1}))$('on').value=''}
  else if(id==='rf'){const u=num($('ru').value),m=num($('rm').value);if(!u||!m)return say('צריך שני שערים.');S.put('settings','rates',{USD:u,MXN:m})&&say('השערים עודכנו, לרישומים חדשים בלבד.')}
  else{S.connect($('lk').value.trim()).then(()=>{const s=S.info().state;say(s==='ok'?'המכשיר מחובר.':s==='auth'?'המפתח לא התקבל.':'אין חיבור כרגע. ננסה שוב כשתהיה רשת.');redraw()});sheet(null)}});
S.setup(T.sync);
return{redraw,show,moment,whole,prep,ready,schedule,page:()=>page}};

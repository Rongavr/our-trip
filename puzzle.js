// The daily crossword. Clues are written inside the squares, as in a newspaper. Works on what is saved on the phone.
const PUZZLE=(()=>{
const N=16,B=80,F={ך:'כ',ם:'מ',ן:'נ',ף:'פ',ץ:'צ'},el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const DOWN={D:1,LD:1,RD:1},RANK=['UL','L','LD','RD','D','DL'];
const cells=w=>Array.from({length:w[3]},(_,i)=>w[0]?(w[1]+i)*N+w[2]:w[1]*N+w[2]+i);
// a puzzle that is broken is never shown and never replaces a good one
const ok=p=>!!p&&typeof p.t==='string'&&/^\d{4}-\d\d-\d\d$/.test(p.d)&&Array.isArray(p.g)&&p.g.length===N&&p.g.every(l=>typeof l==='string'&&/^[#א-ת]{16}$/.test(l))&&Array.isArray(p.w)&&p.w.length>40&&p.w.every(w=>Array.isArray(w)&&typeof w[4]==='string'&&w[4]&&RANK.includes(w[7])&&cells(w).every(i=>i<N*N&&p.g[i/N|0][i%N]!=='#')&&p.g[w[5]]?.[w[6]]==='#');
// a hardware keyboard set to English still writes Hebrew letters, by the place of the key
const KEY=Object.fromEntries([...'קראטונמפשדגכעיחלכפזסבהנמצתצ'].map((l,i)=>[[...'ERTYUIOPASDFGHJKL','Semicolon','Quote',...'ZXCVBNM','Comma','Period'][i],l]));
let root,io,P,G,W,st,cur,wi,k,fit,back,done,home;
// a tablet gets the whole window, not the phone-wide column of the app, and a board that can be read and written on without zooming
const wide=()=>innerWidth>=700&&innerHeight>=600,roomy=()=>fit>=.5;
function place(){const w=wide(),h=w?document.body:home;root.classList.toggle('wide',w);if(root.parentNode!==h)h.append(root);home.inert=w}
const $=s=>root.querySelector(s),save=()=>io.set('tz-mine-'+P.d,JSON.stringify(st));
function shell(){root=el('section');root.id='tz';root.setAttribute('role','dialog');root.setAttribute('aria-labelledby','tz-t');
  root.innerHTML='<header><button data-z="x" aria-label="סגירה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h2 id="tz-t"></h2><button data-z="all"></button><button data-z="letter">גילוי אות</button><button data-z="check">בדיקה</button></header><div class="v" dir="ltr"><div class="z"><div class="b"></div></div></div><div class="c"><button data-z="prev" aria-label="ההגדרה הקודמת">›</button><p role="status"></p><button data-z="next" aria-label="ההגדרה הבאה">‹</button></div><div class="k" dir="ltr"></div>';
  for(const row of['קראטופ⌫','שדגכעיחל','זסבהנמצת']){const d=el('div');for(const ch of row){const b=el('button',ch==='⌫'?'f':'',ch);b.type='button';b.dataset[ch==='⌫'?'z':'l']=ch==='⌫'?'del':ch;if(ch==='⌫')b.setAttribute('aria-label','מחיקה');d.append(b)}$('.k').append(d)}
  root.addEventListener('click',e=>{const b=e.target.closest('[data-z],[data-l],[data-q],[data-i]');if(!b)return;const d=b.dataset;
    if(d.l)type(d.l);else if(d.q)near(()=>pick(+d.q));else if(d.i)near(()=>tap(+d.i));
    else({x:close,all:()=>zoom((near.all=k>fit*1.15)?fit:near.k||1),letter:()=>type(G[cur]),check,prev:()=>pick(wi-1),next:()=>pick(wi+1),del})[d.z]()});
  // two fingers change the size of the board, one finger moves it
  const v=$('.v');let t0;const two=e=>{const[a,b]=e.touches,r=v.getBoundingClientRect();return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top}};
  v.addEventListener('touchstart',e=>{if(e.touches.length===2)t0={...two(e),k}},{passive:true});
  v.addEventListener('touchmove',e=>{if(e.touches.length!==2||!t0)return;e.preventDefault();const t=two(e);size(t0.k*t.d/t0.d,t.x,t.y)},{passive:false});
  v.addEventListener('touchend',()=>{if(t0){t0=null;if(k>fit*1.15){near.k=k;io.set('tz-size',k)}label()}});root.addEventListener('gesturestart',e=>e.preventDefault());
  addEventListener('keydown',e=>{if(!root.isConnected||e.metaKey||e.ctrlKey||e.altKey)return;const go={ArrowLeft:[0,1],ArrowRight:[0,-1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key],c=F[e.key]||(/^[א-ת]$/.test(e.key)?e.key:/^[a-z;',.]$/i.test(e.key)?KEY[e.code.replace('Key','')]:'');
    if(c)type(c);else if(go)step(...go);else if(e.key==='Enter'||e.key==='Tab')pick(wi+(e.shiftKey?-1:1));else if(e.key===' ')tap(cur);else if(e.key==='Backspace')del();else if(e.key==='Escape')close();else return;e.preventDefault();e.stopPropagation()},true);
  addEventListener('resize',()=>{if(root.isConnected){const was=k<=fit*1.15,h=root.parentNode;place();measure();if(h!==root.parentNode)fill();if(was&&(roomy()||near.all)||k<fit)size(fit);else if(was)size(near.k);label();see(true)}})}
const label=()=>{$('[data-z=all]').textContent=k>fit*1.15?'כל הלוח':'הגדלה'};
const measure=()=>{const v=$('.v');fit=Math.min(v.clientWidth,v.clientHeight)/(N*B+2)};
// keeps the point under the fingers in place
function size(n,x,y){const v=$('.v'),z=$('.z'),o=k||1;x??=v.clientWidth/2;y??=v.clientHeight/2;const px=(v.scrollLeft+x-z.offsetLeft)/o,py=(v.scrollTop+y-z.offsetTop)/o;k=Math.max(fit,Math.min(1.6,n));
  z.style.width=z.style.height=(N*B+2)*k+'px';$('.b').style.transform=`scale(${k})`;v.scrollLeft=px*k-x+z.offsetLeft;v.scrollTop=py*k-y+z.offsetTop}
function zoom(n){size(n);label();if(k>fit*1.15)see(true)}
// a tap on the small whole board first brings that place close
function near(f){const small=k<=fit*1.15&&!roomy();f();if(small)zoom(near.k||1)}
function see(whole){if(k<=fit*1.15)return;const v=$('.v'),s=B*k,w=W[wi],l=whole?[...cells(w),w[5]*N+w[6]]:[cur],x=l.map(i=>(N-1-i%N)*s),y=l.map(i=>(i/N|0)*s),cx=(N-1-cur%N)*s,cy=(cur/N|0)*s,vw=v.clientWidth,vh=v.clientHeight,m=whole?6:s*.5;
  const to=(at,size,lo,hi,c)=>{if(hi-lo+2*m>size){lo=Math.max(lo,c-size*.5);hi=Math.min(hi,lo+size-2*m)}return lo-m<at?lo-m:hi+m>at+size?hi+m-size:at};
  // a word longer than the screen: its clue and first letters win, then the letter being written
  let L,T;if(whole){const q=[w[5]*N+w[6],cur],qx=q.map(i=>(N-1-i%N)*s),qy=q.map(i=>(i/N|0)*s),wide=Math.max(...x)+s-Math.min(...x)+2*m>vw,tall=Math.max(...y)+s-Math.min(...y)+2*m>vh;
    L=wide?to(v.scrollLeft,vw,cx-s*1.2,Math.min(Math.max(...qx)+s,cx-s*1.2+vw-2*m),cx):to(v.scrollLeft,vw,Math.min(...x),Math.max(...x)+s,cx);T=tall?to(v.scrollTop,vh,Math.max(Math.min(...qy),cy+s*2.2-vh+2*m),cy+s*2.2,cy):to(v.scrollTop,vh,Math.min(...y),Math.max(...y)+s,cy)}
  else{L=to(v.scrollLeft,vw,cx,cx+s,cx);T=to(v.scrollTop,vh,cy,cy+s,cy)}
  v.scrollTo({left:L,top:T,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
function arrow(x,y,kind,f){const t=8,m=y+B*f,cx=x+B/2,tri=(a,b,dx,dy)=>`<path d="M${a+dx*t} ${b+dy*t}L${a-dy*t*.75} ${b+dx*t*.75}L${a+dy*t*.75} ${b-dx*t*.75}Z"/>`,ln=(...p)=>`<path class="l" d="M${p.map(q=>q.join(' ')).join('L')}"/>`;
  return{L:()=>tri(x,m,-1,0),D:()=>tri(cx,y+B,0,1),DL:()=>ln([cx+13,y+B],[cx+13,y+B+10],[cx+4,y+B+10])+tri(cx+4,y+B+10,-1,0),UL:()=>ln([cx+13,y],[cx+13,y-10],[cx+4,y-10])+tri(cx+4,y-10,-1,0),LD:()=>ln([x,m],[x-10,m],[x-10,m+7])+tri(x-10,m+7,0,1),RD:()=>ln([x+B,m],[x+B+10,m],[x+B+10,m+7])+tri(x+B+10,m+7,0,1)}[kind]()}
function board(){const b=$('.b');b.replaceChildren();let ar='';
  for(let i=0;i<N*N;i++){const x=(N-1-i%N)*B,y=(i/N|0)*B,at=e=>{e.style.left=x+'px';e.style.top=y+'px';b.append(e);return e};
    if(G[i]!=='#'){const e=at(el('button','w'));e.dataset.i=i;continue}
    const q=W.map((w,j)=>j).filter(j=>W[j][5]*N+W[j][6]===i).sort((a,c)=>RANK.indexOf(W[a][7])-RANK.indexOf(W[c][7])),e=at(el('div','q'));
    q.forEach((j,n)=>{const c=el('button','');c.dataset.q=j;c.append(el('span','',(q.length>1&&W[j][8]||W[j][4]).replace(/([?!.…])(?=[״,])/g,'$1\u2060').replace(/([^ ])״(?=,)/g,'$1״\u2060').replace(/___(?=[^ ])/g,'___\u2060')));e.append(c);ar+=arrow(x,y,W[j][7],(n+.5)/q.length)})}
  b.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 ${N*B} ${N*B}" width="${N*B}" height="${N*B}" aria-hidden="true">${ar}</svg>`);fill()}
function fill(){for(const c of root.querySelectorAll('.q button')){const s=c.firstChild,h=c.clientHeight-2;let lo=6,hi=wide()?21:17;while(hi-lo>.3){const f=(lo+hi)/2;s.style.fontSize=f+'px';if(s.offsetHeight<=h&&s.scrollWidth<=s.clientWidth)lo=f;else hi=f}s.style.fontSize=lo+'px'}}
function draw(mark){const w=W[wi],on=new Set(cells(w)),q=$('.c p');for(const e of root.querySelectorAll('.w')){const i=+e.dataset.i,l=st[i]||'';if(e.textContent!==l)e.textContent=l;e.className='w'+(i===cur?' cur':on.has(i)?' on':'')+(mark&&l?l===G[i]?' ok':' bad':'');e.setAttribute('aria-label',`שורה ${(i/N|0)+1}, טור ${i%N+1}, ${l||'ריק'}`)}
  for(const e of root.querySelectorAll('.q button'))e.className=+e.dataset.q===wi?'on':'';q.textContent=w[4];q.append(el('small','',w[3]+' אותיות, '+(w[0]?'מלמעלה למטה':'מימין לשמאל')))}
const note=s=>{$('.c p').textContent=s};
function pick(i){wi=(i+W.length)%W.length;const c=cells(W[wi]);cur=c.find(x=>!st[x])??c[0];draw();see(true)}
function tap(i){const a=W.map((w,j)=>j).filter(j=>cells(W[j]).includes(i));if(!a.length)return;wi=cur===i&&a.length>1?a[(a.indexOf(wi)+1)%a.length]:a.includes(wi)?wi:a[0];cur=i;draw();see()}
const solved=()=>[...G].every((c,i)=>c==='#'||st[i]===c);
function type(ch){const c=cells(W[wi]),n=c.indexOf(cur);st[cur]=ch;const was=done;done=solved();if(n<c.length-1)cur=c[n+1];const kept=save();draw();see();if(done&&!was)note('פתרתם הכול. כל הכבוד!');else if(kept===false)note('אין מקום פנוי במכשיר, האותיות לא נשמרות.')}
function del(){const c=cells(W[wi]),n=c.indexOf(cur);if(!st[cur]&&n>0)cur=c[n-1];delete st[cur];done=false;save();draw();see()}
// arrow keys go to the next white square that way, over the clues
function step(dr,dc){let r=cur/N|0,c=cur%N;do{r+=dr;c+=dc}while(r>=0&&r<N&&c>=0&&c<N&&G[r*N+c]==='#');if(r<0||r>=N||c<0||c>=N)return;const i=r*N+c,a=W.map((w,j)=>j).filter(j=>cells(W[j]).includes(i));if(!a.length)return;wi=a.find(j=>!!W[j][0]===!!dr)??a[0];cur=i;draw();see()}
function check(){const b=Object.keys(st).filter(i=>st[i]!==G[i]).length;draw(true);note(b?(b===1?'אות אחת לא נכונה, מסומנת באדום.':b+' אותיות לא נכונות, מסומנות באדום.'):done?'פתרתם הכול. כל הכבוד!':Object.keys(st).length?'הכול נכון עד כאן.':'עוד לא נכתבה אף אות.')}
function close(){root.remove();home.inert=false;back?.isConnected&&back.focus({preventScroll:true});io.closed?.()}
function open(p,host,tools){io=tools;P=p;G=p.g.join('');W=p.w;try{st=JSON.parse(io.get('tz-mine-'+p.d))||{}}catch{st={}}done=solved();back=document.activeElement;home=host;if(!root)shell();place();$('h2').textContent=p.t.replace(/^התשחץ של /,'');
  k=0;measure();board();near.k=+io.get('tz-size')||Math.max(.86,Math.min(1.1,$('.v').clientWidth/(B*5.4)));near.all=false;size(roomy()?fit:near.k);label();const v=$('.v');v.scrollLeft=9999;v.scrollTop=0;pick(0);document.fonts?.load('600 12px TZ','א').then(()=>root.isConnected&&fill()).catch(()=>{})}
return{ok,open}})();

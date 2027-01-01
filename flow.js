{
// One short scroll, one page. MOVE is the length of a page move in milliseconds; BLUR is how soft a page gets on the way, in pixels.
document.querySelectorAll('[data-year]').forEach(y=>y.textContent=new Date().getFullYear());
const MOVE=480,BLUR=3,ZOOM=760, GLOW=.62; // ZOOM is the opening move, from the reel to the grid. GLOW is the strength of the blue, 0 to 1
const root=document.documentElement,secs=[...document.querySelectorAll('.sec')],ins=secs.map(s=>s.querySelector('.in')),flow=document.getElementById('flow'),work=document.getElementById('work'),touch=matchMedia('(hover:none)').matches;
const glow=document.querySelector('.glow'),links=[...document.querySelectorAll('nav div a,.marks a')],c01=x=>Math.min(1,Math.max(0,x)),at=el=>Math.round(el.getBoundingClientRect().top+scrollY);
let prev=scrollY;const jumpTo=y=>{scrollTo({top:y,behavior:'instant'});prev=scrollY};
let busy=false,ended=0,hist=[],last=0,sum=0,peak=0;
// The height of one page. On phones it is the screen with the browser's bars showing, so nothing shifts when they slide away.
const PH=()=>probe.offsetHeight||innerHeight;
// Stops, top to bottom: the opening, the grid of clips, then every section. A page taller than the screen has room from its top (lo) to its end (hi).
let cur=0;const stops=()=>[0,at(work),...secs.map(at)];
const spans=()=>{const V=PH();return stops().map((lo,i)=>{const more=i<2?0:secs[i-2].offsetHeight-V;return{lo,hi:more>8?lo+more:lo}})};
const shields=[...document.querySelectorAll('.shield')],arm=()=>shields.forEach(s=>s.classList.remove('off'));
let run=0,aim=null; // run lets a new touch take over from a move that is still going; aim is the stop it was heading for
const go=(y,n)=>{if(busy)return;const S=stops();n??=S.indexOf(y);busy=true;aim=n;arm();const me=++run,from=scrollY,t0=performance.now(),W=S[1],ms=Math.min(from,y)<W-2?ZOOM:MOVE;(function step(t){if(me!==run)return;const p=c01((t-t0)/ms),e=1-(1-p)**4;jumpTo(p<1?from+(y-from)*e:y);if(p<1)requestAnimationFrame(step);else{busy=false;aim=null;ended=performance.now();if(n>=0)cur=n}})(t0)};
const page=dir=>{const S=stops(),y=scrollY,t=dir>0?S.find(s=>s>y+4):S.findLast(s=>s<y-4);if(t!=null)go(t)};
// A page taller than the window scrolls normally until its end
const room=dir=>{const s=secs.find(s=>{const r=s.getBoundingClientRect();return r.top<=2&&r.bottom>PH()*.5});if(!s)return false;const r=s.getBoundingClientRect();return r.height>PH()+8&&(dir>0?r.bottom>PH()+4:r.top<-4)};
const open=()=>document.querySelector('dialog[open]');
let finger=false,rest;
if(!CALM){
 addEventListener('wheel',e=>{
  if(open()&&!e.ctrlKey){e.preventDefault();return} // the page stays put behind a playing video
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const dir=Math.sign(e.deltaY),now=e.timeStamp,size=Math.abs(e.deltaY)*(e.deltaMode?40:1);if(!dir)return;
  // Trackpads keep sending a fading tail after a swipe. Only a new or growing push counts as another swipe.
  const gap=now-last>160;last=now;if(gap){hist=[];sum=0}hist.push(size);if(hist.length>60)hist.shift();
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,fresh=hist.length<4||avg(hist.slice(-4))>=avg(hist.slice(-24))*.98;
  if(!busy&&room(dir))return;
  e.preventDefault();peak=Math.max(peak,size);if(busy||now-ended<140)return;
  if(now-ended<700&&size<peak*.5)return; // still the tail of the swipe that moved the page
  sum=Math.sign(sum)===dir?sum+e.deltaY:e.deltaY;if(fresh&&Math.abs(sum)*(e.deltaMode?40:1)>=8){sum=0;peak=size;page(dir)}
 },{passive:false});
 addEventListener('keydown',e=>{if(open()||e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key,space=k===' '&&!e.target.closest('a,button');
  const dir=k==='ArrowDown'||k==='PageDown'||space&&!e.shiftKey?1:k==='ArrowUp'||k==='PageUp'||space?-1:0;if(!dir||room(dir))return;e.preventDefault();page(dir)});
 // Phones: this code moves the page for the whole touch, never the phone's own scrolling, so the two can't pull against each other.
 // The page follows the finger, at most one page per swipe, and letting go after even a short swipe finishes the move. Inside a page taller than the screen it glides and stops at the page's end.
 let tc=null,gliding=false;
 const halt=()=>{run++;busy=gliding=false;aim=null};
 const near=()=>{const S=spans(),y=scrollY;let b=0,d=1/0;S.forEach((s,i)=>{const q=y<s.lo?s.lo-y:y>s.hi?y-s.hi:0;if(q<d){d=q;b=i}});return b};
 addEventListener('touchstart',e=>{finger=true;clearTimeout(rest);if(gliding)halt();const t=e.touches[0];tc=e.touches.length>1||open()?null:{x:t.clientX,y:t.clientY,own:false,log:[]}},{passive:true});
 addEventListener('touchmove',e=>{if(!tc)return;if(e.touches.length>1){if(!tc.own)tc=null;return}
  const t=e.touches[0],dx=t.clientX-tc.x,dy=t.clientY-tc.y;
  if(!tc.own){
   if(!dx&&!dy)return;if(Math.abs(dx)>Math.abs(dy)){if(Math.hypot(dx,dy)>=5)tc=null;return}
   const S=spans(),y=scrollY,moving=busy&&aim>=0,i=moving?aim:near(),dir=dy<0?1:-1,s=S[i],n=S[i+dir];
   if(!e.cancelable||i===0&&dir<0&&y<=4&&!moving){tc=null;return} // pulling down at the very top stays with the phone, to refresh
   e.preventDefault();if(Math.hypot(dx,dy)<5)return;
   if(busy)halt();
   const inside=!moving&&y>=s.lo-4&&y<=s.hi+4&&(dir>0?y<s.hi-4:y>s.lo+4);
   Object.assign(tc,{own:true,y:t.clientY,from:y,inside,i,dir,n,home:dir>0?s.hi:s.lo,min:inside?s.lo:dir>0?Math.min(y,s.hi):n?n.hi:s.lo,max:inside?s.hi:dir>0?n?n.lo:s.hi:Math.max(y,s.lo)});
   tc.log.push([e.timeStamp,t.clientY]);return}
  if(e.cancelable)e.preventDefault();tc.log.push([e.timeStamp,t.clientY]);if(tc.log.length>12)tc.log.shift();
  jumpTo(Math.min(tc.max,Math.max(tc.min,tc.from-(t.clientY-tc.y))))},{passive:false});
 const lift=e=>{if(e.touches.length)return;finger=false;const c=tc;tc=null;if(!c?.own){settle();return}
  const L=c.log.filter(l=>e.timeStamp-l[0]<90),a=L[0],b=L.at(-1),v=a&&b[0]>a[0]?(a[1]-b[1])/(b[0]-a[0]):0,y=scrollY; // v: pixels per millisecond, down the page is positive
  if(c.inside){const way=Math.abs(v)>.15?Math.sign(v):Math.sign(y-c.from);if(c.max-c.min<PH()*.35){way&&go(way>0?c.max:c.min,c.i)}else glide(v,c.min,c.max);return} // a page only a little too tall goes straight to its end
  const on=c.n&&(y-c.home)*c.dir>16&&v*c.dir>-.15;on?go(c.dir>0?c.n.lo:c.n.hi,c.i+c.dir):Math.abs(y-c.home)>.5&&go(c.home,c.i)};
 const glide=(v,lo,hi)=>{const from=scrollY,D=v*325;if(Math.abs(D)<4)return;const me=++run,t0=performance.now();busy=gliding=true;aim=null;(function step(t){if(me!==run)return;const left=D*Math.exp(-(t-t0)/325),y=from+D-left,z=Math.min(hi,Math.max(lo,y));jumpTo(z);if(z===y&&Math.abs(left)>.5)requestAnimationFrame(step);else{busy=gliding=false;ended=performance.now()}})(t0)};
 addEventListener('touchend',lift,{passive:true});addEventListener('touchcancel',lift,{passive:true});
 // Anything else that leaves the page between two stops, such as the scroll bar or a swipe over a YouTube video, settles in the direction it was going, one page at most on phones
 let way=1;
 addEventListener('scroll',()=>{if(scrollY!==prev)way=Math.sign(scrollY-prev);prev=scrollY;settle()},{passive:true});
 function settle(){clearTimeout(rest);if(busy||finger)return;rest=setTimeout(()=>{if(busy||finger||open()||document.fullscreenElement)return;const S=spans(),y=scrollY,i=Math.max(0,S.findLastIndex(s=>s.lo<=y+2)),s=S[i],n=S[i+1];
  if(y<=s.hi+2&&(!touch||s.hi>s.lo||Math.abs(y-s.lo)<1)){cur=i;return}
  if(touch){const a=S[cur+1],b=S[cur-1];if(a&&y>a.lo){go(a.lo,cur+1);return}if(b&&y<b.hi){go(b.hi,cur-1);return}if(y<=s.hi+2){go(s.lo,i);return}}
  if(!n)return;way>0?go(n.lo,i+1):go(s.hi,i)},touch?180:130)}
 let size,wide=innerWidth;addEventListener('resize',()=>{if(touch&&innerWidth===wide)return;wide=innerWidth;clearTimeout(size);const n=cur;size=setTimeout(()=>{if(!busy)jumpTo(stops()[n])},120)});
}
// Menu and marks: a quick cross-fade straight to the page, not a ride past everything between
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||CALM)return;const id=a.hash.slice(1),el=document.getElementById(id);if(!el)return;e.preventDefault();history.replaceState(null,'',a.hash);arm();
 if(a.classList.contains('cue')){go(at(el));return}
 root.classList.add('jump');setTimeout(()=>{jumpTo(id==='reel'?0:at(el));ended=performance.now();requestAnimationFrame(()=>root.classList.remove('jump'))},110)});
// The email button opens the visitor's mail app. Many computers have none set up, so it also copies the address and says so.
document.querySelectorAll('a[href^="mailto:"]').forEach(m=>{const text=m.textContent;let back;m.setAttribute('aria-live','polite');m.addEventListener('click',async()=>{const to=m.href.slice(7);let ok=false;
 try{await navigator.clipboard.writeText(to);ok=true}catch{const t=document.createElement('textarea');t.value=to;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove();m.focus({preventScroll:true})}
 if(ok){m.textContent='Email address copied';clearTimeout(back);back=setTimeout(()=>m.textContent=text,2500)}})});
shields.forEach(s=>s.addEventListener('click',()=>{s.classList.add('off');s.parentNode.querySelector('iframe').contentWindow?.postMessage('{"event":"command","func":"playVideo","args":""}','https://www.youtube.com')}));
const soft=b=>touch?Math.ceil(b*2)/2:b.toFixed(1); // phones redraw the blur in fewer steps, which keeps the move smooth
pin(document.body,()=>{const H=PH(),R=secs.map(s=>s.getBoundingClientRect()),past=scrollY>H*.6;root.classList.toggle('past',past);
 if(!busy&&!touch){const n=spans().findIndex(s=>scrollY>=s.lo-4&&scrollY<=s.hi+4);if(n>=0)cur=n}
 let now=-1,blue=0,side=0;R.forEach((r,i)=>{if(r.top<H*.5)now=i;cover(secs[i],r.bottom<=1||r.top>=H-1);
  // Reel, Automotive and Motion/VFX sit on blue, the pages between them on black. The light moves from the middle to the right, then the left.
  const seen=c01((Math.min(r.bottom,H)-Math.max(r.top,0))/H);if(i%2===0&&i<5){blue+=seen;side+=seen*[0,,1,,-1][i]}
  if(CALM)return;
  const d=c01(Math.max(r.top,H-r.bottom,0)/H),k=Math.min(1,d*2.2);ins[i].style.filter=k>.02&&d<1?`blur(${soft(k*BLUR)}px)`:'';ins[i].style.opacity=d<1?1-.35*k:1});
 glow.style.opacity=blue*GLOW;glow.firstChild.style.transform=`translateX(${side*13}%)`;
 const id=!past?'':now>=0?secs[now].dataset.id:'work';links.forEach(a=>{const h=a.hash.slice(1);a.classList.toggle('now',h===id||h==='work'&&a.closest('nav')&&/automotive|concerts|motion/.test(id))})});
}

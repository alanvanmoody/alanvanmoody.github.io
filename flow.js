{
// One short scroll, one page. MOVE is the length of a page move in milliseconds; BLUR is how soft a page gets on the way, in pixels.
document.querySelectorAll('[data-year]').forEach(y=>y.textContent=new Date().getFullYear());
const MOVE=480,BLUR=3,ZOOM=760, GLOW=.62; // ZOOM is the opening move, from the reel to the grid. GLOW is the strength of the blue, 0 to 1
const root=document.documentElement,secs=[...document.querySelectorAll('.sec')],ins=secs.map(s=>s.querySelector('.in')),flow=document.getElementById('flow'),work=document.getElementById('work'),touch=matchMedia('(hover:none)').matches;
const glow=document.querySelector('.glow'),links=[...document.querySelectorAll('nav div a,.marks a')],c01=x=>Math.min(1,Math.max(0,x)),at=el=>Math.round(el.getBoundingClientRect().top+scrollY);
let prev=scrollY;const jumpTo=y=>{scrollTo({top:y,behavior:'instant'});prev=scrollY};
let busy=false,ended=0,hist=[],last=0,sum=0,peak=0;
// Stops, top to bottom: the opening, the grid of clips, then every section
let cur=0;const stops=()=>[0,at(work),...secs.map(at)];
const shields=[...document.querySelectorAll('.shield')],arm=()=>shields.forEach(s=>s.classList.remove('off'));
const go=y=>{if(busy)return;busy=true;arm();const from=scrollY,t0=performance.now(),W=at(work),ms=Math.min(from,y)<W-2?ZOOM:MOVE;(function step(t){const p=c01((t-t0)/ms),e=1-(1-p)**4;jumpTo(from+(y-from)*e);if(p<1)requestAnimationFrame(step);else{busy=false;ended=performance.now();cur=Math.max(0,stops().indexOf(y))}})(t0)};
const page=dir=>{const S=stops(),y=scrollY,t=dir>0?S.find(s=>s>y+4):S.findLast(s=>s<y-4);if(t!=null)go(t)};
// A page taller than the window scrolls normally until its end
const room=dir=>{const s=secs.find(s=>{const r=s.getBoundingClientRect();return r.top<=2&&r.bottom>innerHeight*.5});if(!s)return false;const r=s.getBoundingClientRect();return r.height>innerHeight+8&&(dir>0?r.bottom>innerHeight+4:r.top<-4)};
const open=()=>document.querySelector('dialog[open]');
let finger=false;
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
 // Phones: the page follows the finger, and letting go after even a short swipe finishes the move
 let tc=null;
 addEventListener('touchstart',e=>{finger=true;const t=e.touches[0];tc=e.touches.length>1||open()?null:{x:t.clientX,y:t.clientY,from:scrollY,own:false,dy:0}},{passive:true});
 addEventListener('touchmove',e=>{if(!tc)return;if(e.touches.length>1){tc=null;return}if(busy){if(e.cancelable)e.preventDefault();return}
  const t=e.touches[0],dx=t.clientX-tc.x,dy=t.clientY-tc.y;if(!dx&&!dy)return;
  if(!tc.own){const dir=dy<0?1:-1;if(!e.cancelable||Math.abs(dx)>Math.abs(dy)||room(dir)||dir<0&&tc.from<=4){tc=null;return}tc.own=true}
  e.preventDefault();tc.dy=dy;jumpTo(tc.from-dy)},{passive:false});
 const lift=e=>{if(e.touches.length)return;finger=false;const c=tc;tc=null;if(c?.own&&!busy){if(Math.abs(c.dy)>24)page(c.dy<0?1:-1);else go(c.from)}else settle()};
 addEventListener('touchend',lift,{passive:true});addEventListener('touchcancel',lift,{passive:true});
 // Anything else that leaves the page between two stops, such as the scroll bar or a scroll over a playing video, settles in the direction it was going
 let rest,way=1;
 addEventListener('scroll',()=>{if(scrollY!==prev)way=Math.sign(scrollY-prev);prev=scrollY;settle()},{passive:true});
 function settle(){clearTimeout(rest);if(busy||finger)return;rest=setTimeout(()=>{if(busy||finger||open()||document.fullscreenElement)return;const S=stops(),y=scrollY,i=S.findLastIndex(s=>s<=y+2);if(Math.abs(S[i]-y)<4||i>=S.length-1||room(1)||secs[i-2]&&secs[i-2].offsetHeight>innerHeight+8&&y+innerHeight<=S[i+1]+4)return;go(way>0?S[i+1]:S[i])},130)}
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
pin(document.body,()=>{const H=innerHeight,R=secs.map(s=>s.getBoundingClientRect()),past=scrollY>H*.6;root.classList.toggle('past',past);
 if(!busy){const n=stops().findIndex(s=>Math.abs(s-scrollY)<4);if(n>=0)cur=n}
 let now=-1,blue=0,side=0;R.forEach((r,i)=>{if(r.top<H*.5)now=i;cover(secs[i],r.bottom<=1||r.top>=H-1);
  // Reel, Automotive and Motion/VFX sit on blue, the pages between them on black. The light moves from the middle to the right, then the left.
  const seen=c01((Math.min(r.bottom,H)-Math.max(r.top,0))/H);if(i%2===0&&i<5){blue+=seen;side+=seen*[0,,1,,-1][i]}
  if(CALM)return;
  const d=c01(Math.max(r.top,H-r.bottom,0)/H),k=Math.min(1,d*2.2);ins[i].style.filter=k>.02&&d<1?`blur(${(k*BLUR).toFixed(1)}px)`:'';ins[i].style.opacity=d<1?1-.35*k:1});
 glow.style.opacity=blue*GLOW;glow.firstChild.style.transform=`translateX(${side*13}%)`;
 const id=!past?'':now>=0?secs[now].dataset.id:'work';links.forEach(a=>{const h=a.hash.slice(1);a.classList.toggle('now',h===id||h==='work'&&a.closest('nav')&&/automotive|concerts|motion/.test(id))})});
}

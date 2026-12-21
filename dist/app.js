'use strict';
const $=s=>document.querySelector(s), stage=$('.stage'),track=$('.approach-track');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.min(1,Math.max(0,n));
function ease(a,b,t){const n=clamp((t-a)/(b-a));return n*n*(3-2*n)}
const start=$('.hero-body'),finish=$('.summit'),label=$('#progressLabel'),canvas=$('#pov');
let rendered=-1,camera=null,request=0,progress=0,last=0,lastRender=-100,dirty=true;
function schedule(){if(!request&&!document.hidden)request=requestAnimationFrame(update)}
function update(now){
 request=0;
 const target=motion.matches?0:clamp((scrollY-track.offsetTop)/Math.max(1,track.offsetHeight-stage.offsetHeight));
 const dt=Math.min(52,Math.max(1,now-last));last=now;
 progress+= (target-progress)*(1-Math.exp(-dt/82));
 if(Math.abs(target-progress)<.00025||motion.matches)progress=target;
 const p=progress,t=clamp((p-.085)/.865);
 const arrive=ease(.86,.995,p),open=1-ease(.013,.125,p);
 const live=!!camera&&p>.07&&p<.996;
 const scene=live?ease(.07,.165,p)*(1-ease(.9,.995,p)):0;
 const mist=Math.sin(Math.PI*ease(.028,.2,p))*.88+Math.sin(Math.PI*ease(.87,.995,p))*.52;
 if(dirty||target!==p||p!==rendered){
 const props={'--intro':open,'--photo-scale':1+.38*ease(0,.2,p),'--end':arrive,'--valley':ease(.1,.21,p),'--view':scene,'--mist':mist,'--high-cloud-time':(-p*88)+'s','--valley-cloud-time':(-p*55)+'s','--cloud-near':(p*14-3)+'%','--cloud':(p*22-8)+'%','--progress':p*100+'%','--horizon':(6-14*t)+'%','--drift':(2-6*t)+'%'};
 for(const [key,v] of Object.entries(props))stage.style.setProperty(key,v);
 label.textContent=Math.round(p*100).toString().padStart(2,'0')+'%';
 $('.scroll-label').textContent=p>=.995?'SUMMIT':p<.1?'SCROLL TO CLIMB':p<.42?'FOOTHILLS':p<.62?'STONE STEPS':'RIDGELINE';
 start.inert=open<.2;
 start.style.visibility=open>0?'visible':'hidden';
 finish.hidden=arrive<.01;
 }
 if(live&&(dirty||rendered!==p||now-lastRender>48)){
   camera(t,now/1000);lastRender=now;
 }
 rendered=p;dirty=false;
 if(target!==p||live)schedule();
}
function invalidate(){dirty=true;schedule()}
addEventListener('scroll',invalidate,{passive:true});
addEventListener('resize',invalidate);
motion.addEventListener('change',invalidate);
document.addEventListener('visibilitychange',invalidate);
$('.skip').onclick=e=>{e.preventDefault();scrollTo(0,0);progress=0;start.inert=false;$('#journey').focus({preventScroll:true});invalidate()};
schedule();
import('./ascent.js?v=37').then(({createClimb})=>{
 camera=createClimb(canvas);stage.classList.add('ready');invalidate();
}).catch(error=>{console.warn('Showing static ridge panorama',error);stage.classList.add('panorama');invalidate()});

for(const link of document.querySelectorAll('a[href^="atlas.html"]'))link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||motion.matches)return;
  e.preventDefault();
  if(stage.classList.contains('depart'))return;
  stage.classList.add('depart');
  setTimeout(()=>location.assign(link.href),540);
});
addEventListener('pageshow',()=>stage.classList.remove('depart'));





'use strict';
// The marker follows the original path. Only the camera uses a smoothed sample.
const playback={running:false,film:false,t:0,speed:1,previous:null};
const easeRoute=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function sampleRoute(t){
 const {points,dist,length}=data.trail;
 const goal=clamp(t,0,1)*length;
 let lo=0,hi=dist.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(dist[mid]<goal)lo=mid;else hi=mid}
 const a=(goal-dist[lo])/Math.max(1e-8,dist[hi]-dist[lo]);
 return {position:points[lo].map((p,k)=>p+(points[hi][k]-p)*a),index:hi};
}
function setPlaying(on){
 playback.running=on;
 playback.previous=null;
 $('#playRoute').textContent=on?'Pause':playback.t>=1?'Replay':'Play';
 document.body.classList.toggle('moving',on);
 schedule();
}
function seekRoute(t){
 playback.t=clamp(t,0,1);
 $('#progress').value=Math.round(playback.t*1000);
 schedule();
}
function setCinema(on){
 playback.film=on;
 document.body.classList.toggle('cinema',on);
 $('#cinematic').textContent=on?'Restart':'Cinematic route';
 $('#filmHead').hidden=!on;
 $('#filmTitle').textContent=$('h1').textContent;
 if(on){
   spin(false);x=y=angle=pitchOffset=flight=0;zoom=1;targetZoom=null;
   $('#leaveFilm').focus({preventScroll:true});
 }else if(section)$('#cinematic').focus({preventScroll:true});
 schedule();
}
function startRoute(movie=false){
 seekRoute(0);setCinema(movie);setPlaying(true);
}
function closeRoute(){
 if(playback.film)setCinema(false);
 setPlaying(false);
}
function routeTick(now){
 if(!playback.running)return;
 const dt=playback.previous===null?0:clamp(now-playback.previous,0,150);
 playback.previous=now;
 const duration=(playback.film?32000:17500)*Math.sqrt(data.trail.length/2300);
 seekRoute(playback.t+dt*playback.speed/duration);
 if(playback.t>=1)setPlaying(false);
}
function filmCamera(){
 const t=playback.t,blend=easeRoute(t/.14)*easeRoute((1-t)/.14);
 const {center,points,length}=data.trail;
 const avg=[0,0,0];
 let weight=0;
 for(let j=-6;j<=6;j++){
   const w=7-Math.abs(j),v=sampleRoute(t+(j*16+12)/length).position;
   for(let k=0;k<3;k++)avg[k]+=w*v[k];
   weight+=w;
 }
 const start=points[0],end=points.at(-1);
 const direction=Math.atan2(start[1]-end[1],end[0]-start[0]);
 const heading=Math.atan2(Math.sin(direction-Math.PI/2),Math.cos(direction-Math.PI/2));
 const wide=fitTrail();
 const close=Math.min(10000,11600*Math.min(innerWidth/930,innerHeight/740));
 return {
   focus:center.map((v,k)=>v+(avg[k]/weight-v)*blend),
   scale:wide*Math.pow(Math.max(1,close/wide),blend),
   bearing:(heading+.53*Math.sin(2*Math.PI*t-.8))*blend,
   pitch:.44+blend*(.24+.07*Math.sin(t*4.9))
 };
}
$('#playRoute').onclick=()=>{
 if(playback.t>=1)seekRoute(0);
 if(!playback.running&&!playback.film){spin(false);if(!playback.t)home()}
 setPlaying(!playback.running);
};
$('#cinematic').onclick=()=>startRoute(true);
$('#speed').onclick=()=>{
 playback.speed=({1:2,2:4,4:.5,'.5':1,'0.5':1})[playback.speed];
 $('#speed').textContent=playback.speed+'×';
};
$('#leaveFilm').onclick=()=>{setCinema(false);setPlaying(false)};
addEventListener('keydown',e=>{
 if(!playback.film)return;
 if(e.key==='Escape')$('#leaveFilm').click();
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('#playRoute').click()}
});
document.addEventListener('visibilitychange',()=>{playback.previous=null});

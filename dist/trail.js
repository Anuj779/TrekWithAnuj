'use strict';
function buildTrail(f,point){
 // Sample long edges on the elevation grid so the line stays on the hillside.
 const coords=routes[f.id].coordinates,points=[point(coords[0])],dist=[0];
 for(let i=1;i<coords.length;i++){
  const a=coords[i-1],b=coords[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*7000));
  for(let j=1;j<=n;j++)points.push(point(a.map((v,k)=>v+(b[k]-v)*j/n)));
 }
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];dist.push(dist[i-1]+11600*Math.hypot(a[0]-b[0],a[1]-b[1]));
 }
 const length=dist.at(-1),h=points.map(a=>a[2]*11600);
 const low=Math.min(...h),high=Math.max(...h);
 const profile=dist.map((s,i)=>(300*s/length).toFixed(2)+','+(41-38*(h[i]-low)/Math.max(1,high-low)).toFixed(2));
 $('#trace').setAttribute('d','M0 44 L'+profile.join(' ')+' L300 44Z');
 const bounds=[0,1,2].map(k=>{const vals=points.map(p=>p[k]);return [Math.min(...vals),Math.max(...vals)]});
 const center=bounds.map(([a,b])=>(a+b)/2);
 const [w,d,z]=bounds.map(([a,b])=>b-a);
 $('#progress').value=playback.t*1000;
 $('#routeTitle').textContent='Trail start  →  '+routes[f.id].end;
 return {points,dist,length,center,w,d,z,end:routes[f.id].end};
}
function fitTrail(){
 const {w,d,z}=data.trail;
 const phone=innerWidth<=740&&innerHeight>560;
 const width=phone?innerWidth-106:innerWidth>920?innerWidth*.49:innerWidth*.45;
 const height=phone?Math.max(110,innerHeight-455):innerHeight*.53;
 // Fit the projected profile, including the vertical displacement of the ascent.
 const pitch=tilted?.44:0;
 const ys=data.trail.points.map(p=>p[1]*Math.cos(pitch)-p[2]*Math.sin(pitch));
 const range=Math.max(...ys)-Math.min(...ys);
 return Math.min(width/w,height/Math.max(.001,range),14500)*.94;
}
function showTrail(project,path){
 const {points,dist,length}=data.trail;
 // Clip path runs crossing the camera plane instead of connecting them across the screen.
 const trace=run=>{
   let pen='M',d='';
   for(const pt of run){
     const [u,v]=project(pt);
     if(u===-2000&&v===-2000){pen='M';continue}
     d+=pen+u.toFixed(1)+','+v.toFixed(1);pen='L';
   }
   return d;
 };
 const route=trace(points);
 for(const line of ['#line','#edge'])$(line).setAttribute('d',route);
 graph.style.setProperty('--pos',+$('#progress').value/10+'%');
 const goal=playback.t*length;
 const {position:current,index:i}=sampleRoute(playback.t);
 $('#travelled').setAttribute('d',trace([...points.slice(0,i),current]));
 const [x,y]=project(current);
 for(const dot of [$('#cursor'),$('#halo')]){dot.setAttribute('cx',x);dot.setAttribute('cy',y)}
 const text=(goal/1000).toFixed(2)+' / '+(length/1000).toFixed(2)+' km   ·   ≈ '+Math.round(current[2]*11600)+' m';
 $('#distance').textContent=text;$('#progress').setAttribute('aria-valuetext',text);
}
$('#progress').oninput=()=>{seekRoute(+$('#progress').value/1000);setPlaying(false)};
const graph=$('#trail svg');
function scrub(e){
 const b=graph.getBoundingClientRect();
 $('#progress').value=1000*clamp((e.clientX-b.left)/b.width,0,1);
 $('#progress').oninput();
}
graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);scrub(e)};
graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))scrub(e)};
const tour=$('#immersion');
let disposeTour;
$('#visit').hidden=!gl||!window.WebGL2RenderingContext;
$('#visit').onclick=async()=>{
 if(!data||!$('#status').hidden)return;
 const id=data.id;
 const anchor=features.find(f=>f.id==='node/'+({raigad:2857750315,rajgad:13299455335,sinhagad:3721058066})[id]);
 if(!anchor)return;
 spin(false);
 $('#visit').disabled=true;$('#status').hidden=false;$('#status').textContent='Preparing 3D view…';
 try{
   const {enter}=await import('./fort-scene.js?v=49');
   if(id!==data.id)return;
   tour.showModal();disposeTour=enter(id,data.heights,anchor,tour);
 }catch(error){
   console.error(error);tour.close();$('#closeup').click();
   $('#modelNote').textContent='Walk-through unavailable on this device. Showing the map model.';
 }finally{$('#visit').disabled=false;$('#status').hidden=true}
};
$('#exitWalk').onclick=()=>tour.close();
tour.onclose=()=>{disposeTour?.();disposeTour=null};
'use strict';
const forts=destinations;
const $=s=>document.querySelector(s);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
'use strict';
const shell=$('.map-shell');

$('.record').insertAdjacentHTML('beforeend',`<section class="guide"><div><div class="chapter"><b></b> TREK NOTES</div><h3 id="route"></h3><p id="fortNote"></p><dl id="stats"></dl>
<details><summary id="gate"></summary><p id="historyNote"></p></details>
<p class="fine">Distances, times and difficulty are estimates. Check access and trail conditions locally. <a id="routeSource">Route preview</a> · <a id="baseSource">Base area</a> · <a id="elevationSource">Elevation</a></p></div>
<div class="profile"><div class="chapter">TERRAIN SECTION <output id="metres"></output></div>
<div class="plot"><svg viewBox="0 0 320 106" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#40725f" stop-opacity=".5"/><stop offset="1" stop-color="#40725f" stop-opacity=".03"/></linearGradient></defs><path id="area" fill="url(#fill)"/><path id="ridge" fill="none" stroke="#225547" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="1"/></svg><i></i><input type="range" aria-label="Inspect terrain height" min="0" max="32" value="32"></div>
<div class="ends"></div><div id="coords"></div><p class="fine">Hover, drag or use the arrow keys to inspect elevation along a straight line from village to fort.</p></div></section>`);
function field(f){

  const data=guide[f.id];
  $('.guide').hidden=!data;
  if(!data)return;
  const [base,gate,note,km,time,grade,url]=data;
  $('#route').textContent=base+' to '+f.name;
  $('#stats').innerHTML=[['Landmark',gate],['District',f.district]].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('');
  $('.guide details').open=false;$('#gate').textContent='About the entrance';$('#historyNote').textContent=note;
  $('#routeLink').href=$('#routeSource').href='map.html?v=48&view=route#'+f.id;$('#baseSource').href=url;
  // A missing elevation file must not block destination details or planning.
  const available=typeof sections!=='undefined'&&sections[f.id]?.profile?.length>1;
  $('.profile').hidden=!available;
  if(!available)return;
  const {profile,base:origin}=sections[f.id],min=Math.min(...profile),span=Math.max(...profile)-min;
  const y=i=>98-(profile[i]-min)*89/span;
  const d='M'+profile.map((v,i)=>i*10+' '+y(i)).join(' L');
  $('#area').setAttribute('d',d+' V106 H0 Z');$('#ridge').setAttribute('d',d);
  if(!motion.matches)$('#ridge').animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:1100});
  $('.ends').innerHTML='<span>'+base+'</span><span>'+f.name+'</span>';
  const slider=$('.plot input');
  const plot=$('.plot');
  slider.value=32;
  slider.onpointermove=e=>{
    if(e.pointerType!=='mouse'||e.buttons)return;
    const rect=plot.getBoundingClientRect();
    const next=Math.max(0,Math.min(32,Math.round(32*(e.clientX-rect.left)/rect.width)));
    if(slider.valueAsNumber!==next){slider.value=next;slider.oninput()}
  };
  slider.oninput=()=>{
    const i=Number(slider.value);
    plot.style.setProperty('--position',i/32*100+'%');
    $('.plot i').style.cssText='left:'+i/32*100+'%;top:'+y(i)/106*100+'%';
    $('#metres').textContent=(distance(origin,f.point)*i/32000).toFixed(2)+' km · '+profile[i]+' m';
    slider.setAttribute('aria-valuetext',$('#metres').textContent);
  };slider.oninput();
}

function distance([a,b],[c,d]){
 const r=Math.PI/180;
 return 12742000*Math.asin(Math.sqrt(Math.sin((a-c)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((b-d)*r/2)**2));
}

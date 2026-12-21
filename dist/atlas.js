const terrain=$('.sat');
const shapes=new Map();
function alignPreview(){
  const shape=shapes.get(forts[selected].id);
  const w=shell.clientWidth,h=shell.clientHeight;
  const size=Math.max(w,h)*1.42;
  terrain.style.width=size+'px';
  // Keep the selected fort under the fixed map pin at every zoom level.
  terrain.style.transformOrigin=(shape?.x??.5)*100+'% '+(shape?.y??.5)*100+'%';
  terrain.style.left=(w/2-(shape?.x??.5)*size)+'px';
  terrain.style.top=(h*.45-(shape?.y??.5)*size)+'px';
  $('#perimeter').setAttribute('d',shape?.d||'');
}
async function loadShapes(){
  const [bounds,geo]=await Promise.all(['detail-bounds.json','fort-features.geojson'].map(name=>fetch('assets/map/'+name).then(r=>r.json())));
  const merc=d=>Math.asinh(Math.tan(d*Math.PI/180));
  forts.forEach((f,i)=>{
    const outline=geo.features.find(g=>g.properties.fort===f.id&&['boundary','wall'].includes(g.properties.kind));
    if(!outline||!bounds[f.id])return;
    const [[west,north],,[east,south]]=bounds[f.id];
    const project=([lng,lat])=>[(lng-west)/(east-west),(merc(north)-merc(lat))/(merc(north)-merc(south))];
    const [x,y]=project([f.point[1],f.point[0]]);
    const points=outline.geometry.coordinates[0].map(project).map(pair=>pair.map(n=>+(n*1000).toFixed(2)));
    const d='M'+points.join('L')+'Z';
    shapes.set(f.id,{x,y,d});
    const svg=choices[i].querySelector('svg');
    const axis=k=>points.map(pt=>pt[k]);
    const a=Math.min(...axis(0)),b=Math.min(...axis(1));
    svg.setAttribute('viewBox',[a-7,b-7,Math.max(...axis(0))-a+14,Math.max(...axis(1))-b+14].join(' '));
    svg.querySelector('path').setAttribute('d',d);
  });
  alignPreview();
}
new ResizeObserver(alignPreview).observe(shell);
const choices=[];let selected=0;
function select(i,fly=true){
  const changed=selected!==i;
  selected=i;
  document.querySelector('#planLink').href='budget.html?v=48#'+forts[i].id;
  $('#planFort').href=$('#planLink').href;
  $('#mapNav').href=shell.href='map.html?v=48#'+forts[i].id;
  $('#terrainPreview').src='assets/map/'+forts[i].id+'-natural.webp';
  alignPreview();const f=forts[i];field(f);
  const [base,, ,km,time,grade]=guide[f.id];
  $('#facts').replaceChildren(...[['Start',base],['Round trip',km+' km'],['Est. duration',time],['Est. difficulty',grade]].map(([label,value])=>{
    const item=document.createElement('div'),name=document.createElement('small');
    name.textContent=label;item.append(name,value);return item;
  }));


  choices.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
  $('#fortNote').textContent=f.note;
  $('#coords').textContent=Math.abs(f.point[0]).toFixed(4)+'° '+(f.point[0]>=0?'N':'S')+'  /  '+Math.abs(f.point[1]).toFixed(4)+'° '+(f.point[1]>=0?'E':'W');
  const height=Number.isFinite(f.elevation)?(f.approximate?'≈ ':'')+f.elevation.toLocaleString('en-US')+' m above sea level':'Elevation pending';
  $('#readoutName').textContent=f.name;

  $('#readoutHeight').textContent=height;



  $('#elevationSource').href=f.elevationSource;
  if(changed&&!motion.matches){
    for(const element of [$('.record'),$('#facts')]){
      element.getAnimations().forEach(a=>a.cancel());
      element.animate([{opacity:.55,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:300,easing:'ease-out'});
    }
  }
  if(fly){
    if(changed&&!motion.matches){
      for(const el of [terrain,$('.map-readout')])el.getAnimations().forEach(a=>{if(!a.transitionProperty)a.cancel()});
      terrain.animate([{transform:'scale(1.08)',opacity:.55},{transform:'scale(1)',opacity:1}],{duration:650,easing:'cubic-bezier(.2,.75,.3,1)'});
      $('.map-readout').animate([{translate:'0 10px',opacity:0},{translate:'0 0',opacity:1}],{duration:380});
    }
    history.replaceState(null,'','#'+f.id);

  }
}
forts.forEach((f,i)=>{

 const b=document.createElement('button');
 b.className='fort-choice';
 b.innerHTML='<svg aria-hidden="true"><path vector-effect="non-scaling-stroke"/></svg><span><strong></strong><small></small></span><i aria-hidden="true"></i>';
 b.querySelector('strong').textContent=f.name;
 const [base,,,km,time,grade]=guide[f.id];
 b.querySelector('small').textContent=base+' · '+km+' km · '+(time.includes('2 days')?'2 days':time);
 const extra=document.createElement('small');
 extra.className='fort-extra';
 extra.textContent=grade+' · '+(f.approximate?'≈ ':'')+f.elevation.toLocaleString('en-IN')+' m';
 b.querySelector('span').append(extra);
 b.onclick=()=>select(i);
 $('#fortList').append(b);choices.push(b);
});
$('#search').onkeydown=e=>{
 if(e.key!=='Enter')return;
 const result=choices.find(b=>!b.hidden);
 if(result){result.click();result.focus()}
};
const filters=new URLSearchParams(location.search);
function filterIndex(){
 const term=$('#search').value.trim().toLowerCase();
 const summary=[];
 if(filters.get('district'))summary.push(filters.get('district')+' district');
 if(filters.get('days'))summary.push(filters.get('days')==='1'?'Day trek':'Two days');
 if(filters.get('km'))summary.push('Up to '+filters.get('km')+' km');
 $('#filters').hidden=!summary.length;
 $('#filters span').textContent=summary.join(' · ');
 choices.forEach((b,i)=>{
  const f=forts[i];
  b.hidden=!matchesTrip(f,filters)||![f.name,guide[f.id][0],f.district].some(v=>v.toLowerCase().includes(term));
 });
 const first=choices.findIndex(b=>!b.hidden);
 $('#empty').hidden=first!==-1;
 document.body.classList.toggle('empty-index',first===-1);
 if(first>=0&&choices[selected].hidden)select(first,false);
}
$('#search').oninput=filterIndex;
$('#filters button').onclick=()=>{
 for(const key of ['district','days','km'])filters.delete(key);
 $('#search').value='';
 history.replaceState(null,'','?v=48#'+forts[selected].id);
 filterIndex();$('#search').focus();
};
document.addEventListener('DOMContentLoaded',()=>{
 select(Math.max(0,forts.findIndex(f=>f.id===location.hash.slice(1))),false);
 filterIndex();
});
loadShapes().catch(()=>alignPreview());


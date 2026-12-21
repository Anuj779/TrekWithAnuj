'use strict';
// This database is independent of the satellite and elevation rasters.
const mappedFeatures=fetch('assets/map/fort-features.geojson?v=25').then(r=>r.json()).then(d=>d.features).catch(()=>[]);
const featurePicker=document.querySelector('#places');
const vectorLayer=document.querySelector('#features');
const focusLabel=document.querySelector('#focusName');
let features=[],picked=null;
function prepareFeatures(dataset,fort,point,keep){
  const previous=keep?featurePicker.value:'';
  vectorLayer.replaceChildren();
  featurePicker.replaceChildren(new Option(fort==='raigad'?'Fort wall & structures':'Fort area & structures',''));
  const names=new Map();
  features=dataset.filter(f=>f.properties.fort===fort).map(f=>{
    const {name,kind}=f.properties;
    const {type,coordinates}=f.geometry;
    const single=type==='Point';
    const raw=single?[coordinates]:type==='Polygon'?coordinates[0]:coordinates;
    if(kind==='path')return {id:f.id,kind,name,corners:raw.map(point)};
    const pts=[];
    for(let i=0;i<raw.length;i++){
      const p=raw[i],next=raw[i+1];
      pts.push(point(p));
      if(!next)continue;
      const steps=Math.ceil(Math.hypot(next[0]-p[0],next[1]-p[1])*4500);
      for(let j=1;j<steps;j++)pts.push(point(p.map((v,k)=>v+(next[k]-v)*j/steps)));
    }
    const centre=point([0,1].map(k=>(Math.min(...raw.map(a=>a[k]))+Math.max(...raw.map(a=>a[k])))/2));
    const shape=document.createElementNS('http://www.w3.org/2000/svg',single?'circle':'path');
    shape.setAttribute('class',kind);
    if(single)shape.setAttribute('r',4);
    const outer=['wall','boundary'].includes(kind)||(kind==='water'&&!name);
    if(!outer){
      const title=name||({building:'Building',ruin:'Ruins'}[kind]||'Site');
      const n=1+(names.get(title)||0);names.set(title,n);
      shape.dataset.label=title+(n>1?' · '+n:'');
      featurePicker.add(new Option(shape.dataset.label,f.id));
      shape.onclick=e=>{e.stopPropagation();featurePicker.value=f.id;locate()};
    }
    vectorLayer.append(shape);
    return {id:f.id,name,corners:raw.map(point),kind,shape,pts,centre,single,closed:type==='Polygon'};
  });
  if(!features.length){featurePicker.hidden=true;picked=null;return}
  featurePicker.hidden=false;
  featurePicker.add(new Option('Hide mapped features','off'));
  featurePicker.value=previous;
  picked=features.find(f=>f.id===previous);
}
function locate(){
  const choice=featurePicker.value;
  picked=features.find(f=>f.id===choice);
  section=false;home();
  if(picked){
    focus=picked.centre;
    const span=Math.max(...picked.pts.map(p=>Math.hypot(p[0]-focus[0],p[1]-focus[1])))*2;
    const gate=picked.single&&/gate|darwaja|nagarkhana|bastion/i.test(picked.name);
    const large=picked.id==='node/2857750315';
    const detailScale=gate?(large?Math.min(167000,innerHeight*199,innerWidth*175):Math.min(305000,innerHeight*370,innerWidth*420)):picked.single?12000:clamp(Math.min(innerWidth*.54,innerHeight*.52)/Math.max(.001,span),13000,143000);
    angle=gate?(large?16:27)-(picked.direction||0)/rad:picked.id==='way/1492684864'?-32:16;
    zoom=clamp(detailScale/Math.min(innerWidth*3.18,Math.max(innerWidth*1.45,innerHeight*2.1)),1.8,150);
    featurePicker.value=choice;
  }else featurePicker.value=choice;
  sync();
}
featurePicker.onchange=locate;
function drawFeatures(project,path){
  const off=section||featurePicker.value==='off';
  vectorLayer.style.display=off?'none':'';
  focusLabel.hidden=off||!picked;
  if(off)return;
  const built=showModels();
  for(const f of features){
    if(f.kind==='path')continue;
    if(zoom>8&&!f.single&&picked!==f&&f.kind==='boundary'){
      f.shape.style.display='none';continue;
    }
    const solid=f.kind!=='boundary'&&f.kind!=='water'&&(!f.single||/gate|darwaja|nagarkhana|bastion/i.test(f.name));
    f.shape.style.opacity=built&&solid?'0':'';
    f.shape.style.pointerEvents=built&&solid&&f.kind==='wall'?'none':'';
    const active=picked===f;
    if(built&&solid&&!active&&!f.single&&zoom>8){
      f.shape.style.display='none';continue;
    }
    f.shape.style.display='';
    f.shape.classList.toggle('chosen',active);
    if(f.single){
      const [a,b]=project(f.centre);
      f.shape.setAttribute('cx',a);f.shape.setAttribute('cy',b);
    }else f.shape.setAttribute('d',path(f.pts)+(f.closed?'Z':''));
    if(active){
      const [a,b]=project(f.centre);
      focusLabel.textContent=featurePicker.selectedOptions[0].text;
      const top=Math.min(b,...f.pts.map(pt=>project(pt)[1]));
      const high=f.id==='node/2857750315'?23:f.id==='node/13299455335'?6.5:10;
      const ceiling=built&&solid?project([f.centre[0],f.centre[1],f.centre[2]+high/11600])[1]:b;
      focusLabel.style.transform='translate('+a+'px,'+(Math.min(top,ceiling)-16)+'px) translate(-50%,-100%)';
    }
  }
}// Hover is a temporary label. Only click, tap or the selector changes the camera.
(()=>{
 const label=document.querySelector('#hoverName');
 const hide=()=>{label.hidden=true};
 vectorLayer.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons||e.target===vectorLayer)return hide();
  const title=e.target.dataset.label;
  if(!title||e.target.classList.contains('chosen'))return hide();
  if(label.textContent!==title)label.textContent=title;
  label.hidden=false;
  const x=Math.max(10,Math.min(innerWidth-label.offsetWidth-10,e.clientX-label.offsetWidth/2));
  const y=e.clientY>label.offsetHeight+26?e.clientY-label.offsetHeight-14:e.clientY+16;
  label.style.transform='translate('+x+'px,'+y+'px)';
 });
 for(const event of ['pointerleave','pointerdown','pointercancel'])vectorLayer.addEventListener(event,hide);
 featurePicker.addEventListener('change',hide);
 window.addEventListener('blur',hide);
 document.addEventListener('keydown',hide);
 document.addEventListener('wheel',hide,{passive:true});
})();

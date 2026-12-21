'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('budget'), origin=el('origin'), road=el('road'), fort=el('fort');
 // Illustrative one-way road distances in km. The user can replace every value.
 const examples=new Map(Object.entries({
  Pune:[145,60,30],Mumbai:[170,210,175],Thane:[170,210,175],Nashik:[300,270,240],
  Satara:[155,95,110],Kolhapur:[270,220,230],Nagpur:[880,780,755],
  'Navi Mumbai':[145,180,150],Solapur:[380,285,265]
 }).map(([city,[raigad,rajgad,sinhagad]])=>[city,{raigad,rajgad,sinhagad}]));
 const travel={bus:[2,1,'Bus / train'],bike:[3,2,'Motorbike'],car:[8,4,'Own car'],cab:[16,4,'Taxi']};
 const levels={basic:[250,500],regular:[450,1000],plus:[800,2000]};
 const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
 const val=id=>el(id).valueAsNumber;
 const mode=()=>travel[form.elements.mode.value];
 let text='';
 for(const city of examples.keys())el('cities').append(new Option(city,city));
 for(const f of destinations)fort.add(new Option(f.name,f.id));
 if(destinations.some(f=>f.id===location.hash.slice(1)))fort.value=location.hash.slice(1);
 function distance(){
   const city=[...examples.keys()].find(c=>c.toLowerCase()===origin.value.trim().toLowerCase());
   road.value=city?examples.get(city)[fort.value]:'';
   el('distanceNote').textContent=city?'Example distance from '+city+'. Enter your actual road distance for a closer estimate.':'Enter the one-way road distance from your location to the base village.';
 }
 function destination(){
   const f=destinations[fort.selectedIndex];
   el('nameTrip').textContent=f.name;
   el('baseTrip').textContent=guide[f.id][0]+' · '+f.district+' district';
   el('nights').value=guide[f.id][4].includes('2 days')?1:0;
   el('mapNav').href=el('mapLink').href='map.html?v=48#'+f.id;
   document.querySelector('header a[href^="atlas"]').href='atlas.html?v=48#'+f.id;
   history.replaceState(null,'','#'+f.id);
   distance();
 }
 function setLevel(){
  const [food,stay]=levels[form.elements.level.value];
  el('food').value=food;el('stay').value=stay;
 }
 function setRate(){
  el('rate').value=mode()[0];
  el('rateName').textContent='₹ / km per '+(mode()[1]===1?'person':'vehicle');
 }
 function render(){
  el('copyStatus').textContent='';el('manual').hidden=true;
  const valid=form.checkValidity()&&origin.value.trim().length>0;
  el('copyBudget').disabled=!valid;
  const n=val('people'),days=1+val('nights'),km=2*val('road');
  const [,capacity,vehicle]=mode(),units=Math.ceil(n/capacity);
  const parts=[Math.round(km*val('rate')*units),days*val('food')*n,(days-1)*val('stay')*n,val('extra')];
  const sum=parts.reduce((a,b)=>a+b,0);
  // Compare one setting at a time, holding other costs and party size fixed.
  for(const input of form.querySelectorAll('.modes input')){
   const caption=input.nextElementSibling.querySelector('small');
   if(!valid){caption.textContent='—';continue}
   let projected=sum;
   if(!input.checked&&input.name==='mode'){
    const [price,seats]=travel[input.value];
    projected=sum-parts[0]+Math.round(km*price*Math.ceil(n/seats));
   }else if(!input.checked){
    const [food,stay]=levels[input.value];
    projected=parts[0]+parts[3]+n*(days*food+(days-1)*stay);
   }
   caption.textContent=money(projected/n);
  }
  el('allowance').textContent=valid?money(val('food'))+' for meals per person per day'+(days>1?' · '+money(val('stay'))+' per person per night':'')+' · '+money(val('rate'))+'/km per '+(capacity===1?'person':'vehicle, up to '+capacity+' riders')+'.':'Fill in the highlighted fields to update the estimate.';
  const detail=km+' km return · '+days+' day'+(days===1?'':'s')+' · '+n+' traveller'+(n===1?'':'s')+(capacity===1?'':' · '+units+' vehicle'+(units===1?'':'s'));
  el('tripText').textContent=valid?detail:'Waiting for trip details';
  const newTotal=valid?money(sum/n):'—';
  const amount=el('each');
  if(amount.textContent!==newTotal&&amount.textContent!=='—'&&valid&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    amount.getAnimations().forEach(a=>a.cancel());
    amount.animate([{color:'#986023',translate:'0 3px'},{color:'#113c33',translate:'0 0'}],{duration:360,easing:'ease-out'});
  }
  amount.textContent=newTotal;
  el('miniCost').textContent=valid?money(sum/n)+' per person':'Enter trip details';
  el('total').textContent=valid?money(sum):'—';
  const bars=document.querySelectorAll('.meter i');
  ['fare','meals','rooms','other'].forEach((id,i)=>{
    el(id).textContent=valid?money(parts[i]):'—';
    const fraction=valid&&sum?parts[i]*100/sum:0;
    bars[i].style.width=fraction+'%';
    el(id).previousElementSibling.dataset.share=valid&&sum?Math.round(fraction)+'%':'';
  });
  text=valid?[origin.value.trim()+' to '+el('nameTrip').textContent+' via '+guide[fort.value][0],vehicle+' · '+detail,'Travel '+money(parts[0])+' · Food '+money(parts[1])+' · Stay '+money(parts[2])+' · Other '+money(parts[3]),'Group '+money(sum)+' · Per person '+money(sum/n),'TrekWithAnuj estimate only'].join('\n'):'';
 }
 form.oninput=e=>{
  if(e.target===origin)distance();
  if(e.target===road)el('distanceNote').textContent='Use the one-way road distance to the base village.';
  if(e.target===fort)destination();
  if(e.target.name==='mode')setRate();
  if(e.target.name==='level')setLevel();
  render();
 };
 form.onsubmit=e=>e.preventDefault();
 el('copyBudget').onclick=async()=>{
  try{await navigator.clipboard.writeText(text);el('copyStatus').textContent='Estimate copied.'}
  catch{el('manual').value=text;el('manual').hidden=false;el('manual').select()}
 };
 destination();setLevel();setRate();render();
})();

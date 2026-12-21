'use strict';
function matchesTrip(f,params){
  const [,,,distance,duration]=guide[f.id];
  const days=duration.includes('2 days')?'2':'1';
  return (!params.get('district')||params.get('district')===f.district)
    &&(!params.get('days')||params.get('days')===days)
    &&(!params.get('km')||distance<=Number(params.get('km')));
}
(()=>{
 const form=document.querySelector('#finder');
 if(!form)return;
 const status=document.querySelector('.noMatch');
 const submit=form.querySelector('button');
 const district=form.elements.district;
 for(const name of new Set(destinations.map(f=>f.district)))district.add(new Option(name,name));
 function update(){
  const params=new URLSearchParams(new FormData(form));
  const count=destinations.filter(f=>matchesTrip(f,params)).length;
  submit.disabled=!count;
  status.hidden=!!count;
  submit.querySelector('span').textContent=count===destinations.length?'Find treks':count===1?'View 1 trek':'View '+count+' treks';
  return params;
 }
 form.onchange=update;
 addEventListener('pageshow',update);
 status.querySelector('button').onclick=()=>{form.reset();update();district.focus()};
 form.onsubmit=e=>{
  e.preventDefault();
  const params=update();
  if(submit.disabled)return;
  for(const key of [...params.keys()])if(!params.get(key))params.delete(key);
  params.set('v','48');
  location.assign('atlas.html?'+params);
 };
})();

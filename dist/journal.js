'use strict';
(()=>{
const layout=$('.atlas-layout');
layout.insertAdjacentHTML('beforeend',`<section class="journal" id="journal"><div class="journal-head"><div><div class="chapter"><b></b> PERSONAL JOURNAL</div><div class="row"><h3>Trek timeline</h3></div><p class="fine">Saved in this browser only.</p></div><div class="journal-tools"><button class="primary" id="log">+ Add visit</button></div></div><ol></ol></section>
<dialog id="visit"><form><div class="row"><h3>Add a visit</h3><button type="button" class="close" aria-label="Close">×</button></div>
<label>Destination<select required></select></label><label>Visit date<input type="date" required></label>
<label>Story<textarea rows="3" placeholder="What do you remember most?" maxlength="1500"></textarea></label>

<p role="alert"></p><button class="primary">Save visit</button></form></dialog>
<dialog id="gallery" aria-label="Photography exhibition"><div class="row"><span class="chapter">FIELD PHOTOGRAPHS</span><button class="close" aria-label="Close">×</button></div>
<figure></figure><div class="row"><div><strong></strong><p></p></div><div class="arrows"><button aria-label="Previous photograph">←</button><output></output><button aria-label="Next photograph">→</button></div></div></dialog>`);
const journal=$('.journal ol'),visit=$('#visit'),gallery=$('#gallery'),form=$('#visit form'),date=$('#visit [type=date]'),place=$('#visit select');
forts.forEach(f=>place.add(new Option(f.name,f.id)));
const db=new Promise((resolve,reject)=>{
 const request=indexedDB.open('TrekWithAnuj',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('visits',{keyPath:'key',autoIncrement:true});
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
});
async function access(op,arg){
 const storage=await db;
 return new Promise((resolve,reject)=>{
 const tx=storage.transaction('visits',op==='getAll'?'readonly':'readwrite');
 const query=tx.objectStore('visits')[op](arg);
 tx.oncomplete=()=>resolve(query.result);tx.onabort=()=>reject(tx.error);
 });
}
let photos=forts.map(f=>({...f,src:f.photo,note:''})),index=0;
const format=s=>new Date(s+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
function paint(){
 const item=photos[index],figure=$('#gallery figure');
 figure.replaceChildren();
 if(item.src){const img=new Image();img.alt=item.name;img.src=item.src;figure.append(img)}
 else figure.textContent='Photograph pending';
 $('#gallery strong').textContent=item.name+(item.date?' · '+format(item.date):'');
 $('#gallery p').textContent=item.note||'';
 $('#gallery output').textContent=(index+1)+' / '+photos.length;
 if(!motion.matches)figure.animate([{opacity:0,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:450});
}
function show(i){index=Math.max(0,i);paint();gallery.showModal()}
function step(n){index=(index+n+photos.length)%photos.length;paint()}
$('.arrows button').onclick=()=>step(-1);$('.arrows button:last-child').onclick=()=>step(1);
gallery.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
let touch;
gallery.ontouchstart=e=>touch=e.touches[0].clientX;
gallery.ontouchend=e=>{const dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>48)step(dx<0?1:-1)};
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#log').onclick=()=>{
 form.reset();place.value=forts[selected].id;
 const now=new Date();date.max=date.value=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('#visit [role=alert]').textContent='';visit.showModal();
};
form.onsubmit=async e=>{
 e.preventDefault();const submit=$('#visit .primary');submit.disabled=true;
 try{
  await access('add',{id:place.value,date:date.value,note:$('textarea').value.trim(),files:[]});
  visit.close();await render();
 }catch{$('#visit [role=alert]').textContent='Could not save. Check browser storage.'}
 finally{submit.disabled=false}
};
async function render(){
 let visits=[];
 try{visits=await access('getAll')}catch{$('.journal .fine').textContent='Browser storage unavailable. Enable site storage to save visits.'}
 visits.sort((a,b)=>b.date.localeCompare(a.date)||b.key-a.key);
 photos.forEach(p=>{if(p.src?.startsWith('blob:'))URL.revokeObjectURL(p.src)});
 photos=[];journal.replaceChildren();
 for(const v of visits){
  const i=forts.findIndex(f=>f.id===v.id);if(i<0)continue;
  const name=forts[i].name,li=document.createElement('li'),start=photos.length;
  v.files.forEach(file=>photos.push({...v,name,src:URL.createObjectURL(file)}));
  li.innerHTML='<time></time><div><button class="jump"></button><p></p><button class="open"></button></div><button class="remove">Remove</button>';
  li.querySelector('time').textContent=format(v.date);li.querySelector('.jump').textContent=name+' ↗';li.querySelector('p').textContent=v.note;
  li.querySelector('.jump').onclick=()=>{$('#filters button').click();select(i);shell.scrollIntoView({block:'center',behavior:motion.matches?'instant':'smooth'})};
  const open=li.querySelector('.open');open.hidden=!v.files.length;open.textContent='View photos ('+v.files.length+')';open.onclick=()=>show(start);
  li.querySelector('.remove').onclick=async()=>{
    if(confirm(v.files.length?'Remove this visit and its saved photographs?':'Remove this visit?')){await access('delete',v.key);select(selected,false);await render()}
  };
  journal.append(li);
 }
 if(!journal.children.length)journal.innerHTML='<li>Your first visit will appear here.</li>';
 for(const f of forts)if(f.photo)photos.push({...f,src:f.photo,note:''});
 $('#exhibit').hidden=!photos.length;
}
$('#exhibit').onclick=()=>{if(photos.length)show(Math.max(0,photos.findIndex(p=>p.id===forts[selected].id)));};
render();
})();
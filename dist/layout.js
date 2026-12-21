(()=>{
 const menu=document.querySelector('.menu');
 if(menu){
  const set=open=>menu.setAttribute('aria-expanded',String(open));
  addEventListener('pageshow',()=>set(false));
  menu.onclick=()=>set(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{if(!menu.contains(e.target))set(false)});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))set(false)});
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu.matches('[aria-expanded=true]')){set(false);menu.focus()}
  });
  return;
 }
 const fold=document.querySelector('#fold'),layers=document.querySelector('#layersToggle');
 const compact=matchMedia('(max-width:740px), (max-height:600px)');
 function collapse(value){
  document.body.classList.toggle('folded',value);
  fold.setAttribute('aria-expanded',String(!value));
  fold.setAttribute('aria-label',value?'Expand fort details':'Collapse fort details');
 }
 function panels(value){
  document.body.classList.toggle('showLayers',value);
  layers.setAttribute('aria-expanded',String(value));
 }
 fold.onclick=()=>collapse(!document.body.classList.contains('folded'));
 layers.onclick=()=>panels(!document.body.classList.contains('showLayers'));
 document.querySelector('#scene').addEventListener('pointerdown',()=>panels(false));
 document.querySelector('#approach').addEventListener('click',()=>panels(false));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')panels(false)});
 function resize(){collapse(compact.matches);panels(false)}
 compact.addEventListener('change',resize);resize();
})();
// Mirror the CSS timeline in browsers without scroll-driven animations.
(()=>{
 const hero=document.querySelector('.invitation');
 if(!hero||CSS.supports('(animation-timeline:view()) and (animation-range:exit-crossing 0% exit-crossing 100%)'))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,last=-1;
 function paint(){
  frame=0;
  const box=hero.getBoundingClientRect();
  const p=reduced.matches?0:Math.min(1,Math.max(0,-box.top/box.height));
  if(last===p)return;
  last=p;
  const a=Math.min(1,p/.45),b=Math.max(0,(p-.45)/.55);
  const props={
   '--ridge-scale':1+.21*a+.08*b,
   '--ridge-y':(35*a+26*b)+'%',
   '--ridge-shade':1-.52*Math.max(0,(p-.42)/.58),
   '--cloud-progress':p
  };
  for(const [name,value] of Object.entries(props))hero.style.setProperty(name,value);
 }
 function update(){if(!frame)frame=requestAnimationFrame(paint)}
 addEventListener('scroll',update,{passive:true});
 addEventListener('resize',update);
 addEventListener('pageshow',update);
 reduced.addEventListener('change',update);
 paint();
})();

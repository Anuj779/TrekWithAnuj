import * as T from './vendor/three.module.min.js';
const {sin,cos,PI,abs,min,max,pow}=Math;
const V=(...a)=>new T.Vector3(...a);
const clamp=(v,l,h)=>max(l,min(h,v));
const mix=(a,b,t)=>a+(b-a)*t;
// An original architectural study in metres, centred at the mapped gateway.
export function enter(id,terrain,anchor,dialog){
 const {title,height:gateHeight,towers,node}=gatewayStudies[id];
 const unit=gateHeight/10.27;
 const mobile=innerWidth<740, low=mobile||navigator.hardwareConcurrency<5;
 let seed=node>>>0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const r=(a,b)=>mix(a,b,rand());
 const canvas=dialog.querySelector('canvas');
 const renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.09,6000);
 const world=new T.Group();scene.add(world);world.scale.setScalar(unit);
 scene.background=new T.Color(0xabcadc);scene.fog=new T.FogExp2(0xd5dece,.005/unit);
 const sky=new T.Mesh(new T.SphereGeometry(4800,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{evening:{value:0}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform float evening;
  void main(){vec3 d=normalize(v);float h=pow(max(0.,d.y),.46);
  vec3 a=mix(vec3(.86,.89,.84),vec3(.23,.54,.81),h);
  vec3 b=mix(vec3(1.,.73,.46),vec3(.30,.39,.56),h);
  gl_FragColor=vec4(mix(a,b,evening),1.);}`
 }));scene.add(sky);
 const sun=new T.DirectionalLight(0xffe6be,3.15);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048);
 Object.assign(sun.shadow.camera,{left:-34,right:34,top:36,bottom:-30,near:1,far:160});
 sun.shadow.normalBias=.027;sun.shadow.bias=-.00015;
 const ambient=new T.HemisphereLight(0xd4e6ff,0x918263,1.53);
 scene.add(sun,sun.target,ambient);
 function lighting(dusk){
   sky.material.uniforms.evening.value=+dusk;
   sun.position.set(dusk?42:-32,dusk?21:42,51);
   sun.color.set(dusk?0xffb366:0xffebc7);sun.intensity=dusk?3.6:3.15;
   ambient.intensity=dusk?1.48:1.94;
   scene.fog.color.set(dusk?0xffc596:0xd5dece);
   renderer.shadowMap.needsUpdate=true;
 }
 lighting(false);
 // Seamless fine aggregate and pits for the basalt normal variation.
 const pixels=new Uint8Array(256*256*4);
 for(let i=0;i<pixels.length;i+=4){
   const x=i/4%256,y=i/1024|0;
   const v=clamp(133+r(-43,43)+18*sin(x*.196+3*sin(y*.098))+11*cos(y*.3927)+(rand()<.08?-80:0),0,255);
   pixels.set([v,v,v,255],i);
 }
 const grain=new T.DataTexture(pixels,256,256);grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
 // Paint a transparent spray of leaves once, then instance it at different angles.
 const sheet=document.createElement('canvas');sheet.width=sheet.height=192;
 const ctx=sheet.getContext('2d');
 const spray=()=>{
   const x=r(33,159),y=r(28,159),l=r(15,35);
   ctx.beginPath();ctx.moveTo(96,182);ctx.quadraticCurveTo(96,y+17,x,y);
   ctx.lineWidth=1.35;ctx.strokeStyle='#655339';ctx.stroke();
   for(let i=0;i<105;i++){
     const a=r(0,2*PI),rad=l*Math.sqrt(rand()),v=r(.42,1);
     ctx.fillStyle='rgb('+Math.floor(v*229)+','+Math.floor(v*242)+','+Math.floor(v*190)+')';
     ctx.beginPath();ctx.ellipse(x+cos(a)*rad,y+sin(a)*rad*.83,r(2.5,6),r(1.2,3.2),a,0,2*PI);ctx.fill();
   }
 };
 for(let i=0;i<23;i++)spray();
 const leaves=new T.CanvasTexture(sheet);
 const moss=new T.MeshStandardMaterial({roughness:1,map:leaves,alphaTest:.41,side:T.DoubleSide});
 const stone=new T.MeshStandardMaterial({roughness:.95,bumpMap:grain,bumpScale:.093,map:grain});
 const dummy=new T.Object3D(),batches=new Map();
 const block=new T.BoxGeometry(1,1,1),rock=new T.DodecahedronGeometry(.59,0);
 const tile=new T.BoxGeometry(1,1,1,3,3,3),p=tile.attributes.position;
 for(let i=0;i<p.count;i++){
   const v=V().fromBufferAttribute(p,i),u=v.clone().clampScalar(-.447,.447);
   v.sub(u).normalize().multiplyScalar(.053).add(u);p.setXYZ(i,v.x,v.y,v.z);
 }
 tile.computeVertexNormals();
 function put(g,x,y,z,w,h,d,color,yaw=0,roll=0,tilt=0){
   if(!batches.has(g))batches.set(g,[]);
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
   dummy.rotation.set(tilt,yaw,roll,'YXZ');dummy.updateMatrix();
   batches.get(g).push([dummy.matrix.clone(),color]);
 }
 // Layer broad weathering over the individual blocks using continuous world coordinates.
 function weather(material,landscape){
   material.onBeforeCompile=s=>{
     s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
       vec4 qSite=vec4(transformed,1.);
       #ifdef USE_INSTANCING
       qSite=instanceMatrix*qSite;
       #endif
       site=qSite.xyz;`);
     s.uniforms.noiseMap={value:grain};
     s.fragmentShader='varying vec3 site;uniform sampler2D noiseMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 at=site.xz+site.y*vec2(.47,.92);
       float coarse=texture2D(noiseMap,at*.012).r;
       float speck=texture2D(noiseMap,at*.092).r;
       float worn=texture2D(noiseMap,at*.33).r;
       diffuseColor.rgb*=clamp(.18+coarse*.68+speck*.57+worn*.35,.32,1.55);
       ${landscape?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.063,.043),smoothstep(.28,.71,coarse*.66+speck*.34)*.79);':'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.068,.021),smoothstep(.59,.78,coarse*.6+speck*.25+worn*.15+.09*exp(-abs(site.y)*.4))*.88);'}`);
   };
   material.customProgramCacheKey=()=>landscape?'soil':'basalt';
 }
 weather(stone,false);
 const basalt=(m=1)=>new T.Color(rand()<.16?0x77745b:rand()<.42?0x898173:0x74736d).multiplyScalar(m*r(.63,1.33));
 const dark=new T.Color(0x383932);
 function wall(a,b,z,h,depth,cap=true){
   put(block,(a+b)/2,h/2-3,z,b-a,h+6,depth,dark);
   for(let j=-5;j<h/.43;j++){
     for(let x=a;x<b-.04;){
       let w=min(r(.65,1.58),b-x);if(b-x-w<.38)w=b-x;
       put(tile,x+w/2,j*.43+.205,z+depth/2,w-.012,.422,r(.19,.34),basalt(),0,r(-.013,.013));x+=w;
     }
   }
   if(cap)for(let x=a;x<b;x+=1.4){
     const width=min(1.4,b-x);
     put(tile,x+width/2,h+.21,z,width-.014,.44,depth+.46,basalt(1.23));
   }
 }
 function tower(x,z,radius,height){
   const rows=Math.ceil(height/.46),step=height/rows;
   const core=new T.CylinderGeometry(radius-.26,radius+.54,height+3,48);
   const mesh=new T.Mesh(core,new T.MeshStandardMaterial({color:0x383833,roughness:1}));
   mesh.position.set(x,(height-3)/2,z);mesh.receiveShadow=mesh.castShadow=true;world.add(mesh);
   for(let j=-9;j<rows;j++){
     const lip=j===rows-1||j===rows-4;
     const rad=radius+.74*(1-j/rows)+(lip?.18:0);
     const n=Math.round(2*PI*rad/r(1.02,1.38));
     for(let i=0;i<n;i++){
       const t=(i+.5*(j&1))*2*PI/n;
       put(tile,x+rad*sin(t),(j+.5)*step,z+rad*cos(t),2*rad*Math.tan(PI/n)-.012,step-.012,lip?.8:r(.48,.67),basalt(lip?1.23:1),t,r(-.009,.009));
     }
   }
 }

 for(const [x,z,radius,h] of towers)tower(x,z,radius,h/unit);
 for(const side of [-1,1]){
   const steps=id==='sinhagad'?5:3;
   for(let k=0;k<steps;k++){
     const x=side*(10+4*k);
     wall(x-2.1,x+2.1,-1-k*.87,7.45-k*(steps===5?1.06:.65),3.4);
   }
 }
 // Build a clear passage. Clip the spandrel courses to the outer ring
 // and seat the tapered arch stones along the curve, rather than crossing it.
 const R=2.2,H=3.6,outer=2.78;
 // A continuous recessed masonry backing closes the stepped joints at the arch.
 const archCore=new T.Shape();
 archCore.moveTo(-6,H);archCore.lineTo(-R,H);
 for(let i=0;i<=48;i++){
   const angle=PI*(1-i/48);
   archCore.lineTo(R*cos(angle),H+2.4*sin(angle));
 }
 archCore.lineTo(6,H);archCore.lineTo(6,9);archCore.lineTo(-6,9);archCore.closePath();
 const backing=new T.ExtrudeGeometry(archCore,{depth:5,bevelEnabled:false});
 put(backing,0,0,-2.5,1,1,1,dark);
 wall(-6,-R,0,H,5,false);wall(R,6,0,H,5,false);
 for(let j=0;j<12;j++){
   const y=H+j*.45,edge=outer*Math.sqrt(max(0,1-((y-H)/3)**2));
   for(const side of [-1,1]){
     for(let x=edge;x<5.99;){
       const w=min(r(.78,1.28),6-x);
       put(tile,side*(x+w/2),y+.225,0,w,.455,5+r(.02,.13),basalt());x+=w;
     }
   }
 }
 // One instanced wedge mesh, with a wider outer edge and recessed joints.
 const half=PI/50,shape=new T.Shape();
 shape.moveTo(R*cos(half),-R*sin(half));
 shape.lineTo(outer*cos(half),-outer*sin(half));
 shape.lineTo(outer*cos(half),outer*sin(half));
 shape.lineTo(R*cos(half),R*sin(half));shape.closePath();
 const wedge=new T.ExtrudeGeometry(shape,{depth:5.62,bevelThickness:.012,bevelSize:.008,bevelSegments:1});
 wedge.translate(0,0,-2.81);
 for(let i=0;i<25;i++){
   const a=PI*(i+.5)/25;
   put(wedge,0,H+.2*sin(a),0,i===12?1.05:1,1,i===12?1.035:1,basalt(1.32),0,a);
 }
 for(const side of [-1,1]){
   for(let j=0;j<8;j++)put(tile,side*2.49,.225+j*.45,0,.58,.445,5.62,basalt(1.25));
   for(let j=0;j<18;j++)put(tile,side*5.23,j*.48+.24,2.55,.6,.474,.48,basalt(1.18));
   put(tile,side*2.62,3.5,0,.93,.25,5.88,basalt(1.4));
   if(id!=='sinhagad'){
     for(let k=0;k<12;k++){
       const a=k*PI/6;
       put(rock,side*3.4+.36*sin(a),6.33+.36*cos(a),2.62,.24,.57,.36,basalt(1.65),0,-a);
     }
     put(rock,side*3.4,6.33,2.72,.38,.38,.31,basalt(1.8));
   }
   if(id==='rajgad')put(tile,side*1.38,7.4,2.59,.62,.62,.24,basalt(1.65),0,PI/4);
 }
 for(let j=0;j<10;j++){
   const x=1.2*j-5.4;
   put(tile,x,9.14,0,1.19,.36,5.85,basalt(1.3));
   for(const face of [-1,1]){
     put(tile,x,9.69,face*2.12,1.19,.76,.78,basalt());
     put(tile,x,10.17,face*2.12,1.19,.2,.98,basalt(1.25));
   }
 }
 const grade=z=>-min(33,max(0,(z-2)/.52))*.18;
 for(let i=-12;i<=33;i++){
   const z=2+i*.52;
   for(let j=0;j<5;j++){
     put(tile,(j-2)*.98,-.165-max(0,i)*.18,z,.979,.32,.55,basalt(1.3),0,r(-.014,.014));
   }
   if(i>1)for(const side of [-1,1])put(tile,side*2.66,.06-i*.18,z,.44,.55,.53,basalt());
 }
 // The immediate stair landing is interpretive. Beyond it the original DEM takes over.
 const [ax,ay,az]=anchor.centre,theta=anchor.direction||0;
 function height(x,z){
   const d=Math.hypot(x,z);
   const u=clamp(200*(ax+unit*(x*cos(theta)-z*sin(theta))/11600),0,199.99);
   const v=clamp(200*(ay+unit*(x*sin(theta)+z*cos(theta))/11600),0,199.99);
   const i=Math.floor(u)+201*Math.floor(v),a=u%1,b=v%1;
   const dem=mix(mix(terrain[i],terrain[i+1],a),mix(terrain[i+201],terrain[i+202],a),b);
   const local=grade(z)-.26+min(1,max(0,(abs(x)-2.45)/4))*(.52*sin(x*.51+z*.4)+.35*cos(z*.7));
   const relief=(dem-az*11600)/unit;
   const ridges=sin(x*.29+z*.21)*.59+cos(x*.46-z*.13)*.65+sin(x*1.47+z*.64)*.24;
   return mix(local,relief*.64,clamp((d-38)/180,0,1))+ridges*clamp((d-19)/10,0,1)*clamp((abs(x)-3)/5,0,1);
 }
 const N=low?98:158,ground=new T.PlaneGeometry(1,1,N,N);
 const gp=ground.attributes.position,colors=[];
 for(let i=0;i<gp.count;i++){
    const coord=q=>q*2*52+Math.sign(q)*pow(abs(q)*2,12)*2900;
    const x=coord(gp.getX(i)),z=coord(gp.getY(i)),y=height(x,z);
    gp.setXYZ(i,x,y,z);
    const c=new T.Color(abs(x)<2.8&&z>0?0x978260:0x606531).multiplyScalar(r(.65,1.15)+.16*sin(x/3+z));
    colors.push(c.r,c.g,c.b);
 }
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
 const land=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
 weather(land.material,true);land.receiveShadow=true;world.add(land);
 const blades=[],tints=[];
 for(let i=0;i<(low?710:1650);i++){
   const x=r(-31,31),z=r(-16,35);if(abs(x)<3.15||z<8&&abs(x)<17)continue;
   const y=height(x,z);
   if(i%4===0){
     const w=r(.2,1.6);put(rock,x,y,z,w,w*r(.47,1.14),w,basalt(),r(-3,3),r(-.4,.4));
   }
   const col=new T.Color(rand()<.5?0x949443:0x677531).multiplyScalar(r(.58,1.36));
   for(let j=0;j<18;j++){
      const a=x+r(-.65,.65),b=z+r(-.65,.65),h=r(.15,.62),w=r(.017,.047),f=height(a,b)-.07;
      blades.push(a-w,f,b,a+w,f,b+.03,a+r(-.21,.21),f+h,b+r(-.2,.2));
      for(const m of [.32,.43,1.47])tints.push(col.r*m,col.g*m,col.b*m);
   }
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 const wind={value:0},leaf=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 leaf.onBeforeCompile=s=>{
   s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.14*color.g*sin(wind+position.x*.83+position.z*.37);');
 };
 world.add(new T.Mesh(grass,leaf));
 // Clumps of scrub and small hillside trees. Keep the gate axis clear.
 const crown=new T.PlaneGeometry(1,1);
 const wood=new T.Color(0x584735);
 for(let i=0;i<(low?120:260);i++){
   const x=r(-82,82),z=r(-86,22);
   if(z>-12&&abs(x)<19)continue;
   const y=height(x,z),h=r(1.7,6);
   put(block,x,y+.32*h,z,.11*h,h,.095*h,wood);
   for(let j=0;j<(low?12:20);j++){
     const size=h*r(.54,1.06);
     put(crown,x+r(-.42,.42)*h,y+h*r(.69,1.16),z+r(-.4,.4)*h,size,size*.82,size,new T.Color(rand()<.55?0x43582c:0x647138).multiplyScalar(r(.48,1.14)),r(-3,3),r(-.63,.63),r(-.8,.8));
   }
 }
 for(const [g,list] of batches){
    const mesh=new T.InstancedMesh(g,g===crown?moss:stone,list.length);
    list.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)});
    mesh.receiveShadow=mesh.castShadow=true;world.add(mesh);
 }

 const ui=s=>dialog.querySelector(s);
 ui('h2').textContent=title;ui('#location').textContent=id.toUpperCase()+'   /   3D STUDY';
 const slider=ui('#stride'),pointers=new Map(),dusk=ui('#dusk');
 let stage=0,target=0,yaw=0,pitch=0,auto=false,last=0,frame=0,quality=low?1:1.45,slow=0;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   camera.aspect=w/h;camera.fov=w<h?68:52;camera.updateProjectionMatrix();
   renderer.setPixelRatio(min(quality,devicePixelRatio,Math.sqrt(2600000/(w*h))));
   renderer.setSize(w,h,false);
 }
 resize();window.addEventListener('resize',resize);
 function play(on){
   auto=on;ui('#walk').textContent=on?'Pause':target>=.999?'Replay':'Walk in';
   ui('#walk').setAttribute('aria-pressed',on);
 }
 slider.value=0;play(false);dusk.setAttribute('aria-pressed','false');
 dusk.onclick=()=>{const on=dusk.getAttribute('aria-pressed')!=='true';dusk.setAttribute('aria-pressed',on);lighting(on)};
 ui('#walk').onclick=()=>{if(target>=.999)target=stage=0;play(!auto)};
 slider.oninput=()=>{target=+slider.value/1000;play(false)};
 function advance(d){target=clamp(target+d,0,1);slider.value=target*1000;play(false)}
 canvas.onwheel=e=>{e.preventDefault();advance(clamp(e.deltaY,-140,140)*.00073)};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.onpointermove=e=>{
   const prev=pointers.get(e.pointerId);if(!prev)return;
   const other=[...pointers.values()].find(v=>v.pointerId!==e.pointerId);
   if(other){
     const gap=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
     advance((gap(e)-gap(prev))*.002);
   }else{
     yaw=clamp(yaw+(e.clientX-prev.clientX)*.004,-.87,.87);
     pitch=clamp(pitch+(e.clientY-prev.clientY)*.003,-.38,.62);
   }
   pointers.set(e.pointerId,e);
 };
 ui('#resetWalk').onclick=()=>{yaw=pitch=0;advance(-1)};
 function draw(now){
   frame=requestAnimationFrame(draw);
   if(!auto&&Math.abs(stage-target)<.0001&&last&&now-last<(still?120:36))return;
   const dt=last?min(.12,(now-last)/1000):0;last=now;
   if((auto||abs(stage-target)>.001)&&dt>.047&&++slow===14&&quality>.76){quality=max(.75,quality*.8);slow=0;resize()}
   if(auto){
     target=min(1,target+dt/13);slider.value=target*1000;if(target===1)play(false);
   }
   stage+=(target-stage)*(still?1:1-Math.exp(-dt*7));
   wind.value=still?0:now*.0018;
   const far=(id==='raigad'?49:38)*(camera.aspect<1?1.35:1),z=mix(far,-.8,stage);
   const lift=clamp((z-17)/(far-17),0,1);
   const y=max(grade(z),height(0,z)) +1.66/unit+lift*lift*(id==='raigad'?21:14);
   const look=mix(2.2, id==='raigad'?8.8:5,clamp((z-4)/24,0,1));
   const x=lift*lift*5.1;
   camera.position.set(x*unit,y*unit,z*unit);
   camera.rotation.order='YXZ';camera.rotation.set(Math.atan2(look-y,max(6,z+1))+pitch,Math.atan2(x,max(6,z))+yaw,0);
   renderer.render(scene,camera);
 }
 draw(performance.now());
 return ()=>{
   cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
   scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});
   leaves.dispose();grain.dispose();sun.shadow.dispose();renderer.dispose();
   canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=canvas.onwheel=null;
   slider.oninput=dusk.onclick=ui('#walk').onclick=ui('#resetWalk').onclick=null;
 };
}
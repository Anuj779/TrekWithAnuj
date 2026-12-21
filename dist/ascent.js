import * as T from './vendor/three.module.min.js';

// Distances in metres. This is an illustrative mountain walk, not a mapped route.
const {sin,cos,abs,max,min,PI}=Math;
const clamp=x=>max(0,min(1,x));
function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const center=d=>2.1*sin(d*.16)+1.3*sin(d*.255+.65);
const level=d=>.205*min(d,57)+.55*sin(d*.18)* (1-smooth(48,57,d))+2.52*clamp((d-22)/8.4);
const width=d=>.92+.115*sin(d*1.22)+.07*cos(d*.62);
function height(d,x){
 const edge=abs(x),rise=smooth(.64,2.65,edge);
 const ridge=rise*(.32+.26*sin(x*1.31+d*.56)+.13*cos(d*1.5-x)+.12*sin(x*4+d*.88));
 const bank=smooth(1.4,6,edge)*(.54*sin(d*.42)+(x>0?1.15:-.34));
 return level(d)+ridge+bank-max(0,edge-4.1)**1.42*.43-max(0,d-62)**1.6*.8;
}
export function createClimb(canvas){
 let seed=1632;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const r=(a,b)=>a+(b-a)*rand();
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0,0);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(67,1,.055,89);
 scene.fog=new T.FogExp2(0xd6ded5,.023);
 const sun=new T.DirectionalLight(0xffe6ae,2.08);sun.position.set(-7,6,2);
 scene.add(sun,new T.HemisphereLight(0xf7fbff,0xa59461,1.36));
 // Procedural granular ground cover. Texture coordinates follow the bend of the track.
 const n=512,bytes=new Uint8Array(n*n*4);
 const fields=[8,16,32,64,128].map(size=>{
  const vals=Float32Array.from({length:size*size},rand);
  return (x,y)=>{
   x*=size;y*=size;
   const i=x|0,j=y|0,u=x-i,v=y-j;
   const value=(a,b)=>vals[(a%size)+(b%size)*size];
   return (1-v)*((1-u)*value(i,j)+u*value(i+1,j))+v*((1-u)*value(i,j+1)+u*value(i+1,j+1));
  }
 });
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i/n,y=j/n;
   const noise=fields[0](x,y)*.23+fields[1](x,y)*.21+fields[2](x,y)*.19+fields[3](x,y)*.16+fields[4](x,y)*.21;
   const v=255*clamp(.63+(noise-.5)*1.25+r(-.19,.19));
   bytes.set([v,v,v,255],(j*n+i)*4);
 }
 const grain=new T.DataTexture(bytes,n,n);grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.magFilter=T.LinearFilter;grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;
 grain.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());grain.needsUpdate=true;
 const land=new T.PlaneGeometry(1,1,96,420),pos=land.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
   const d=pos.getY(i)*70+31,x=pos.getX(i)*16;
   const verge=smooth(width(d)-.19,width(d)+.16,abs(x)+r(-.12,.12));
   const c=new T.Color(0xdeac7d).lerp(new T.Color(0x708835),verge);
   c.multiplyScalar(r(.77,1.24)*(1-.38*smooth(.49,.98,abs(x))+.16*sin(d*1.6+x*2)));
   pos.setXYZ(i,center(d)+x,height(d,x),-d);
   land.attributes.uv.setXY(i,x/3.5,d/3.5);
   colors.push(c.r,c.g,c.b);
 }
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));land.computeVertexNormals();
 scene.add(new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:grain,bumpScale:.038,roughness:1})));
 const basalt=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.066,roughness:1});
 const rock=new T.DodecahedronGeometry(.63,1),block=new T.BoxGeometry(),dummy=new T.Object3D();
 // Keep neighbouring facets joined while chipping the silhouette.
 const facets=rock.attributes.position;
 for(let i=0;i<facets.count;i++){
   const x=facets.getX(i),y=facets.getY(i),z=facets.getZ(i);
   const f=.94+.095*sin(x*13+y*7)*cos(z*15-x*8);
   facets.setXYZ(i,x*f,y*f,z*f);
 }
 rock.computeVertexNormals();
 const groups=new Map();
 function put(g,x,y,z,a,b,c,color,turn=0,lean=0){
   if(!groups.has(g))groups.set(g,[]);
   dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.set(lean,turn,0);dummy.updateMatrix();
   groups.get(g).push([dummy.matrix.clone(),color]);
 }
 const rockColor=()=>new T.Color(rand()<.5?0x706957:0x514c42).multiplyScalar(r(.7,1.32));
 for(let i=0;i<2150;i++){
   const d=r(-2,62),x=r(-5,5);
   if(d>21&&d<31&&abs(x)<1.64)continue;
   const s=abs(x)<1.16?r(.035,.18):r(.12,1.15);
   put(rock,center(d)+x,height(d,x)-s*.15,-d,s,s*r(.32,.95),s*r(.64,1.2),rockColor(),r(-3,3),r(-.18,.18));
 }
 for(let i=0;i<21;i++){
   const d=22+i*.4;
   for(let j=-1;j<=1;j++){
    put(block,center(d)+j*.79,level(d)-.018,-d,.787,.33,.46,rockColor(),r(-.032,.032));
   }
 }
 // Clumps of meadow grass with independently bending tips.
 const blades=[],tints=[],tips=[];
 const low=innerWidth<700||navigator.hardwareConcurrency<5;
 for(let i=0;i<(low?4100:8500);i++){
   const d=r(0,63),side=rand()<.5?-1:1,x=side*(width(d)+rand()**1.6*4.8);
   if(d>21&&d<31&&abs(x)<1.35)continue;
   const tone=new T.Color(rand()<.27?0xb8b146:0x7c992e).multiplyScalar(r(.57,1.36));
   const h=r(.12,.48);
   for(let j=0;j<12;j++){
     const u=x+r(-.16,.16),v=d+r(-.16,.16),a=center(v)+u,b=height(v,u)-.035;
     const size=h*r(.63,1.23),w=r(.009,.033);
     blades.push(a-w,b,-v,a+w,b,-v,a+r(-.18,.18),b+size,-v+r(-.14,.14));
     tips.push(0,0,size);
     for(const m of [.22,.32,1.52])tints.push(tone.r*m,tone.g*m,tone.b*m);
   }
 }
 const grass=new T.BufferGeometry();
 for(const [key,arr,count] of [['position',blades,3],['color',tints,3],['tip',tips,1]])grass.setAttribute(key,new T.Float32BufferAttribute(arr,count));
 const wind={value:0};
 const meadow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 meadow.onBeforeCompile=s=>{
   s.uniforms.time=wind;
   s.vertexShader='uniform float time;attribute float tip;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=tip*(.17+.16*sin(time+position.z*.77+position.x));');
 };
 scene.add(new T.Mesh(grass,meadow));

 const pole=center(59)+1.53,base=height(59,1.53);
 const mast=new T.Mesh(new T.CylinderGeometry(.024,.036,3.65,10),new T.MeshStandardMaterial({color:0x4b3626}));
 mast.position.set(pole,base+1.82,-59);scene.add(mast);
 const flag=new T.PlaneGeometry(1,1,24,5),fp=flag.attributes.position;
 const pennant=new T.Mesh(flag,new T.MeshBasicMaterial({color:0xf57019,side:T.DoubleSide}));
 pennant.position.set(pole,base+3.22,-59);scene.add(pennant);
 for(const [g,parts] of groups){
   const mesh=new T.InstancedMesh(g,basalt,parts.length);
   parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   scene.add(mesh);
 }
 let widthPx=0,heightPx=0;
 return (t,seconds)=>{
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   if(w!==widthPx||h!==heightPx){
     widthPx=w;heightPx=h;
     renderer.setPixelRatio(min(devicePixelRatio,Math.sqrt((low?940000:1800000)/(w*h))));
     renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
   }
   wind.value=seconds*1.7;
   for(let i=0;i<fp.count;i++){
     const u=flag.attributes.uv.getX(i),v=flag.attributes.uv.getY(i)-.5;
     fp.setXYZ(i,u*1.38,v*.91*(1-u)+.052*u*sin(7*u-seconds*3),.16*u*sin(10*u-seconds*4+v));
   }
   fp.needsUpdate=true;
   const d=t*58.9,phase=d*PI/.79,finish=smooth(50,59,d);
   const sway=.028*sin(phase),bob=.026*sin(2*phase);
   const eye=level(d)+1.62+bob;
   cam.position.set(center(d)+sway,eye,-d);
   const ahead=6.8;
   cam.lookAt(center(d+ahead)*(1-finish)+center(d)*finish,level(d+ahead)+.22-.48*finish,-d-ahead);
   cam.rotateZ(.003*cos(phase));
   cam.fov=(w<h?77:65)+5*sin(t*PI);cam.updateProjectionMatrix();
   renderer.render(scene,cam);
 };
}
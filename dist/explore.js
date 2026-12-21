'use strict';
const $=s=>document.querySelector(s), scene=$('#scene'),canvas=$('canvas'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,stencil:true});
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),folder='assets/map/';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),rad=Math.PI/180;
const district={raigad:'Pachad',rajgad:'Gunjavane',sinhagad:'Atkarwadi'};
const json=async file=>(await fetch(folder+file)).json();
let focus=null,satellite=true;
let targetZoom=null, pitchOffset=0;
let data,frame=0,last=0,flight=0,serial=0,orbit=false,tilted=!!gl,section=false,angle=0,zoom=1,x=0,y=0;
let program,count,attr,trailTexture;const layers=[];
function setup(){
  const derivatives=!!gl.getExtension('OES_standard_derivatives');
  program=gl.createProgram();
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  compile(gl.VERTEX_SHADER,`attribute vec4 vertex,detail;
    uniform highp float model;
    varying highp vec3 surface;
    uniform vec4 rowX,rowY,rowZ; uniform vec3 camera; uniform float span;
    varying highp vec2 uv; varying mediump float light; varying highp float elevation;
    void main(){
      vec4 v=vec4((vertex.xy-.5)*span+.5,vertex.z,1.);
      surface=detail.xyz;
      if(model>.5)v=vec4(vertex.xyz,1.);
      if(model>1.5)v.xyz+=vec3(.85,.58,-1.)*detail.w/11600.;
      float depth=dot(rowZ,v);
      float lens=depth*camera.z;
      gl_Position=vec4(vec2(dot(rowX,v),dot(rowY,v))+camera.xy*lens,depth*.35,1.+lens);
      elevation=vertex.z*11600.;uv=vertex.xy;light=vertex.w;
    }`);
  compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;
    uniform sampler2D tracks,sat; uniform vec2 trailCenter;uniform float trailAlpha; varying highp vec2 uv; varying mediump float light; varying highp float elevation;
    uniform float contours,natural,model,detailMix,routeLight,routeScale;uniform float span;
    float grit(vec2 xy){
      vec2 a=floor(xy),f=fract(xy);f=f*f*(3.-2.*f);
      vec4 n=fract(sin(mod(vec4(dot(a,vec2(41.,113.)))+vec4(0.,41.,113.,154.),6.2831853))*43758.54);
      return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y)-.5;
    }
    varying highp vec3 surface;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 masonry(){
      float m=surface.z;
      vec2 tex=surface.xy;
      if(m>3.5&&m<4.5)return vec3(.09,.076,.064);
      vec2 st=tex/(m>4.5?vec2(1.6,1.):m>2.5?vec2(.28,.46):vec2(.95,.48));
      st.x+=floor(st.y)*.5+hash(vec2(floor(st.y),4.))*.41;
      vec2 edge=abs(fract(st)-.5);
      float joint=smoothstep(.42,.50,max(edge.x,edge.y));
      float wear=hash(floor(st))-.5;
      float grain=hash(floor(tex*12.))-.5;
      float fine=1.-smoothstep(.5,2.,${derivatives?'max(fwidth(st.x),fwidth(st.y))':'.5'});
      vec3 base=m>4.5?vec3(.52,.455,.36):m>2.5?vec3(.64,.285,.13):m>1.5?vec3(.57,.535,.47):vec3(.39,.378,.352);
      float stains=grit(tex*.67)+.42*grit(tex*2.3);
      base=mix(base,vec3(.24,.26,.146),smoothstep(.21,.68,stains)*.58);
      return base*light*(1.+fine*(stains*.23+wear*.32+grain*.095-joint*.39));
    }
    void main(){
      if(model>1.5){gl_FragColor=vec4(.045,.045,.03,.44);return;}
      if(model>.5){gl_FragColor=vec4(masonry(),1.);return;}
      vec3 color=texture2D(sat,uv).rgb;
      if(routeLight>0.){
        if(natural>.5){
          // Bounded local contrast, sampled one source pixel away.
          vec2 texel=vec2(.000833333,0.);
          vec3 nearMean=.25*(texture2D(sat,uv+texel.xy).rgb+texture2D(sat,uv-texel.xy).rgb+
                             texture2D(sat,uv+texel.yx).rgb+texture2D(sat,uv-texel.yx).rgb);
          color+=clamp((color-nearMean)*.62,vec3(-.048),vec3(.048));
          float luma=dot(color,vec3(.2126,.7152,.0722));
          color=mix(vec3(luma),color,.91)*vec3(1.035,1.025,.984);
          color=vec3(.027)+color*.99;
          // Fine, stationary render texture only. No changes to heights or path coordinates.
          vec2 ground=(uv-.5)*11600.;
          float canopy=smoothstep(-.025,.065,color.g-color.r);
          float breakup=grit(ground*.21)+.55*grit(ground*.47);
          float micro=hash(floor(ground*1.65))-.5;
          float detail=smoothstep(.23,.70,routeScale);
          color*=1.+detail*((.13+.12*canopy)*breakup+.073*micro);
          color+=detail*vec3(.012,.014,.004)*canopy;
        }
        color*=mix(1.,light,routeLight);
      }else color*=mix(1.,light,mix(.35,.16,natural));
      if(detailMix>0.){
        vec2 metres=(uv-.5)*11600.*span;
        color*=1.+detailMix*(grit(metres*.67)*.17+grit(metres*2.76)*.18+grit(metres*7.35)*.14);
      }
      if(trailAlpha>0.){
        vec2 loc=(uv-trailCenter)*4.+.5;
        if(max(abs(loc.x-.5),abs(loc.y-.5))<.499){
          float path=texture2D(tracks,loc).a;
          color=mix(color,vec3(.84,.72,.51)*light,min(1.,path*trailAlpha));
        }
      }
      float edge=abs(fract(elevation/50.+.5)-.5);
      float width=${derivatives?'max(.001,fwidth(elevation)/50.)':'.025'};
      float stroke=(1.-smoothstep(.18,1.,edge/width))*(1.-smoothstep(.18,.55,width));
      vec3 ink=mix(vec3(.97,.94,.76),vec3(.12,.21,.17),smoothstep(.42,.65,color.g));
      gl_FragColor=vec4(mix(color,ink,stroke*contours*.47),1.);
    }`);
  gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  
  attr=gl.getAttribLocation(program,'vertex');gl.enableVertexAttribArray(attr);
  const indices=[];
  for(let j=0;j<200;j++)for(let i=0;i<200;i++){
    const a=j*201+i;indices.push(a,a+201,a+1,a+1,a+201,a+202);
  }
  count=indices.length;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);

  trailTexture=gl.createTexture();
  gl.uniform1i(gl.getUniformLocation(program,'tracks'),1);
  layers.length=0;
  for(let i=0;i<2;i++){
  const texture=gl.createTexture();layers.push({texture,buffer:gl.createBuffer()});gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  }
}
// Rasterize the local OSM trail network once per fort, then drape it on the DEM.
function uploadTrails(){
  const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const ctx=canvas.getContext('2d'),[cx,cy]=data.fort;
  ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=n*2.4/2900;
  for(const f of features)if(f.kind==='path'){
    ctx.beginPath();
    f.corners.forEach(([u,v],i)=>ctx[i?'lineTo':'moveTo'](n*((u-cx)*4+.5),n*((v-cy)*4+.5)));
    ctx.stroke();
  }
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,trailTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform2f(gl.getUniformLocation(program,'trailCenter'),cx,cy);
  gl.activeTexture(gl.TEXTURE0);
}
function upload(h,image,wide=false){
  if(wide&&!gl)return;
  if(!gl){$('#flat').src=image.src;$('#flat').hidden=false;return}
  const layer=layers[wide?0:1];
  gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer);gl.bindTexture(gl.TEXTURE_2D,layer.texture);
  const mesh=new Float32Array(h.length*4);
  for(let i=0;i<h.length;i++){
    const dx=(h[i+1]??h[i])-(h[i-1]??h[i]),dy=(h[i+201]??h[i])-(h[i-201]??h[i]);
    const factor=wide?3:1;
    mesh.set([(i%201)/200,Math.floor(i/201)/200,h[i]/11600,clamp(1+(dx+dy)*.0026/factor,.72,1.22)],4*i);
  }
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  if(!wide)stoneModel.terrace(gl,layer,mesh);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
}
if(gl)setup();else{$('#tilt').disabled=true;$('#outline').hidden=true;$('#quality').textContent='Shaded relief'}
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(now){
  frame=0;if(!data)return;
  if(section)routeTick(now);
  const movie=section&&playback.film?filmCamera():null;
  if(orbit)angle=(angle+Math.min(now-last,50)*.009+540)%360-180;
  if(targetZoom!==null){
    zoom+=(targetZoom-zoom)*(reduced.matches?1:1-Math.exp(-clamp(now-last,1,36)/86));
    if(Math.abs(targetZoom-zoom)<.001*zoom){zoom=targetZoom;targetZoom=null}
  }
  last=now;
  const w=innerWidth,h=innerHeight,mobile=w<=740&&h>560;
  const k=flight?Math.min(1,(now-flight)/1100):1;
  const ease=1-(1-k)**3;
  if(k===1)flight=0;
  const bearing=movie?.bearing??angle*rad,pitch=movie?(gl?movie.pitch:0):tilted?cameraPitch()*ease:0;
  const c=Math.cos(bearing),s=Math.sin(bearing),p=Math.cos(pitch),q=Math.sin(pitch);
  const scale=movie?.scale??(section?fitTrail():Math.min(w*3.18,Math.max(w*1.45,h*2.1)))*zoom*(.76+.24*ease);
  const fort=section?data.trail.points.at(-1):data.fort,base=section?data.trail.points[0]:data.base;
  const center=movie?movie.focus:section?data.trail.center:(focus||fort);
  const cx=center[0]+x,cy=center[1]+y,cz=center[2];
  const gateView=picked?.single&&showModels()&&/gate|darwaja|nagarkhana/i.test(picked.name);
  const ox=movie?w*.5:w*(w>920?(gateView||section?.60:.55):.5),oy=movie?h*(mobile?.42:.46):section?h*(mobile?clamp(.5-129/h,.288,.39):.47):gateView?h*(mobile?.51:.60):mobile?h*.415:h*.46;
  const a=[c*scale,-s*scale,0,ox-scale*(c*cx-s*cy)];
  const b=[s*p*scale,c*p*scale,-q*scale,oy-scale*(p*(s*cx+c*cy)-q*cz)];
  // Keep fort labels and the base line registered to the same perspective as the mesh.
  const lens=gl&&(tilted||movie)?scale/(Math.max(w,h)*2.65)*ease:0;
  const project=([u,v,z])=>{
    const d=1-lens*(q*(s*(u-cx)+c*(v-cy))+p*(z-cz));
    return d<=0?[-2000,-2000]:[ox+(a[0]*u+a[1]*v+a[3]-ox)/d,oy+(b[0]*u+b[1]*v+b[2]*z+b[3]-oy)/d];
  };
  if(gl){
    const ratio=Math.min(2.25,Math.max(devicePixelRatio,section?1.35:zoom>6?1.3:1),Math.sqrt(3300000/(w*h)));
    gl.uniform1f(gl.getUniformLocation(program,'routeScale'),scale/11600);
    gl.uniform1f(gl.getUniformLocation(program,'detailMix'),showModels()?clamp((scale-18000)/44000,0,1):0);
    gl.uniform1f(gl.getUniformLocation(program,'natural'),satellite?1:0);
    gl.uniform1f(gl.getUniformLocation(program,'contours'),$('#outline').getAttribute('aria-pressed')==='true'?1:0);
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch)}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(gl.getUniformLocation(program,'camera'),2*ox/w-1,1-2*oy/h,lens);
    gl.uniform4f(gl.getUniformLocation(program,'rowX'),2*a[0]/w,2*a[1]/w,0,2*a[3]/w-1);
    gl.uniform4f(gl.getUniformLocation(program,'rowY'),-2*b[0]/h,-2*b[1]/h,-2*b[2]/h,1-2*b[3]/h);
    gl.uniform4f(gl.getUniformLocation(program,'rowZ'),-s*q,-c*q,-p,q*(s*cx+c*cy)+p*cz);
    for(const [i,layer] of layers.entries()){
      // At close range the detail mesh fills the frustum, so skip the regional pass.
      if(!i&&scale>18*Math.max(w,h)&&Math.max(Math.abs(cx-.5),Math.abs(cy-.5))<.15&&pitch<1.13)continue;
      gl.uniform1f(gl.getUniformLocation(program,'trailAlpha'),i&&!section&&featurePicker.value!=='off'?clamp(8400/scale,.69,3.2):0);
      const highRes=i&&section&&data.routeDEM;
      gl.uniform1f(gl.getUniformLocation(program,'routeLight'),highRes?.84:0);
      const modified=i&&showModels()&&layer.terrace;
      gl.bindBuffer(gl.ARRAY_BUFFER,highRes?layer.route:modified||layer.buffer);
      gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
      gl.bindTexture(gl.TEXTURE_2D,layer.texture);
      gl.uniform1f(gl.getUniformLocation(program,'span'),i?1:3);
      if(i)gl.clear(gl.DEPTH_BUFFER_BIT);
      if(highRes){
        for(let patch=0;patch<4;patch++){
          gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,201*201*16*patch);
          gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
        }
      }else if(modified)gl.drawArrays(gl.TRIANGLES,0,layer.size);else gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    }
    if(showModels())stoneModel.draw(gl,program,attr);
  }else{
    $('#flat').style.transform='matrix('+[a[0]/w,b[0]/w,a[1]/h,b[1]/h,a[3],b[3]].join(',')+')';
  }
  const path=points=>'M'+points.map(pt=>project(pt).map(n=>n.toFixed(1)).join(',')).join('L');
  drawFeatures(project,path);
  if(section)showTrail(project,path);
  for(const [name,pt] of [['summit',fort],['base',base]]){
    const [u,v]=project(pt);$('#'+name).style.transform='translate('+u+'px,'+v+'px) translate(-50%,calc(-100% - 16px))';
  }
  $('#north b').style.transform='rotate('+angle+'deg)';
  $('#bearing input').value=angle;
  $('#summit').hidden=!!picked;document.body.classList.toggle('route-view',section);
  document.body.classList.toggle('southbound',section&&project(base)[1]<project(fort)[1]);$('#summit').classList.toggle('compact',zoom>3);
  const metres=11600/scale;
  const bar=[1,2,5,10,20,50,100,200,500,1000,2000].filter(n=>n<=96*metres).pop()||5;
  $('#scale').style.width=bar/metres+'px';
  $('#modelNote').hidden=!section&&!showModels()&&!picked;
  $('#scale').textContent=bar>=1000?bar/1000+' km':bar+' m';
  if(orbit||flight||targetZoom!==null)schedule();
}
function spin(value){orbit=value;$('#orbit').setAttribute('aria-pressed',orbit);$('#orbit').textContent=orbit?'Pause':'Orbit';schedule()}
const reports={
  'node/2857750315':['Bastions reported at 75 and 65 ft. Sides and profiles estimated.','https://dgipr.maharashtra.gov.in/sites/default/files/2020-07/MAhead-Mar2020.pdf#page=47'],
  'node/13299455335':['Gateway reported at 6 m. Bastion shapes estimated.','https://dgipr.maharashtra.gov.in/sites/default/files/2020-08/MAhead-JUN%202015.pdf#page=27'],
  'node/3721058066':['Kalyan Gate · Bastion radii and heights estimated.','https://dsource.in/dcontent/idc-archive/collection/view-pdf.php?file=doc%2Fravi-rao-project-3-report.pdf#page=32'],
  'node/3721058067':['One mapped point for the three northern gateways. Form estimated.','https://heritageuniversityofkerala.com/Publications/P1/33_Joshi_PPJ_20230202.pdf#page=9']
};
function sync(){
  const report=reports[picked?.id],note=$('#modelNote');
  note.textContent=report?report[0]:picked?.kind==='water'?'Mapped shoreline. Water levels vary.':picked?.single&&!/gate|darwaja|nagarkhana|bastion/i.test(picked.name)?'Mapped point only. No surveyed structure.':'3D estimates · Mapped paths and water';
  if(report){
    const a=document.createElement('a');a.textContent=' Source ↗';a.href=report[1];a.target='_blank';a.rel='noopener';note.append(a);
  }
  $('#tilt').textContent=tilted?'2D':'3D';
  $('#base').hidden=!section;$('#playback').hidden=!section;
  if(!section)closeRoute();
  for(const el of ['#line','#edge','#travelled','#halo','#cursor','#trail'])$(el).style.display=section?'':'none';
  $('#trail').hidden=!section;$('#cursor').removeAttribute('hidden');
  $('#places').hidden=section||!features.length;
  $('#visit').hidden=section||!gl||!window.WebGL2RenderingContext;
  $('#base').textContent='Trail start';
  if(data)$('#summit').textContent=section?data.trail.end:$('h1').textContent;
  if(section)note.textContent='Mapped segment only · Check trail conditions locally';
  $('#approach').textContent=section?'Back to fort':'View route';
  $('#quality').textContent=(satellite?'Sentinel-2 · 10 m':'Shaded relief')+(section&&data?.routeDEM?' / GLO-30':'');
  $('#hint').textContent=section?'Drag the profile to inspect elevation':(gl?'Pinch to zoom · Twist or Shift-drag to rotate':'Flat relief view · WebGL unavailable');
  schedule();
}
function home(){
  targetZoom=null;pitchOffset=0;focus=null;x=y=angle=0;zoom=1;
  const outline=features.find(f=>f.kind==='wall'||f.kind==='boundary');
  if(!section&&outline&&data){
    const w=innerWidth,h=innerHeight,small=w<=740;
    const pts=outline.corners;
    const bounds=axis=>{
      const vals=pts.map(p=>p[axis]);
      return [Math.min(...vals),Math.max(...vals)];
    };
    const [l,r]=bounds(0),[t,b]=bounds(1);
    const width=r-l,height=b-t;
    const fit=Math.min(w*(small?.71:.47)/width,h*(small?.31:.60)/height);
    zoom=clamp(fit/Math.min(w*3.18,Math.max(w*1.45,h*2.1)),.8,5);
    focus=[(l+r)/2,(t+b)/2,data.fort[2]];
  }
  spin(false);flight=reduced.matches?0:performance.now();sync();
}
const resources=Promise.all([json('detail-bounds.json'),json('state.json')]);
async function load(keepCamera=false){
  const token=++serial;$('#visit').disabled=$('#approach').disabled=true;
  if(!keepCamera){closeRoute();seekRoute(0)}
  const f=destinations.find(d=>d.id===location.hash.slice(1))||destinations[0];
  $('#status').hidden=false;$('#status').textContent='Preparing '+f.name+'…';spin(false);
  try{
    const suffix=satellite?'-natural.webp':'.webp';
    const image=new Image();image.src=folder+f.id+suffix;
    const wide=new Image();wide.src=folder+f.id+'-wide'+suffix+'?v=15';
    const surface=fetch(folder+f.id+'-route.dem').then(r=>r.arrayBuffer()).then(buf=>buf.byteLength===401*401*2?new Int16Array(buf):null).catch(()=>null);
    const [[bounds,state],buf,outer,dataset,routeDEM]=await Promise.all([resources,fetch(folder+f.id+'.dem').then(r=>r.arrayBuffer()),fetch(folder+f.id+'-wide.dem').then(r=>r.arrayBuffer()),mappedFeatures,surface,image.decode(),wide.decode()]);
    if(token!==serial)return;
    const heights=new Int16Array(buf);
    const [[west,north],,[east,south]]=bounds[f.id];
    const merc=lat=>Math.asinh(Math.tan(lat*rad));
    function point([lon,lat]){
      const u=(lon-west)/(east-west),v=(merc(north)-merc(lat))/(merc(north)-merc(south));
      const a=u*200,b=v*200,i=Math.floor(a),j=Math.floor(b),dx=a-i,dy=b-j;
      const k=j*201+i;
      const h=dx+dy<=1?heights[k]*(1-dx-dy)+heights[k+1]*dx+heights[k+201]*dy:
        heights[k+202]*(dx+dy-1)+heights[k+201]*(1-dx)+heights[k+1]*(1-dy);
      return [u,v,h/11600];
    }
    data={id:f.id,heights,fort:point([...f.point].reverse()),base:point([...sections[f.id].base].reverse())};
    data.routeDEM=routeDEM;
    data.trail=buildTrail(f,coord=>routePoint(point,routeDEM,coord));
    if(gl&&routeDEM)uploadRouteSurface(routeDEM);
    prepareFeatures(dataset,f.id,point,keepCamera===true);
    if(gl){uploadTrails();stoneModel.build(gl,features,heights)}
    upload(new Int16Array(outer),wide,true);upload(heights,image);
    $('#summit').textContent=$('h1').textContent=f.name;$('#base').textContent=district[f.id];
    const [village,,,km,duration]=guide[f.id];
    $('#trailFact').textContent='From '+village+' · '+km+' km round trip · '+duration;
    $('#district').textContent=f.district.toUpperCase()+' DISTRICT';
    $('#info').textContent=(f.approximate?'≈ ':'')+f.elevation.toLocaleString('en-IN')+' m  ·  '+f.point[0].toFixed(4)+'° N  '+f.point[1].toFixed(4)+'° E';
    $('select').value=f.id;$('#planTrek').href='budget.html?v=48#'+f.id;$('#back').href='atlas.html?v=48#'+f.id;
    document.querySelectorAll('#list button').forEach(b=>b.setAttribute('aria-pressed',b.value===f.id));
    const [l,t,r,b,z]=state;
    $('#cluster').style.left=(((f.point[1]+180)/360*2**z-l)/(r-l)*100)+'%';
    $('#cluster').style.top=(((1-merc(f.point[0])/Math.PI)*2**(z-1)-t)/(b-t)*100)+'%';
    $('#status').hidden=true;$('#visit').disabled=$('#approach').disabled=false;
    $('#layer').textContent=satellite?'Relief':'Satellite';
    $('#quality').textContent=satellite?'Sentinel-2 · 10 m':'Shaded relief';
    if(keepCamera===true){sync()}else{
      section=false;home();
      const view=new URLSearchParams(location.search).get('view');
      if(view==='close'&&gl)$('#closeup').click();
      if(view==='walk'&&gl)$('#visit').click();
      if(view==='route'||view==='cinematic'){$('#approach').click();if(view==='cinematic')startRoute(true)}
    }
  }catch(error){
    if(token!==serial)return;
    if(satellite){satellite=false;load(keepCamera);return}
    $('#status').textContent='Terrain unavailable. Reload to retry.';console.error(error)}
}
function overview(open){
  $('aside').hidden=!open;spin(false);
  for(const el of document.querySelectorAll('body > :is(main,div,section,footer)'))el.inert=open;
  if(open)$('#dismiss').focus();else $('#state').focus();
}
function choose(id){overview(false);if(location.hash==='#'+id)home();else location.hash=id}
for(const f of destinations){
  $('select').add(new Option(f.name,f.id));
  const btn=document.createElement('button');btn.value=f.id;btn.textContent=f.name;
  const height=document.createElement('span');height.textContent=f.elevation+' m ↗';btn.append(height);
  btn.onclick=()=>choose(f.id);$('#list').append(btn);
}
$('select').onchange=e=>choose(e.target.value);
$('#state').onclick=()=>overview(true);$('#dismiss').onclick=()=>overview(false);
$('#cluster').onclick=()=>choose($('select').value);
$('#approach').onclick=()=>{
 if(!data)return;
 picked=null;featurePicker.value='';section=!section;home();
 if(section)startRoute();
};
$('#orbit').onclick=()=>spin(!orbit);
$('#outline').onclick=e=>{
  const visible=e.target.getAttribute('aria-pressed')!=='true';
  schedule();e.target.setAttribute('aria-pressed',visible);
};
$('#layer').onclick=()=>{satellite=!satellite;load(true)};
function showModels(){return gl&&tilted&&!section&&featurePicker.value!=='off'&&$('#models').getAttribute('aria-pressed')==='true'}
$('#models').hidden=!gl;
$('#models').onclick=()=>{
  const enabled=!showModels();
  if(enabled){
    tilted=true;
    if(section||featurePicker.value==='off'){featurePicker.value='';locate()}
  }
  $('#models').setAttribute('aria-pressed',enabled);sync();
};
$('#tilt').onclick=()=>{tilted=!tilted;sync()};
$('#reset').onclick=()=>{featurePicker.value='';locate()};
function rotate(value){spin(false);angle=value;schedule()}
$('#north').onclick=()=>rotate(0);
$('#bearing input').oninput=e=>rotate(+e.target.value);
function magnify(factor){spin(false);targetZoom=clamp((targetZoom??zoom)*factor,.72,Math.max(12,360000/Math.min(innerWidth*3.18,Math.max(innerWidth*1.45,innerHeight*2.1))));schedule()}
$('#closeup').onclick=()=>{
  if(!data)return;
  if(gl){tilted=true;$('#models').setAttribute('aria-pressed','true')}
  const start={raigad:'node/2857750315',rajgad:'node/13299455335',sinhagad:'node/3721058066'}[data.id];
  if(features.some(f=>f.id===start)){featurePicker.value=start;locate();return}
  section=false;home();
  zoom=2.6;
  sync();
};
$('#plus').onclick=()=>magnify(1.23);$('#minus').onclick=()=>magnify(1/1.23);
scene.onwheel=e=>{e.preventDefault();if(playback.film)return;magnify(Math.exp(-clamp(e.deltaY,-120,120)*.002))};
function cameraPitch(){return clamp((section?.44:.83+.21*clamp((zoom-3)/10,0,1))+pitchOffset,.1,1.27)}
const fingers=new Map();
let tap=null;
scene.oncontextmenu=e=>e.preventDefault();
scene.onpointerup=e=>{
  if(tap&&tap.target.closest('#features')&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<5)
    tap.target.dispatchEvent(new MouseEvent('click'));
  tap=null;
};
function gap(){const [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
scene.onpointerdown=e=>{if(playback.film)return;tap=fingers.size?null:e;scene.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);spin(false)};
scene.onpointermove=e=>{
  const prev=fingers.get(e.pointerId);if(!prev)return;
  if(e.shiftKey||e.buttons===2){
    pitchOffset=clamp(pitchOffset+(prev.clientY-e.clientY)*.004,-.94,.84);
    rotate((angle+(e.clientX-prev.clientX)*.34+540)%360-180);
    fingers.set(e.pointerId,e);return;
  }
  const old=fingers.size===2?gap():0;
  fingers.set(e.pointerId,e);
  if(old){
    const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId);
    const twist=p=>Math.atan2(p.clientY-other.clientY,p.clientX-other.clientX);
    angle=(angle+(twist(e)-twist(prev))/rad+540)%360-180;
    magnify(Math.max(1,gap())/old);return
  }
  const scale=(section?fitTrail():Math.min(innerWidth*3.18,Math.max(innerWidth*1.45,innerHeight*2.1)))*zoom;
  const dx=(e.clientX-prev.clientX)/scale,dy=(e.clientY-prev.clientY)/scale/(tilted?Math.cos(cameraPitch()):1);
  const c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  x=clamp(x-c*dx-s*dy,-.27,.27);y=clamp(y+s*dx-c*dy,-.27,.27);schedule();
};
scene.onlostpointercapture=e=>fingers.delete(e.pointerId);
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('aside').hidden)overview(false);
 if(e.target!==scene||playback.film)return;
 if(e.key==='+'||e.key==='=')magnify(1.2);
 if(e.key==='-')magnify(1/1.2);
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate((angle+(e.key==='ArrowLeft'?-10:10)+540)%360-180);
});
addEventListener('resize',schedule);addEventListener('hashchange',()=>{if($('#immersion').open)$('#immersion').close();load()});
canvas.addEventListener('webglcontextrestored',()=>{setup();load()});
window.addEventListener("DOMContentLoaded",()=>load(),{once:true});
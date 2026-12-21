'use strict';
// Geometry is in metres. Only plan positions come from the ODbL extract.
// Vertical profiles, openings, materials and roof forms are interpretive.
// Local gateway dimensions. Only Raigad bastion heights and Rajgad gate height
// have published measurements. All other proportions are original estimates.
const gatewayStudies={
 raigad:{node:2857750315,title:'Maha Darwaja',height:13.56,towers:[[-10,3.8,6.45,75*.3048],[8.6,-1.7,4.45,65*.3048]]},
 rajgad:{node:13299455335,title:'Balekilla Maha Darwaja',height:6,towers:[[-10,3,6.45,6],[9,-1,5.25,5.7]]},
 sinhagad:{node:3721058066,title:'Kalyan Gate',height:8.2,towers:[[-9,1.4,5.3,7],[8.2,.5,4.45,6.5]]}
};
const stoneModel=(()=>{
  const M=11600;
  let vertices,buffer,total,ground,portals;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const offset=([x,y,z],dx,dy,dz=0)=>[x+dx,y+dy,z+dz];
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  function tri(a,b,c,mat){
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
    let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    const length=Math.hypot(nx,ny,nz);
    if(length<1e-7)return;
    if(nz<0){nx=-nx;ny=-ny;nz=-nz}
    const light=.73+.5*Math.max(0,(-.55*nx-.46*ny+.69*nz)/length);
    const wall=Math.abs(nz)<length*.38;
    for(const pt of [a,b,c]){
      const [px,py,pz]=pt;
      vertices.push(px/M,py/M,pz/M,light,wall?(Math.abs(nx)>Math.abs(ny)?py:px):px,
        wall?pz:py,mat,Math.max(0,pz-ground(px,py)));
    }
  }
  function quad(a,b,c,d,mat){tri(a,b,c,mat);tri(c,d,a,mat)}
  function beam(a,b,width,lo,hi,material=1,cap=2){
    const len=distance(a,b);if(len<.01)return;
    const x=(b[1]-a[1])/len*width/2,y=(a[0]-b[0])/len*width/2;
    const row=z=>[offset(a,x,y,z),offset(b,x,y,z),offset(b,-x,-y,z),offset(a,-x,-y,z)];
    const p=row(lo),q=row(hi);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(p[i],p[j],q[j],q[i],material)}
    quad(...q,cap);
  }
  function rampart(points,width,height,ruin=false){
    let run=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],len=distance(a,b);
      if(len<.02)continue;
      if(portals.some(g=>{
        const mid=mix(a,b,.5),dx=mid[0]-g.x,dy=mid[1]-g.y;
        return Math.abs(dx*g.c+dy*g.s)<4.4&&Math.abs(dy*g.c-dx*g.s)<8;
      }))continue;
      const lip=ruin?height*(.68+.28*Math.sin(i*.76)**2):height;
      const p=mix(a,b,-.14/len),q=mix(a,b,1+.14/len);
      beam(p,q,width,-2,lip);
      beam(p,q,width+.2,lip-.16,lip+.12,2,2);
      if(!ruin&&width>2){
        const dx=(b[1]-a[1])/len*(width*.36),dy=(a[0]-b[0])/len*(width*.36);
        beam(offset(p,dx,dy),offset(q,dx,dy),.66,lip,lip+.7);
        for(let t=run;t<len;t+=3.1){
          const end=Math.min(t+1.35,len);
          beam(offset(mix(a,b,t/len),dx,dy),offset(mix(a,b,end/len),dx,dy),.7,lip+.65,lip+1.44);
        }
        run=(run-len%3.1+3.1)%3.1;
      }
    }
  }
  function roundTower(center,radius,h){
    const pt=(i,r,z)=>offset(center,Math.cos(i*Math.PI/16)*r,Math.sin(i*Math.PI/16)*r,z);
    for(let i=0;i<32;i++){
      const a=pt(i,radius,h),b=pt(i+1,radius,h);
      quad(pt(i,radius+.7,-6),pt(i+1,radius+.7,-6),b,a,1);
      tri(offset(center,0,0,h),a,b,2);
      const lip=.75+.2*Math.sin(i*.6)+.12*Math.cos(i*1.4);
      beam(a,b,.76,0,lip);
      beam(a,b,.83,lip,lip+.13,2);
      if(i%7===2)beam(a,b,.56,lip+.13,lip+.47);
      beam(a,b,.8,-.42,-.15,2);
    }
  }
  function gate(o,rotation,name,id){
    const raigad=id==='node/2857750315',balekilla=id==='node/13299455335';
    // The published dimensions refer to the entire elevation, including the parapet.
    const study=Object.values(gatewayStudies).find(g=>id==='node/'+g.node);
    const size=study?study.height/10.27:name.includes('nagarkhana')?1:.82;
    const first=vertices.length;
    const pos=(x,y,z=0)=>offset(o,x*Math.cos(rotation)-y*Math.sin(rotation),x*Math.sin(rotation)+y*Math.cos(rotation),z);
    for(let i=-6;i<6;i++){
      const a=pos(-2.4,i),b=pos(2.4,i);
      a[2]=ground(a[0],a[1]);b[2]=ground(b[0],b[1]);
      beam(a,b,1.04,-.45,.12,1,5);
    }
    for(const side of [-1,1]){
      const a=pos(side*2.2,0),b=pos(side*6,0);
      beam(a,b,5,-5,9);
      beam(a,b,5.6,8.65,9.3,2);
      // Recess the opening behind a stepped stone surround.
      for(const face of [-1,1]){
        for(const [x,w,h,depth] of [[2.2,.48,3.65,.24],[4.95,.64,8.65,.26],[4.74,1.05,1.05,.38]]){
          beam(pos(side*x,face*2.5),pos(side*(x+w),face*2.5),depth*2,-.4,h,2);
        }
        beam(pos(side*2.18,face*2.5),pos(side*3,face*2.5),.73,3.38,3.68,2);
        if(balekilla){
          const x=side*1.38,y=face*2.55;
          const diamond=[pos(x-.38,y,7.4),pos(x,y,7.94),pos(x+.38,y,7.4),pos(x,y,6.86)];
          for(let k=0;k<4;k++)tri(diamond[k],diamond[(k+1)%4],pos(x,face*2.84,7.4),2);
        }
      }
    }
    if(study){
      for(const [x,y,r,h] of study.towers)roundTower(pos(x,y),r,h/size-1.27);
      beam(pos(6,0),pos(14,4),3.3,-4,7.6);
      beam(pos(13,3.5),pos(18,6),3.15,-4,6.1);
      beam(pos(-12,2),pos(-21,-2),3.5,-4,7.2);
    }else if(name.includes('nagarkhana')){
      beam(pos(-5,0),pos(5,0),4.7,9.3,12.4);
      beam(pos(-5.4,0),pos(5.4,0),5.4,12.4,12.8,2);
    }else{
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const end=k=>pos(side*(5+k*2),k*(side===1?1.2:-.55));
        beam(end(i),end(i+1),3.2,-3,7.8-i*(side===1?1.24:.75));
      }
    }
    const arch=(t,y)=>pos(2.2*Math.cos(t),y,3.6+2.4*Math.sin(t));
    for(let i=0;i<16;i++){
      const t=i*Math.PI/16,r=(i+1)*Math.PI/16;
      for(const side of [-2.5,2.5]){
        const a=arch(t,side),b=arch(r,side);
        const c=pos(2.2*Math.cos(r),side,9),d=pos(2.2*Math.cos(t),side,9);
        if(side>0)quad(a,b,c,d,1);else quad(b,a,d,c,1);
        const rim=(theta,radius)=>pos(radius*Math.cos(theta),side*1.092,3.6+(radius+.2)*Math.sin(theta));
        const size=i===7||i===8?2.88:2.7;
        const l=rim(t,2.2),u=rim(r,2.2),v=rim(r,size),w=rim(t,size);
        quad(l,u,v,w,2);quad(a,b,u,l,4);
        quad(w,v,pos(size*Math.cos(r),side,3.6+(size+.2)*Math.sin(r)),pos(size*Math.cos(t),side,3.6+(size+.2)*Math.sin(t)),1);
      }
      quad(arch(t,2.5),arch(r,2.5),arch(r,-2.5),arch(t,-2.5),4);
    }
    beam(pos(-6,0),pos(6,0),5.6,8.8,9.45,2);
    for(const side of [-1,1]){
      beam(pos(-6.2,side*2.45),pos(6.2,side*2.45),.86,8.45,8.73,2);
      beam(pos(-5.9,side*2.1),pos(5.9,side*2.1),.72,9.4,10.12);
      beam(pos(-6,side*2.1),pos(6,side*2.1),.88,10.12,10.27,2);
    }
    // Shallow relief around the arch. Motif placement and carving profiles are illustrative.
    if(raigad||balekilla){
      for(const x of [-3.4,3.4])for(const side of [-1,1]){
        const rosette=(i,r,y)=>pos(x+r*Math.cos(i*Math.PI/8),side*y,6.33+r*Math.sin(i*Math.PI/8));
        for(let j=0;j<16;j++){
          const a=rosette(j,.66,2.53),b=rosette(j+1,.66,2.53);
          tri(a,b,rosette(0,0,2.78),2);
          tri(rosette(j,.48,2.66),rosette(j+1,.48,2.66),rosette(j+.5,.21,2.83),1);
        }
      }
    }
    for(let j=first;j<vertices.length;j+=8){
      for(let axis=0;axis<3;axis++)vertices[j+axis]=o[axis]/M+(vertices[j+axis]-o[axis]/M)*size;
      vertices[j+4]*=size;vertices[j+5]*=size;
      vertices[j+7]=Math.max(0,vertices[j+2]*M-ground(vertices[j]*M,vertices[j+1]*M));
    }
  }
  function house(points,temple){
    const corners=points.slice(0,-1);
    const z=Math.max(...corners.map(p=>p[2]))+.4;
    const top=corners.map(([x,y])=>[x,y,z+4.3]);
    const center=top.reduce((a,p)=>a.map((v,i)=>v+p[i]/top.length),[0,0,0]);
    const apex=offset(center,0,0,temple?4.8:2.9);
    for(let i=0;i<top.length;i++){
      const j=(i+1)%top.length,a=top[i],b=top[j];
      const len=distance(a,b);if(len<.3)continue;
      const foot=offset(corners[i],0,0,-2),end=offset(corners[j],0,0,-2);
      quad(foot,end,b,a,1);
      beam(a,b,.56,-.29,.03,2);
      beam(a,b,.36,-4.3,-3.86,2);
      const e=mix(center,a,1.1),f=mix(center,b,1.1);
      tri(e,f,apex,3);
      beam(e,apex,.18,0,.13,2);
      const n=Math.floor(len/3.6);
      for(let k=0;k<n;k++){
        const l=mix(a,b,(k+.5)/n-.51/len),r=mix(a,b,(k+.5)/n+.51/len);
        beam(l,r,.16,k===0?-4.25:-2.9,-1.38,4,4);
      }
    }
    if(temple)beam(offset(apex,-.13,0),offset(apex,.13,0),.26,-.2,1,2);
  }
  function court(corners){
    // A stepped plinth and two low foundation courses within the court footprint.
    const [origin]=corners;
    const base=(x,y)=>{
      const u=origin[0]+x,v=origin[1]+y;
      return [u,v,ground(u,v)+.17];
    };
    for(let i=-104;i<-4;i+=4){
      for(let j=3;j<59;j+=4)quad(base(i,j),base(i+4,j),base(i+4,j+4),base(i,j+4),5);
    }
    for(const j of [8,53]){
      beam(base(-94,j),base(-16,j),5,-.8,.5,1,2);
      for(let i=-93;i<-16;i+=4){
        const a=base(i,j);
        beam(a,offset(a,1,0),1.1,.4,1.1);
      }
    }
    for(let i=0;i<5;i++){
      beam(base(-102+i,16+i),base(-102+i,46-i),17-i*2,-2,.6+i*.42,1,2);
      beam(base(-81-i,26),base(-81-i,36),1.15,-1,.24+i*.2,1,2);
    }
    for(let i=-90;i<-14;i+=2){
      quad(base(i,29),base(i+2,29),base(i+2,34),base(i,34),2);
    }
  }
  function build(gl,features,terrain){
    vertices=[];
    ground=(x,y)=>{
      const a=x/M*200,b=y/M*200,i=Math.floor(a),j=Math.floor(b),dx=a-i,dy=b-j,k=j*201+i;
      return dx+dy<=1?terrain[k]*(1-dx-dy)+terrain[k+1]*dx+terrain[k+201]*dy:
        terrain[k+202]*(dx+dy-1)+terrain[k+201]*(1-dx)+terrain[k+1]*(1-dy);
    };
    const meters=p=>p.map(n=>n*M);
    const walls=features.filter(f=>['wall','boundary'].includes(f.kind)||f.id==='way/1492684864');
    portals=features.filter(f=>f.single&&/gate|darwaja|nagarkhana/i.test(f.name)).map(f=>{
      const [x,y]=meters(f.centre);
      let direction=0,best=20;
      for(const wall of walls)for(let i=1;i<wall.pts.length;i++){
        const a=meters(wall.pts[i-1]),b=meters(wall.pts[i]),d=distance([x,y],mix(a,b,.5));
        if(d<best){best=d;direction=Math.atan2(b[1]-a[1],b[0]-a[0])}
      }
      // Use the walking axis at the mapped gate where paths share its actual node.
      const links=[];
      for(const trail of features.filter(t=>t.kind==='path')){
        const index=trail.corners.findIndex(p=>distance(meters(p),[x,y])<.1);
        if(index<0)continue;
        for(const i of [index-1,index+1])if(trail.corners[i])links.push(meters(trail.corners[i]));
      }
      if(links.length===2)direction=Math.atan2(links[1][1]-links[0][1],links[1][0]-links[0][0])-Math.PI/2;
      if(f.name==='Nagarkhana')direction=Math.PI/2;
      if(direction>Math.PI/2)direction-=Math.PI;
      if(direction< -Math.PI/2)direction+=Math.PI;
      f.direction=direction;
      return {x,y,c:Math.cos(direction),s:Math.sin(direction)};
    });
    const original=ground;
    for(const portal of portals)portal.z=original(portal.x,portal.y);
    ground=(x,y)=>{
      const z=original(x,y);
      for(const portal of portals){
        const d=Math.hypot(x-portal.x,y-portal.y);
        if(d<25){
          const t=Math.max(0,(d-12)/13);
          return portal.z+(z-portal.z)*t*t*(3-2*t);
        }
      }
      return z;
    };
    for(const f of features){
      if(f.kind==='path'||f.kind==='water')continue;
      const center=meters(f.centre),corners=f.corners.map(meters),line=f.pts.map(meters);
      for(const pt of [...line,...corners,center])pt[2]=ground(pt[0],pt[1]);
      const name=f.name.toLowerCase();
      if(f.kind==='wall')rampart(line,3.3,5.8);
      else if(f.kind==='ruin'||(f.kind==='building'&&/palace|mahal|wade|darbar/.test(name))){
        rampart(line,1.45,f.kind==='ruin'?1.55:2.8,true);
        if(f.id==='way/1492684864')court(corners);
        if(name==='market'){
          for(let i=0;i<2;i++){
            const a=corners[i?4:1],b=corners[i?3:2];
            const dx=(b[1]-a[1])/distance(a,b)*(i?1:-1),dy=(a[0]-b[0])/distance(a,b)*(i?1:-1);
            for(let j=1;j<22;j++){
              const p=mix(a,b,j/22),q=offset(p,dx*9,dy*9);
              p[2]=ground(p[0],p[1]);q[2]=ground(q[0],q[1]);
              beam(p,q,.8,-.8,1.05);
            }
          }
        }
      }else if(f.kind==='building')house(corners,name.includes('temple'));
      else if(f.single&&/gate|darwaja|nagarkhana/.test(name))gate(center,f.direction||0,name,f.id);
      else if(name.includes('bastion'))roundTower(center,6,6);
    }
    if(buffer)gl.deleteBuffer(buffer);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    total=vertices.length/8;vertices=null;
  }
  function draw(gl,program,attr){
    if(!total)return;
    const detail=gl.getAttribLocation(program,'detail');
    const mode=gl.getUniformLocation(program,'model');
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,32,0);
    gl.enableVertexAttribArray(detail);gl.vertexAttribPointer(detail,4,gl.FLOAT,false,32,16);
    if(gl.getContextAttributes().stencil){
      gl.enable(gl.STENCIL_TEST);gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(mode,2);gl.drawArrays(gl.TRIANGLES,0,total);
      gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);
    }
    gl.uniform1f(mode,1);gl.drawArrays(gl.TRIANGLES,0,total);
    gl.uniform1f(mode,0);gl.disableVertexAttribArray(detail);
  }
  // Subdivide only cells touching a gate. The other triangles retain the original grid.
  function terrace(gl,layer,mesh){
    const tris=[];
    for(let j=0;j<200;j++)for(let i=0;i<200;i++){
      const k=(j*201+i)*4;
      if(!portals.some(o=>Math.abs(o.x-(i+.5)*58)<55&&Math.abs(o.y-(j+.5)*58)<55)){
        for(const a of [k,k+804,k+4,k+4,k+804,k+808])tris.push(mesh[a],mesh[a+1],mesh[a+2],mesh[a+3]);
        continue;
      }
      const n=24;
      function vertex(a,b){
        const x=(i+a/n)/200,y=(j+b/n)/200;
        const shade=((1-a/n)*mesh[k+3]+a/n*mesh[k+7])*(1-b/n)+((1-a/n)*mesh[k+807]+a/n*mesh[k+811])*b/n;
        tris.push(x,y,ground(x*M,y*M)/M,shade);
      }
      for(let a=0;a<n;a++)for(let b=0;b<n;b++){
        vertex(a,b);vertex(a,b+1);vertex(a+1,b);
        vertex(a+1,b);vertex(a,b+1);vertex(a+1,b+1);
      }
    }
    if(layer.terrace)gl.deleteBuffer(layer.terrace);
    layer.terrace=gl.createBuffer();layer.size=tris.length/4;
    gl.bindBuffer(gl.ARRAY_BUFFER,layer.terrace);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tris),gl.STATIC_DRAW);
  }
  return {build,draw,terrace};
})();
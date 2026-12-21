'use strict';
// Four 201 x 201 patches share the terrain index buffer, including the common edges.
function uploadRouteSurface(heights) {
  const layer=layers[1],stride=201*201*4;
  const mesh=new Float32Array(4*stride);
  const h=(x,y)=>heights[401*clamp(y,0,400)+clamp(x,0,400)]*.1;
  for(let tile=0;tile<4;tile++){
    let k=stride*tile;
    for(let j=0;j<=200;j++)for(let i=0;i<=200;i++){
      const x=i+200*(tile%2),y=j+200*(tile>>1),z=h(x,y);
      // Northwest light and broad sky occlusion in valleys.
      const dx=(h(x+1,y)-h(x-1,y))/58,dy=(h(x,y+1)-h(x,y-1))/58;
      const normal=Math.sqrt(1+dx*dx+dy*dy);
      const key=(.64*dx+.49*dy+.61)/normal;
      const hollow=(h(x-4,y)+h(x+4,y)+h(x,y-4)+h(x,y+4))*.25-z;
      mesh[k++]=x/400;mesh[k++]=y/400;mesh[k++]=z/11600;
      mesh[k++]=clamp(1+.51*(key-.51)-clamp(hollow*.005,-.11,.12),.6,1.33);
    }
  }
  layer.route??=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,layer.route);
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
}
function routePoint(point,heights,coord){
  const [u,v]=point(coord);
  if(!heights)return point(coord);
  const x=u*400,y=v*400,i=Math.floor(x),j=Math.floor(y);
  const k=401*j+i,a=x-i,b=y-j;
  const z=a+b<=1?heights[k]*(1-a-b)+heights[k+1]*a+heights[k+401]*b:
    heights[k+402]*(a+b-1)+heights[k+401]*(1-a)+heights[k+1]*(1-b);
  return [u,v,z/116000];
}
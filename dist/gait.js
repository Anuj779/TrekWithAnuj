'use strict';
// Ground coordinates use a 900 × 410 reference copy of the landscape. Each
// control point lies on the dirt track; all contacts share the camera transform.
const trailY = [402,390,378,367,355,347,337,328,317,308,299,289,280,270,261,253];
const trailX = [631,624,622,622,626,633,646,655,650,645,643,642,645,651,662,677];
const cycles = 10;
function pathAt(time){
  const depth=(1-Math.exp(-.72*time))/(1-Math.exp(-.72));
  const y=389-122*depth;
  let i=0;
  while(i<trailY.length-2 && y<trailY[i+1]) i++;
  const u=(y-trailY[i])/(trailY[i+1]-trailY[i]);
  const a=trailX[i], b=trailX[i+1];
  const m=(b-trailX[Math.max(0,i-1)])*.5;
  const n=(trailX[Math.min(i+2,trailX.length-1)]-a)*.5;
  return {x:a+(m+((3*(b-a)-2*m-n)+(2*(a-b)+m+n)*u)*u)*u,y,scale:.40*(1-.6*depth)};
}
// Take a short uphill step, transfer weight, then release the trailing boot.
function groundContact(cycle, offset, lane, lift) {
  const step = Math.floor(cycle - offset);
  const phase = cycle - offset - step;
  const plant = index => {
    const p = pathAt((index + offset + .31) / cycles);
    return {x: p.x + lane * p.scale, y: p.y};
  };
  const start = plant(step);
  const swing = Math.max(0, (phase - .62) / .38);
  const end = plant(step + 1);
  const advance = swing * swing * (3 - 2 * swing);
  const clearance = lift * Math.sin(Math.PI * swing) ** 2;
  return {
    x: start.x + (end.x - start.x) * advance,
    y: start.y + (end.y - start.y) * advance,
    lift: clearance, swing, phase
  };
}
const rig = new Image();
rig.src = 'assets/day-trekker-rig.webp';
const rigW = 189;
const cameraSin = .41, cameraCos = Math.sqrt(1-cameraSin*cameraSin);
function project(p) {
  return {x:p.x, y:p.z*cameraSin-p.h*cameraCos};
}

// In the rear view the knee folds mainly away from the camera. Limit its
// visible deflection from the hip–ankle line as weight transfers to the boot.
function projectedKnee(hip, ankle, swing, heading) {
  const dx=ankle.x-hip.x, dy=ankle.y-hip.y;
  const span=Math.hypot(dx,dy);
  const flex=Math.sin(Math.PI*swing)**2;
  const bend=span*(.009+.039*flex);
  const lateral=heading/Math.sqrt(1+heading*heading);
  return {x:hip.x+dx*.515+lateral*bend, y:hip.y+dy*.515-bend*.36};
}

function drawGait(ctx,t,root){
  if(!rig.naturalWidth)return;
  const canvas=ctx.canvas;
  ctx.setTransform(canvas.width/300,0,0,canvas.height/380,150*canvas.width/300,340*canvas.height/380);
  ctx.clearRect(-150,-340,300,380);
  const cycle=t*cycles, angle=cycle*2*Math.PI;
  const ahead=pathAt(t+.01), behind=pathAt(t-.01);
  const heading=(ahead.x-behind.x)*cameraSin/(behind.y-ahead.y);
  // Weight moves toward the planted leg before the other boot clears the dirt.
  const load=-Math.sin(angle)*2.2;
  const settle=.65*Math.cos(angle*2);
  const pelvis={x:load,z:0,h:154-settle};
  const hips=project(pelvis);
  const offsetX=hips.x-87, offsetY=hips.y-145;
  function localContact(offset,lane,lift){
    const p=groundContact(cycle,offset,lane,lift);
    return {x:(p.x-root.x)/root.scale,z:(p.y-root.y)/(root.scale*cameraSin),h:p.lift,swing:p.swing,phase:p.phase};
  }
  const left=localContact(0,-12,4.4),right=localContact(.5,12,4.4);
  const pole=localContact(.97,41,6);
  function shadow(contact,width){
    const ground=project({...contact,h:0});
    ctx.fillStyle='rgba(34,26,19,'+(.24*Math.exp(-contact.h*.2))+')';
    ctx.beginPath();ctx.ellipse(ground.x,ground.y,width,1.25,0,0,Math.PI*2);ctx.fill();
  }
  shadow(left,8);shadow(right,8);shadow(pole,2);
  function leg(contact,side){
    const hip={...pelvis,x:pelvis.x+side*13};
    const ankle={x:contact.x,z:contact.z,h:contact.h+14};
    const knee=projectedKnee(project(hip),project(ankle),contact.swing,heading);
    const sole=project(contact), joint=project(ankle);
    const source=side<0?{layer:1,hip:73,knee:72,ankle:72,foot:73,bottom:277}
                        :{layer:2,hip:100,knee:100,ankle:100,foot:102,bottom:304};
    const top=project(hip);
    const anchors=[
      [145,offsetX,top.y-145],
      [216,knee.x-source.knee,knee.y-216],
      [source.bottom-17,joint.x-source.ankle,joint.y-(source.bottom-17)]
    ];
    // Warp the fabric between anatomical joints; draw the boot separately so
    // its sole keeps its shape through the weight-bearing part of each step.
    for(let i=0;i<2;i++){
      const [a,x0,y0]=anchors[i],[b,x1,y1]=anchors[i+1];
      ctx.save();ctx.transform(1,0,(x1-x0)/(b-a),1+(y1-y0)/(b-a),x0,a+y0);
      ctx.drawImage(rig,source.layer*rigW,a,rigW,b-a,0,0,rigW,b-a+.18);ctx.restore();
    }
    // Use the same grounded boot profile on both sides. The photographed
    // right sole faced the viewer even while that foot was bearing weight.
    const roll=1-.12*Math.sin(Math.PI*contact.swing);
    ctx.save();ctx.translate(sole.x,sole.y);
    ctx.scale(side<0?1:-1,roll);
    ctx.drawImage(rig,rigW+59,255,27,24,-14,-19,27,21);
    ctx.restore();
  }
  if(left.z<right.z){leg(left,-1);leg(right,1);}else{leg(right,1);leg(left,-1);}

  // Shear the whole photographed upper body around the waistband. Its bottom
  // edge shares the hip transform used by both trouser legs.
  const shoulderShift=.007*Math.sin(angle);
  const chestX=offsetX-145*shoulderShift;
  const grip={x:chestX+142+130*shoulderShift,y:offsetY+130};
  const tip=project(pole);
  const sx=-17,sy=150,dx=tip.x-grip.x,dy=tip.y-grip.y;
  const a=(dx*sx+dy*sy)/(sx*sx+sy*sy),b=(dy*sx-dx*sy)/(sx*sx+sy*sy);
  ctx.save();ctx.translate(grip.x,grip.y);ctx.transform(a,b,-b,a,0,0);
  ctx.drawImage(rig,3*rigW,0,rigW,310,-142,-130,rigW,310);ctx.restore();

  ctx.save();
  ctx.transform(1,0,shoulderShift,1,chestX,offsetY);
  ctx.drawImage(rig,0,0,rigW,310,0,0,rigW,310);
  ctx.restore();
}

from pathlib import Path
p=Path(__file__).resolve().parents[1]/'dist/explore.js'
s=p.read_text(encoding='utf8')
s=s.replace('uniform vec4 rowX,rowY,rowZ;', 'uniform vec4 rowX,rowY,rowZ; uniform vec3 camera;')
s=s.replace('gl_Position=vec4(dot(rowX,v),dot(rowY,v),dot(rowZ,v),1.);',"""float depth=dot(rowZ,v);
      float lens=depth*camera.z;
      gl_Position=vec4(vec2(dot(rowX,v),dot(rowY,v))+camera.xy*lens,depth*.35,1.+lens);""")
s=s.replace('  const project=([u,v,z])=>[a[0]*u+a[1]*v+a[3],b[0]*u+b[1]*v+b[2]*z+b[3]];',"""  // Keep fort labels and the base line registered to the same perspective as the mesh.
  const lens=gl&&tilted?scale/(Math.max(w,h)*2.65)*ease:0;
  const project=([u,v,z])=>{
    const d=1-lens*(q*(s*(u-cx)+c*(v-cy))+p*(z-cz));
    return d<=0?[-2000,-2000]:[ox+(a[0]*u+a[1]*v+a[3]-ox)/d,oy+(b[0]*u+b[1]*v+b[2]*z+b[3]-oy)/d];
  };""")
s=s.replace("    gl.uniform4f(gl.getUniformLocation(program,'rowX')","    gl.uniform3f(gl.getUniformLocation(program,'camera'),2*ox/w-1,1-2*oy/h,lens);\n    gl.uniform4f(gl.getUniformLocation(program,'rowX')")
s=s.replace('1+(dx+dy)*.0026/factor','1+(dx+dy)*.0026/factor')
s=s.replace('zoom=section?1:Math.min(innerWidth<560?1.05:1.5,innerWidth*3.6/innerHeight)*(data?.id===\'rajgad\'?2.4:data?.id===\'sinhagad\'?1.65:1)',"zoom=section?1:Math.min(innerWidth<560?1:1.25,innerWidth*3.6/innerHeight)*(data?.id==='rajgad'?1.35:data?.id==='sinhagad'?1.25:1)")
s=s.replace('  zoom=3.5;', '  zoom=2.6;')
p.write_text(s,encoding='utf8')

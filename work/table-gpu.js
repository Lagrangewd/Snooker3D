// Mesh renderer for all cameras. Render the stationary parts only on camera
// changes. Gameplay overlays and the moving balls stay on the main canvas.
const tableVertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 attributes;
uniform vec4 axis;
uniform vec4 projection;
uniform vec4 center;
uniform vec3 balls[22];
uniform mat3 cueBasis;
uniform vec3 cueOrigin;
flat out int paintID;
out vec3 pos, N;
out vec2 uv;
out float visibility;
flat out int material;
void main(){
 vec3 world=position;
 N=normal;
 if(attributes.w==15.){
  world=cueOrigin+cueBasis*position;
  N=cueBasis*normal;
 }
 paintID=0;
 if(attributes.w>=12. && attributes.w<14.){
  vec3 ball=balls[gl_InstanceID];
  world.xy+=ball.xy;paintID=int(ball.z+.5);
 }
 vec3 d=world-center.xyz;
 float side=dot(axis.xy,d.xy);
 float along=dot(vec2(-axis.y,axis.x),d.xy);
 float y=along*axis.z-d.z*axis.w;
 float front=along*axis.w+d.z*axis.z;
 float distanceToEye=center.w-front;
 float nearClip=max(26.,center.w-3650.);
 float farClip=center.w+4500.;
 vec2 xy=vec2(side,-y)*projection.xy+projection.zw*distanceToEye;
 float z=center.w>100000.?-front/4500.*distanceToEye:
    distanceToEye+2.*nearClip*(distanceToEye-farClip)/(farClip-nearClip);
 gl_Position=vec4(xy,z,distanceToEye);
 pos=world;uv=attributes.xy;visibility=attributes.z;material=int(attributes.w+.5);
}`;
const tablePixel=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye;
uniform mat3 cueBasis;
uniform sampler2D weave;
uniform vec4 bed;
uniform vec4 cut;
uniform vec2 baulk;
in vec3 pos,N;
in vec2 uv;
in float visibility;
flat in int material;
flat in int paintID;
out vec4 result;
float sq(float x){return x*x;}
float roll(float x){return exp(-x*x);}
float grain(vec2 q){return texture(weave,q/256.).r-.5;}
${cueGL}
float ambient(vec2 x){
 float horizontal=length(vec2(max(0.,max(cut.x-x.x,x.x-bed.x*.5+cut.y)),cut.z+x.y))-cut.z;
 if(x.x>bed.x*.25)horizontal=length(vec2(max(0.,x.x-bed.x*.5+cut.y),cut.w+x.y))-cut.w;
 float vertical=length(vec2(max(0.,cut.x-x.y),cut.z+x.x))-cut.z;
 float d=max(0.,min(horizontal,vertical));
 float corner=length(x+vec2(23.))-52.;
 float mid=length(vec2(x.x-bed.x*.5,x.y+59.77))-46.;
 float hole=max(0.,min(corner,mid));
 return (1.-.47*exp(-d*.074)-.108*exp(-d*.019))*(1.-.42*exp(-hole*.071));
}
vec3 baize(vec3 p,vec3 n,vec3 v){
 vec2 e=min(p.xy,bed.xy-p.xy);
 vec2 a=(p.xy/bed.xy-.5)*2.;
 float side=clamp(1.-.090*a.x*a.x-.09*a.y*a.y-.061*pow(abs(a.x*a.y),3.),.62,1.);
 float pools=.971+.036*cos(.006*p.x-.8)*roll(a.y*1.15);
 float light=side*pools;
 float fleck=texelFetch(weave,ivec2(gl_FragCoord.xy)&ivec2(255),0).r-.5;
 float lint=grain(uv*vec2(.6,1.8))*.12+grain(uv*vec2(1.8,2.4))*.125+fleck*.085;
 if(material==0){
  light*=ambient(e);
  float stripe=max(.65,fwidth(p.x)*.52),d=length(p.xy-vec2(baulk.x,bed.y*.5));
  float fall=max(.65,fwidth(d)*.64);
  float marking=1.-smoothstep(1.1-stripe,1.1+stripe,abs(p.x-baulk.x));
  if(p.x<baulk.x)marking=max(marking,1.-smoothstep(1.1-fall,1.1+fall,abs(d-baulk.y)));
  vec3 color=vec3(.105,.532,.226)*light*(1.+lint);
  color+=vec3(.019,.047,.027)*pow(1.-v.z,3.);
  return mix(color,vec3(.85,.9,.757),.72*marking);
 }
 if(material==11)light*=.73;
 float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
 float rounded=clamp(.61+.39*n.z+.13*n.x+.065*n.y,.37,1.08);
 vec3 color=vec3(.119,.562,.246)*rounded;
 color+=vec3(.14,.15,.074)*rim*.64;
 if(material==1){
  // Grazing cloth fibres on the convex rubber nose.
  float shoulder=roll((p.z-40.6)/1.68)*smoothstep(0.,.56,1.-n.z);
  color+=vec3(.135,.196,.123)*shoulder;
 }
 return color*visibility*light*(1.+lint);
}
void main(){
 vec3 v=normalize(eye-pos),n=N*inversesqrt(max(dot(N,N),.000001));
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 vec3 light=normalize(vec3(-.45,-.52,.85));
 float face=clamp(dot(v,n),0.,1.);
 float fresnel=pow(1.-face,4.);
 float l=.49+.33*max(dot(n,light),0.)+.22*n.z+.12*max(0.,n.x);
 float glint=pow(max(dot(r,light),0.),38.);
 float lamp=roll((r.z-.69)*21.)*(.15+.85*abs(r.y))+.5*roll((r.z-.38)*46.);
 float vertical=pow(max(.0,cos(atan(r.y,r.x)*7.+.2)),14.)*roll((r.z-.1)*2.);
 float spec=lamp+glint+.7*vertical;
 float fiber=grain(uv*1.45);
 vec3 col;
 if(material==15)col=cueMaterial(n,v,r);
 else if(material==0||material==1||material==11) col=baize(pos,n,v);
 else if(material==2||material==3||material==8){
  vec2 a=material==8?uv.yx:uv;
  float twist=grain(a*vec2(.014,.069))*5.4+grain(a*vec2(.029,.224))*1.9+2.1*sin(a.x*.016);
  float y=a.y+twist;
  float rings=sin(y*1.39+sin(.41*y)+.21*twist);
  float streak=grain(vec2(a.x*.044,y*.65))*.26+grain(vec2(a.x*.015,y*.18))*.24+rings*.058;
  vec3 walnut=vec3(.354,.126,.078)+vec3(.50,.215,.108)*streak;
  if(material==8)walnut*=vec3(.78,.71,.72);
  if(material==3)walnut*=.39;
  float broad=roll((r.z-.65)*3.)*.045;
  if(abs(n.z)>.9)broad+=.033*(1.+cos((a.x+105.)*.006));
  float gloss=spec*.21+fresnel*.13+broad*.65;
  col=visibility*(walnut*l+vec3(1.,.9,.79)*gloss);
 } else if(material==4){
  float bump=texture(weave,uv/147.).g-.5;
  float pits=grain(uv*.32);
  float folds=.024*sin(uv.x*.23+uv.y*.19+pits)*smoothstep(24.,41.,pos.z);
  float hide=.96+.17*bump+.12*fiber+.07*pits+folds;
  col=vec3(.934,.748,.515)*(.59+.26*max(dot(light,n),0.)+.19*n.z+.11*max(n.x,0.))*hide;
  col+=vec3(.11,.108,.1)*(fresnel+glint*.73+.5*lamp);
  col*=visibility;
 } else if(material==5||material==7){
  float reflectivity=.28+.44*(.5+.5*r.z)+.28*sin(r.z*15.+.3);
  vec3 tint=material==5?vec3(.97,.701,.337):vec3(.17,.159,.15);
  col=tint*(reflectivity+.43*spec)+vec3(.98,.94,.83)*(.4*spec+.13*fresnel);
  col*=visibility;
 } else if(material==6||material==10){
  float thread=1.+.075*sin(uv.x*1.96-uv.y*4.);
  col=(material==6?vec3(.946,.9,.791):vec3(.60,.367,.172))*(l+.11)*visibility*thread;
  if(material==6){
   vec2 edge=min(pos.xy,bed.xy-pos.xy);
   vec2 inside=normalize(vec2(edge.x>800.?0.:1.,1.));
   float outer=1.-smoothstep(-.59,-.08,dot(inside,v.xy*sign(bed.xy*.5-pos.xy)));
   float depth=clamp((-pos.z-10.)/132.,0.,1.);
   col*=mix(.77*exp(-depth*2.5),.96,outer);
  }
 } else if(material==14){
  if(dot(N,v)<0.)discard;
  col=vec3(.035,.031,.026)*(.97-.69*uv.y);
 } else if(material==12){
  vec3 pigment[8]=vec3[8](vec3(.99,.98,.928),vec3(.962,.013,.064),vec3(1.,.776,.03),vec3(.033,.55,.215),vec3(.59,.205,.061),vec3(.045,.227,.969),vec3(1.,.40,.59),vec3(.05,.054,.07));
  col=pigment[paintID]*(.34+.65*clamp(.73*n.z+.35,0.,1.)+.1*face);
  col+=vec3(.016,.079,.032)*max(-r.z,0.)+vec3(.13,.15,.147)*fresnel;
  float panel=(1.-smoothstep(.21,.31,abs(r.x)))*(1.-smoothstep(.56,.70,abs(r.y)))*step(.01,r.z);
  col+=vec3(1.,.983,.924)*(.69*panel+.53*glint+.13*lamp);
 } else if(material==13){
  float d=length(uv-.5);
  if(d>.49)discard;
  float opacity=.57*exp(-d*d*16.)+.36*(1.-smoothstep(.16,.28,d));
  result=vec4(vec3(.008,.048,.024)*opacity,opacity);
  return;
 } else col=vec3(.147,.08,.049)*visibility*(.76+.24*n.z+.2*fiber);
 result=vec4(max(col,vec3(.007)),1.);
}`;
function gpuRenderer(mesh){
 const glCanvas=document.createElement('canvas');
 const gl=glCanvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 const shader=(type,src)=>{
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  return sh;
 };
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,tableVertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,tablePixel));
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 function buffers(data){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
  for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,4,24]]){
   gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,offset);gl.enableVertexAttribArray(i);
  }
  return vao;
 }
 const cueData=makeCueMesh(),cueVAO=buffers(cueData),tableVAO=buffers(mesh);
 const uniform=name=>gl.getUniformLocation(program,name);
 const basis=uniform('cueBasis'),origin=uniform('cueOrigin');
 const axis=uniform('axis'),projection=uniform('projection'),center=uniform('center'),eye=uniform('eye');
 gl.uniform4f(uniform('bed'),W,H,R,NOSE);gl.uniform4f(uniform('cut'),ct,mt,cr,mr);gl.uniform2f(uniform('baulk'),B,DR);
 let seed=125;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const textureData=new Uint8Array(256*256*2);
 for(let i=0;i<65536;i++){
  textureData[i*2]=rnd()*255;
  textureData[i*2+1]=rnd()**.68*245;
 }
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,textureData);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const ballData=new Float32Array(66),uniformBalls=uniform("balls[0]");
 gl.enable(gl.DEPTH_TEST);
 glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cache='';dirty=true});
 glCanvas.addEventListener('webglcontextrestored',()=>{tableRenderer=undefined;cache='';dirty=true});
 return function draw(m,under,stick=null){
  if(gl.isContextLost())return false;
  const w=round(cw*dpr),h=round(ch*dpr);
  if(glCanvas.width!==w||glCanvas.height!==h){glCanvas.width=w;glCanvas.height=h;gl.viewport(0,0,w,h)}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(axis,m.ux,m.uy,m.si,m.co);
  gl.uniform4f(projection,2*m.F/cw,2*m.F/ch,2*m.cx/cw-1,1-2*m.cy/ch);
  gl.uniform4f(center,m.ox,m.oy,m.z,m.L);
  gl.uniform3f(eye,m.ox-m.uy*m.co*m.L,m.oy+m.ux*m.co*m.L,m.z+m.si*m.L);
  if(stick){
   gl.bindVertexArray(cueVAO);
   gl.uniform3fv(origin,stick.origin);
   gl.uniformMatrix3fv(basis,false,[...stick.axis,...stick.side,...stick.top]);
   gl.drawElements(gl.TRIANGLES,cueData.indices.length,gl.UNSIGNED_INT,0);
   c.drawImage(glCanvas,0,0,cw,ch);return true;
  }
  gl.bindVertexArray(tableVAO);
  if(under||m.L>1000){
   gl.drawElements(gl.TRIANGLES,under?mesh.fullCount:mesh.tableTopCount,gl.UNSIGNED_INT,0);
  }else{
   // Cull the many individual cotton threads outside the lens. Account for
   // perspective near the edge and include each complete leather surround.
   gl.drawElements(gl.TRIANGLES,mesh.pocketParts[0].offset,gl.UNSIGNED_INT,0);
   for(const part of mesh.pocketParts){
    const p=project(part.cx,part.cy);
    const depth=max(p.depth,26),dx=abs((p.x-m.cx)/p.k),dy=abs((p.y-m.cy)/p.k);
    if(p.depth< -250||dx>230+(depth+230)*cw*.5/m.F||dy>260+(depth+260)*ch*.72/m.F)continue;
    gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,part.offset*4);
   }
  }
  if(m.closeup||m.studio){
   let count=0;
   for(const b of game.balls)if(b.live){
    ballData.set([b.x,b.y,b.n],count*3);count++;
   }
   gl.uniform3fv(uniformBalls,ballData);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.drawElementsInstanced(gl.TRIANGLES,6,gl.UNSIGNED_INT,mesh.shadowStart*4,count);
   gl.depthMask(true);gl.disable(gl.BLEND);
   gl.drawElementsInstanced(gl.TRIANGLES,mesh.shadowStart-mesh.fullCount,gl.UNSIGNED_INT,mesh.fullCount*4,count);
  }
  c.drawImage(glCanvas,0,0,cw,ch);
  return true;
 };
}

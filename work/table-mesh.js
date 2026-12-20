// The mesh is built once in the same right-handed, millimetre coordinate system
// as the game. z=0 is the cloth, and z increases above the slate.
function makeTableMesh(){
 const points=[],indices=[],pocketParts=[];
 const BED=0,CUSHION=1,WOOD=2,DARK=3,HIDE=4,METAL=5,CORD=6,IRON=7,LEGS=8,LINER=9,STITCH=10,EDGE=11;
 const rimX=135.5,rimY=131,railBack=54,drop=52,margin=23+drop*Math.SQRT1_2;
 const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const d=hypot(...a)||1;return a.map(x=>x/d)};
 const mix=(x,y,t)=>x+(y-x)*t;
 const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const bezier=(a,b,d,e,t)=>a.map((x,i)=>x*(1-t)**3+3*b[i]*t*(1-t)**2+3*d[i]*t*t*(1-t)+e[i]*t*t*t);
 // Smooth normals across the periodic seams of turned wood, leather and cord.
 function surface(material,nu,nv,at,loopU=false,loopV=false){
  const start=points.length/10,w=nu+1;
  const verts=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)verts.push(at(i/nu,j/nv,i,j));
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const n=j*w+i,p=verts[n],here=start+n;
   const du=sub(verts[i===nu?(loopU?j*w+1:n):n+1],verts[i===0?(loopU?j*w+nu-1:n):n-1]);
   const dv=sub(verts[j===nv?(loopV?w+i:n):n+w],verts[j===0?(loopV?(nv-1)*w+i:n):n-w]);
   const normal=unit(cross(du,dv));
   points.push(p[0],p[1],p[2],...normal,p[3]??p[0],p[4]??p[1],p[5]??1,material);
   if(i&&j)indices.push(here-w-1,here-w,here,here-w-1,here,here-1);
  }
 }
 function tube(path,r,mat,segments=7,ao=1){
  const rings=[];let axis=null,along=0;
  for(let i=0;i<path.length;i++){
   const p=path[i],t=unit(sub(path[min(i+1,path.length-1)],path[max(0,i-1)]));
   if(!axis)axis=abs(t[2])>.95?[0,1,0]:[0,0,1];
   const side=unit(cross(t,axis));axis=unit(cross(side,t));
   if(i)along+=hypot(...sub(p,path[i-1]));
   rings.push([p,side,axis,along]);
  }
  surface(mat,segments,path.length-1,(u,v,i,j)=>{
   const [p,s,n,y]=rings[j],a=u*TAU;
   return [...p.slice(0,3).map((x,k)=>x+r*(s[k]*cos(a)+n[k]*sin(a))),u*r*TAU,y,p[3]??ao];
  },true);
 }
 const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
 // The slate is a physical cutout. Follow the turned cloth over a small fillet
 // into the vertical drop instead of painting a dark round mark over the bed.
 const flat=(x1,y1,x2,y2)=>surface(BED,1,1,(u,v)=>[mix(x1,x2,u),mix(y1,y2,v),0]);
 const block=126;
 flat(-margin,block,W+margin,H-block);
 for(const y of [0,H]){
  const [l,h]=y?[H-block,H+margin]:[-margin,block];
  flat(block,l,X-block,h);flat(X+block,l,W-block,h);
 }
 for(const k of pockets){
  const {x0,y0,sx,sy,mid}=k;
  const radius=mid?46:drop,ox=mid?0:-23,oy=mid?-margin:-23;
  const evalArc=(u,r,z)=>{
   const a=mid?PI*u:PI*(u-.25);
   return [x0+sx*(ox+r*cos(a)),y0+sy*(oy+r*sin(a)),z];
  };
  const arc=seq(64,t=>t);
  if(mid)arc.push(Math.atan2(block+margin,block)/PI,1-Math.atan2(block+margin,block)/PI);
  else {
   const side=.25-Math.atan2(margin+oy,block-ox)/PI;
   arc.push(side,1-side);
  }
  arc.sort((a,b)=>a-b);
  surface(BED,arc.length-1,1,(u,v,i)=>{
   const a=mid?PI*arc[i]:PI*(arc[i]-.25);
   const outer=min(mid?1e6:(margin+oy)/max(.0001,-min(sin(a),cos(a))),(block-ox)/max(.0001,mid?abs(cos(a)):cos(a)),(block-oy)/max(.0001,sin(a)));
   return evalArc(arc[i],mix(radius,outer,v),0);
  });
  const roll=[[0,0,1],[-1,-.18,.99],[-2.1,-.9,.93],[-3,-2.2,.75],[-3.2,-4,.58],[-3.2,-10,.45],[-3.2,-42,.14]];
  surface(EDGE,arc.length-1,roll.length-1,(u,v,i,j)=>{
   const [d,z,ao]=roll[j];return [...evalArc(arc[i],radius+d,z),u*PI*radius,z,ao];
  });
 }
 // Rubber section. The precise striking line (offset 0) follows the engine
 // arcs through both knuckles. The top cloth eases into the timber rebate.
 const nose=[[16,-1,.33],[13,3,.47],[6,19,.69],[1.8,31,.84],[.4,35.5,.92],[0,NOSE,1],[.6,40.4,1.03],[2,41.6,1.05],[5,42.45,1.03],[10,42.9,1],[20,43,1],[33,42.5,.98],[45,42,.955],[51,41.45,.9],[53.5,40.5,.77],[54.5,38,.46]];
 for(const rail of rails){
  const {at,start,end,r1,r2,vertical}=rail;
  const n=32,line=16;
  function section(i,j){
   const [v,z,ao]=nose[j];
   const head=i<=n,tail=i>=n+line;
   const r=head?r1:r2,dir=head?-1:1,s=head?start:end;
   const a=head?(1-i/n)*PI*.5:tail?((i-n-line)/n)*PI*.5:0;
   const w=sin(a),t=clamp(v/railBack,0,1),top=j>=5;
   let U,V;
   if(head||tail){
    // At z=NOSE this is exactly (s + dir*r*sin(a), r - r*cos(a)).
    // A wider heel tucks into the rebate, with no reverse fold on the end.
    const off=top?1.9*t*t:v*.57;
    U=s+dir*(r-off)*w;
    const arc=(r-off)*(1-cos(a));
    V=top?mix(r*(1-cos(a)),54.5+14*w**8,t):arc+off;
   }else{
    U=mix(start,end,(i-n)/line);V=top?t*54.5:v*.57;
   }
   return [...at(U,V),z,U,V+z,ao*(1-.19*w**3)];
  }
  surface(CUSHION,2*n+line,nose.length-1,(_,__,i,j)=>section(i,j));
  for(const i of [0,2*n+line]){
   surface(CUSHION,nose.length-6,5,(u,v,j,h)=>{
    const crown=section(i,j+5),foot=section(i,5-h),origin=section(i,5);
    const factor=1-u*.77;
    return [crown[0]+(foot[0]-origin[0])*factor,crown[1]+(foot[1]-origin[1])*factor,
      foot[2]+(crown[2]-origin[2])*(1-v),crown[3],foot[2],foot[5]*(1-.63*u)];
   });
  }
  // End-grain radius, recessed feather strip and rounded polished rail.
  const width=vertical?rimX:rimY;
  const left=start-(r1===mr?mt-49:ct-30),right=end+(r2===mr?mt-49:ct-30);
  const profile=[[53,-56,.43],[53,34,.46],[54,40,.64],[55,42,.9],[58,43,1],[62,43.1,1],[64,42.25,.75],[66,42.05,.58],[67,42.8,.91],[72,43,1],[width-15,43,1],[width-10,42.8,1],[width-5,41.8,1],[width-2,39.5,.98],[width-.4,36,.97],[width,32,.98],[width,10,.93],[width-1,7,.92],[width-3,5,.88],[width-5,3,.71],[width-5,-6,.61],[width-3,-8,.75],[width-2,-10,.8],[width-2,-48,.95],[width-3,-54,.87],[width-6,-57,.78],[width-10,-59,.55],[53,-59,.4],[53,-56,.43]];
  const lengths=[left,left+1,left+3,left+6,left+14,left+30,...seq(14,t=>mix(left+59,right-59,t)),right-30,right-14,right-6,right-3,right-1,right];
  function frame(i,j){
   const U=lengths[i],d=min(U-left,right-U);
   let [v,z,ao]=profile[j];
   const bevel=max(0,1-d/6)**2*5.2;
   v+=v<width*.65?bevel:-bevel;z+=z<0?bevel:-bevel;
   return [...at(U,v),z,U,v+43-z,ao*(.68+.32*min(1,d/15))];
  }
  surface(WOOD,lengths.length-1,profile.length-1,(u,v,i,j)=>frame(i,j),false,true);
  for(const i of [0,lengths.length-1]){
   surface(WOOD,profile.length-1,1,(u,v,j)=>v?[...at(lengths[i],90),-4,0,0,.45]:frame(i,j));
  }
  const strip=(h,z,h2,z2,mat,light=1)=>surface(mat,1,1,(u,v)=>[...at(mix(left+6,right-6,u),mix(h,h2,v)),mix(z,z2,v),u*1400,v*3,light]);
  strip(65,42.78,66.3,42.78,DARK);
  strip(width-4.5,.3,width-4.5,-3.3,METAL,.75);
  strip(width-1.7,-42,width-1.7,-44,DARK);
  // Recessed fittings in the vertical face, never on the baize.
  for(const t of [.13,.38,.62,.87]){
   const U=mix(left,right,t);
   const bolt=[[9.2,-2.6],[9,-1],[7.3,-.45],[6,-.8],[5.4,-1.1],[4.5,-.8],[1,-.7]];
   surface(METAL,18,bolt.length-1,(u,v,i,j)=>{
    const [r,d]=bolt[j];return [...at(U+r*cos(TAU*u),width+d),-26+r*sin(TAU*u),r,0,j===3?.25:.86];
   },true);
  }
 }

 // A bent pocket iron wrapped with pale hide. The two ends meet the mortises
 // in the rail. The back curves out over the net and hangs below the slate.
 for(const k of pockets){
  const {mid,x0,y0,sx,sy,cx,cy}=k;
  const firstIndex=indices.length;
  const at=(x,y,z)=>[x0+sx*x,y0+sy*y,z];
  const r=mid?46:drop;
  const bridge=t=>{
   const a=mid?[[55,-91],[26,-91],[41,-127],[0,-127]]:[[36,-93],[-4,-93],[-43,-93],[-68,-68]];
   const [x,y]=bezier(...a,1-abs(t));
   return t>0?[x,y]:mid?[-x,y]:[y,x];
  };
  const section=(t,w,z,light=1)=>{
   const [x,y]=bridge(t),[dx,dy]=unit(sub([...bridge(t+.0001),0],[...bridge(t-.0001),0]));
   return [...at(x+w*dy,y-w*dx,z),t*(mid?72:116),w+z,light];
  };
  // Each section rolls over the iron, then tapers into a soft leather apron.
  const hide=[[-13,-10,.26],[-13.5,-3,.2],[-14,5,.29],[-14.3,18,.43],[-14,28,.635],[-13,32,.86],[-10,35.8,.96],[-6,38.3,1.02],[-1,39.5,1.02],[5,39.1,1],[10,37.3,.99],[13.8,33.5,.98],[15.5,29,.96],[15.8,23,.98],[15.5,12,.99],[15,4,.97],[15.2,-5,.97],[15.6,-19,.94],[16.2,-36,.87],[16.8,-47,.78],[15.5,-49,.6],[12,-49,.54],[11,-47,.5],[10,-39,.42],[-13,-10,.26]];
  function apron(t,j){
   let [w,z,ao]=hide[j];
   const e=abs(t),l=clamp((e-.79)/.21,0,1);
   z+=min(1,max(0,(-z-10)/34))*(5.4*cos(PI*t)-5.2*cos(2*PI*t)+3*cos(3*PI*t)-3*l);
   w*=1+.12*l;
   if(j>10&&j<23)w+=.55*sin(t*13+.2)*max(0,1-z/30);
   return section(t,w,z,ao*(1-.33*l*l));
  }
  surface(HIDE,84,hide.length-1,(u,v,i,j)=>apron((u*2-1)*.945,j),false,true);
  for(const dir of [-1,1]){
   // Brass shoulders and a short, dark gasket between leather and timber.
   const band=[.914,.925,.94,.954,.973,1,1.018];
   surface(METAL,band.length-1,15,(u,v,i,j)=>{
    const [w,z,ao]=hide[j+2];
    const ring=[1.02,1.15,1.23,1.22,1.13,1.1,1.05][i];
    return section(dir*band[i],w*ring,19+(z-19)*ring,ao);
   });
   const body=t=>dir<0?-t:t;
   surface(LINER,1,hide.length-1,(u,v,i,j)=>{
    const p=apron(body(.945),j);return i?section(body(.945),0,-8,.4):p;
   });
   // The cloth heel and leather terminate at a dark padded cheek.
   const cheek=(x,y,z)=>dir>0?at(x,y,z):mid?at(-x,y,z):at(y,x,z);
   const a=mid?48:34,b=mid?49:32;
   surface(LINER,4,2,(u,v)=>[...cheek(mix(a,b,u),mix(-59,-89,u),mix(-37,35,v)),u,v,.37+.36*v]);
   surface(LINER,4,1,(u,v)=>[...cheek(mix(a,b,u)+v*13,mix(-59,-89,u),35),u,v,.48]);
  }
  // Subtle piping and the stitched lower edge follow the scallops.
  const hem=seq(56,t=>{
   const x=t*1.86-.93,p=apron(x,19);
   return section(x,17.1*(1+.12*clamp((abs(x)-.79)/.21,0,1))+.55*sin(x*13+.2),p[2]+3.7).slice(0,3);
  });
  tube(hem,.64,STITCH,5,.82);
  tube(seq(52,t=>section((t*2-1)*.93,-14.1,10.5).slice(0,3)),.65,STITCH,5,.68);
  const shift=mid?0:-47;
  function net(a,t){
   const bend=t*t*(3-2*t),z=-11-142*t;
   const radius=mix(r-2,33,bend)+1.65*sin(t*TAU);
   return [...at(mix(mid?0:-23,shift,bend)+radius*cos(a),mix(mid?-margin:-23,-88,bend)+radius*sin(a),z),.47+.49*clamp(t*2.15,0,1)];
  }
  // Bridge the non-circular iron to the first hoop. The dark curved
  // return tucks under the cowhide and disappears behind the welt.
  surface(LINER,72,5,(u,v)=>{
   const p=section((u*2-1)*.985,-12.3,-8);
   const a=atan2(sy*(p[1]-cy),sx*(p[0]-cx)),inner=net(a,0);
   return [mix(p[0],inner[0],v),mix(p[1],inner[1],v),mix(p[2],inner[2],v)-sin(v*PI)*4,u*161,v*40,.57-.4*v];
  });
  for(const side of [-1,1]){
   const pt=(x,y,z)=>side>0?at(x,y,z):mid?at(-x,y,z):at(y,x,z);
   const outer=mid?50:33,inner=mid?40:10;
   surface(LINER,1,1,(u,v)=>[...pt(mix(inner,outer,u),mix(-54,-83,v),-9),u,v,.24]);
  }
  // Occlusion behind the far half of the plaiting, leaving the near
  // face open. Keep the winding consistent in all six local frames.
  surface(14,64,24,(u,v)=>{
   const a=u*TAU*sx*sy,p=net(a,v);
   return [p[0]+sx*5*cos(a),p[1]+sy*5*sin(a),p[2],u,v,1];
  },true);
  // Open plaiting, with the dim exit recessed below the shelf.
  surface(LINER,36,1,(u,v)=>[...at(shift+v*34*cos(TAU*u),-88+v*34*sin(TAU*u),-140),u,v,.09],true);
  const strands=18;
  for(const dir of [-1,1])for(let i=0;i<strands;i++){
   const braid=seq(16,t=>{
    const a=TAU*(i+dir*4*t)/strands;
    const p=net(a,t);
    const l=dir*.72*cos(16*PI*t);
    p[0]+=sx*l*cos(a);p[1]+=sy*l*sin(a);
    return p;
   });
   tube(braid,1.39,CORD,6);
  }
  for(const t of [.01,.30,.32,.91,.94,.97,.99])tube(seq(32,u=>net(u*TAU,t)),t<.1?2.1:2.65,CORD,6);
  // Parallel wire runners slung from brackets below each pocket.
  for(const d of [-1,1]){
   const width=-88+23*d;
   const wire=[[shift-28,width,-144],[shift-28,width,-176]];
   for(let i=1;i<=8;i++){
    const a=i*PI/16;
    wire.push([shift-4-24*cos(a),width,-176-24*sin(a)]);
   }
   wire.push([370,width,-184],[382,width,-180],[390,width,-171],[390,width,-153]);
   tube(wire.map(p=>at(...p)),4.6,IRON,8);
  }
  for(const x of [246,389]){
   const z=x===389?-155:-190;
   tube([at(x,-113,z),at(x,-63,z),at(x,-56,z+4),at(x,-56,-64)],4,IRON,8);
   tube([at(x,-56,-65),at(x,-56,-56)],8,METAL,10,.7);
  }
  tube(seq(28,t=>net(TAU*t,1)),4.1,IRON,7);
  pocketParts.push({cx,cy,offset:firstIndex,count:indices.length-firstIndex});
 }
 const tableTopCount=indices.length;

 // Inset mahogany cabinet and a broad supporting rail with a shallow arch
 // between consecutive legs. Square stocks transition to a fluted turning.
 function box(x,y,rx,ry,z0,z1,mat,ao=1){
  const corners=[[-rx,-ry],[rx,-ry],[rx,ry],[-rx,ry]];
  for(let s=0;s<4;s++){
   const a=corners[s],b=corners[(s+1)%4];
   surface(mat,1,1,(u,v)=>[x+mix(a[0],b[0],u),y+mix(a[1],b[1],u),mix(z0,z1,v),u*(s%2?ry:rx)*2,v*(z1-z0),ao*mix(.93,.72,v)]);
  }
  for(const z of [z0,z1])surface(mat,1,1,(u,v)=>[x+rx*(u*2-1),y+ry*(v*2-1),z,u*2*rx,v*2*ry,.44]);
 }
 box(X,Y,X-48,Y-42,-116,-18,DARK);
 const legsX=seq(3,t=>mix(115,W-115,t)),legsY=[115,H-115];
 for(let side=0;side<2;side++){
  for(const vertical of [false,true]){
   const stations=vertical?legsY:legsX;
   const run=(u,v,z)=>vertical?[side?W-v:v,u,z]:[u,side?H-v:v,z];
   for(let h=1;h<stations.length;h++){
    const a=stations[h-1],b=stations[h];
    const profile=[[104,-57,.39],[36,-58,.35],[34,-69,.56],[35,-94,.78],[40,-98,.69],[48,-105,.84],[51,-110,.73],[51,-201,.9],[49,-206,.96],[47,-212,.87],[51,-219,.67],[108,-221,.4],[104,-57,.39]];
    surface(WOOD,32,profile.length-1,(u,v,i,j)=>{
     let [y,z,ao]=profile[j];
     if(z< -180)z+=sin(PI*u)*(vertical?41:29);
     return [...run(mix(a,b,u),y,z),u*(b-a),z,ao];
    },false,true);
    surface(METAL,1,1,(u,v)=>[...run(mix(a,b,u),34,-81-3*v),u,v,.58]);
   }
  }
 }
 const foot=[[84,-809,.58],[90,-804,.68],[91,-796,.83],[93,-785,.92],[92,-778,.85],[86,-775,.77],[90,-769,.92],[96,-757,1],[96,-750,1],[93,-742,.97],[83,-739,.74],[78,-732,.8],[77,-719,.86],[84,-707,.98],[87,-701,.97],[86,-695,.81],[79,-690,.73],[77,-680,.89],[81,-654,.93],[94,-609,.95],[106,-557,.99],[107,-534,1],[104,-515,.88],[98,-505,.76],[90,-500,.77],[89,-499,.9],[89,-487,.97],[83,-482,.69],[78,-473,.83],[78,-462,.92],[83,-454,.98],[93,-448,1],[104,-430,.99],[106,-409,.94],[103,-396,.85],[95,-388,.76],[80,-378,.76],[76,-366,.81],[82,-355,.98],[93,-347,1],[96,-338,.95],[93,-330,.85],[87,-326,.73],[84,-314,.77],[91,-309,.74],[97,-300,.68],[100,-293,.53],[100,-280,.46]];
 for(const y of legsY)for(const x of legsX){
  box(x,y,96,96,-295,-51,LEGS);
  box(x,y,102,102,-302,-284,WOOD);
  for(const [low,high,mat] of [[0,5,METAL],[5,13,LEGS],[13,16,METAL],[16,24,LEGS],[24,27,METAL],[27,foot.length-1,LEGS]]){
   surface(mat,64,high-low,(u,v,i,j)=>{
    let [r,z,ao]=foot[j+low];
    const a=u*TAU,flute=clamp(min((z+689)/45,(-z-499)/32),0,1)*(.5+.5*cos(16*a))**2;
    r-=4*flute;
    return [x+r*cos(a),y+r*sin(a),z,u*600,z,ao*(1-.13*flute)];
   },true);
  }
 }
 const fullCount=indices.length;
 // In inspection views the balls and wood share depth testing. One sphere
 // and one softened contact shadow are instanced per live ball.
 surface(12,40,24,(u,v)=>{
  const h=PI*(v-.5),a=TAU*u;
  return [R*cos(a)*cos(h),R*sin(a)*cos(h),R+R*sin(h)];
 },true);
 const shadowStart=indices.length;
 surface(13,1,1,(u,v)=>[(u-.5)*4*R,(v-.5)*4*R,.11,u,v,1]);
 return {vertices:new Float32Array(points),indices:new Uint32Array(indices),tableTopCount,fullCount,shadowStart,pocketParts};
}

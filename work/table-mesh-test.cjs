const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8').trim();
const js=read('engine.js')+'\n'+read('table-mesh.js');
eval(js+'\n'+`
 const {vertices:v,indices:ix,fullCount,shadowStart,tableTopCount,pocketParts}=makeTableMesh();
 assert.equal(v.length%10,0);assert(v.every(Number.isFinite));
 assert(ix.every(index=>index>=0&&index<v.length/10));
 assert.equal(ix.length,shadowStart+6);assert.equal(pocketParts.length,6);
 assert(fullCount>tableTopCount&&shadowStart>fullCount);
 assert.equal(pocketParts.at(-1).offset+pocketParts.at(-1).count,tableTopCount);
 const noseLine=[],all=[];
 for(let i=0;i<v.length;i+=10){
  if(v[i+9]===1&&v[i+2]===NOSE)noseLine.push({x:v[i],y:v[i+1]});
  if(v[i+9]<12)all.push([v[i],v[i+1],v[i+2]]);
 }
 for(const j of jaws){
  for(let i=0;i<=32;i++){
   const a=i*PI/64,u=j.dir*j.r*sin(a),w=j.s*j.r*cos(a);
   const p={x:j.x+(j.vertical?w:u),y:j.y+(j.vertical?u:w)};
   assert(noseLine.some(q=>dist(p,q)<.001),'jaw vertex misses the physics arc');
  }
 }
 for(const k of pockets){
  const half=(k.mid?MIDDLE:CORNER)/2;
  const side=p=>k.mid?p.x-k.x:(p.x-k.x)*k.sx-(p.y-k.y)*k.sy;
  for(const dir of [1,-1])assert(abs(min(...noseLine.filter(p=>side(p)*dir>0).map(p=>dist(k,p)))-half)<.001);
 }
 const span=i=>all.reduce((a,p)=>max(a,p[i]),-Infinity)-all.reduce((a,p)=>min(a,p[i]),Infinity);
 console.log('Full mesh',v.length/10,'vertices',ix.length/3,'triangles. Overall extents (mm)',[0,1,2].map(span));
 console.log('12 jaws, 396 sample points and 6 throat widths verified to 0.001mm.');
`);
const output=read('../outputs/Snooker3D.html');
for(const name of ['engine.js','table-mesh.js','table-gpu.js','table.js','inspect.js'])assert(output.includes(read(name)),name+' stale in build');
console.log('Offline build matched sources');

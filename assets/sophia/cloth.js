"use strict";
window.SophiaCloth = function(THREE,vrm,curve,ANCHOR_DATA){
// A low resolution world-space simulation cage for Sophia 1.12.
// Map its offsets back into the skinned garment's bind pose each frame.
const jacket=(()=>{
 const V=THREE.Vector3, meshes=[], springs=[], nodes=[], edges=[], surfaces=[];
 vrm.scene.traverse(o=>{
  if(o.isSkinnedMesh)meshes.push(o);
  if(/^(CoatHem_|Sleeve_)/.test(o.name))springs.push([o,o.quaternion.clone()]);
 });
 const byCount=n=>meshes.filter(m=>m.geometry.attributes.position.count===n).sort((a,b)=>a.geometry.attributes.position.getX(0)-b.geometry.attributes.position.getX(0));
 const panels=byCount(3332), sleeves=byCount(3871), trim=byCount(23739)[0];
 let initial=true; const amplitude=1;
 const matrix=new THREE.Matrix4(),mix=new THREE.Matrix4(),inv=new THREE.Matrix3();
 function bindDelta(n){
  const {m,i}=n, a=m.geometry.attributes, sk=m.skeleton;
  mix.elements.fill(0);
  for(let k=0;k<4;k++){
   const w=a.skinWeight.getComponent(i,k);if(!w)continue;
   const j=a.skinIndex.getComponent(i,k);
   matrix.multiplyMatrices(sk.bones[j].matrixWorld,sk.boneInverses[j]);
   for(let c=0;c<16;c++)mix.elements[c]+=w*matrix.elements[c];
  }
  mix.multiply(m.bindMatrix).premultiply(m.bindMatrixInverse).premultiply(m.matrixWorld);
  n.delta.subVectors(n.p,n.goal).applyMatrix3(inv.setFromMatrix4(mix).invert());
 }
 function vertex(m,i,weight,arm){
  const n={m,i,arm,w:weight,goal:new V(),prev:new V(),target:new V(),p:new V(),vel:new V(),old:new V(),normal:new V(),delta:new V(),lambda:new V()};
  nodes.push(n);return n;
 }
 function surface(m){
  const attr=m.geometry.attributes.position;
  const s={m,attr,base:attr.array.slice(),map:[]};surfaces.push(s);return s;
 }
 function link(a,b,compliance){edges.push({a,b,compliance,l:0,len:0})}
 const tmp=new V();
 function cage(arm,side=0){
  const cols=arm?8:25,rows=arm?12:11,start=arm?12:0,stride=arm?6:4;
  const grid=[];
  for(let r=0;r<rows;r++){
   const row=[],w=arm?curve((r-1)/5)*curve((11-r)/3):curve((7-r)/7);
   for(let j=0;j<cols;j++){
    const m=arm?sleeves[side]:panels[+(j>12)],i=(start+r*stride)*49+(arm?j*6:Math.min(j,24-j)*4);
    row.push(vertex(m,i,w,arm));
   }
   grid.push(row);
  }
  for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){
   const a=grid[r][j],k=(j+1)%cols;
   if(arm||j+1<cols)link(a,grid[r][k],.000004);
   if(arm||j+2<cols)link(a,grid[r][(j+2)%cols],.000055);
   if(r) {
    link(a,grid[r-1][j],.000003);
    if(arm||j+1<cols){link(a,grid[r-1][k],.000033);link(grid[r][k],grid[r-1][j],.000033)}
   }
   if(r>=2)link(a,grid[r-2][j],.000047);
   // Animated inner collision envelope: opposite samples define the radial axis.
   if(arm)a.opposite=grid[r][(j+4)%cols];
   else {a.left=grid[r][5];a.right=grid[r][19]}
  }
  function map(s,i,y,x){
   const u=arm?x/6:s.m===panels[1]?24-x/4:x/4;
   const v=Math.max(0,Math.min(rows-1,(y-start)/stride)),r=Math.min(rows-2,Math.floor(v)),j=Math.floor(u)%cols,k=(j+1)%cols;
   const a=u%1,b=v-r;
   s.map.push([i*3,grid[r][j].delta,grid[r][k].delta,grid[r+1][j].delta,grid[r+1][k].delta,(1-a)*(1-b),a*(1-b),(1-a)*b,a*b]);
  }
  for(const m of arm?[sleeves[side]]:panels){
   const s=surface(m);
   for(let i=start*49;i<(start+(rows-1)*stride)*49;i++)map(s,i,Math.floor(i/49),i%49);
  }
 }
 cage(false);cage(true,0);cage(true,1);
 // Attach the facing, zipper, pocket welts and hardware to their nearest cloth samples.
 const detail=surface(trim);
 for(const [side,lo,hi] of [[0,0,468],[1,809,1277],[0,2660,3648],[1,3768,4756]]){
  const {base,map}=surfaces[side];
  for(let i=lo;i<hi;i++){
   const x=detail.base[3*i],y=detail.base[3*i+1],z=detail.base[3*i+2];if(y>1.12)continue;
   let best=Infinity,hit;
   for(let j=0;j<map.length;j++){
    const d=(x-base[3*j])**2+(y-base[3*j+1])**2+(z-base[3*j+2])**2;
    if(d<best){best=d;hit=j}
   }
   const entry=map[hit].slice();entry[0]=3*i;detail.map.push(entry);
  }
 }
 const pieces=[],bindings=ANCHOR_DATA;
 const clothSources=[surfaces[0],surfaces[2],surfaces[1],surfaces[3]];
 for(const m of meshes){
  const ids=bindings[m.material.name];
  if(!ids)continue;
  if(ids.length!==m.geometry.attributes.position.count)throw Error('Invalid jacket anchors');
  const piece=surface(m);piece.ids=ids;pieces.push(piece);
 }
 if(pieces.length!==6)throw Error('Missing hardware '+meshes.map(m=>m.material.name).join(' '));
 function attach(){
  for(const {attr,base,ids} of pieces){
   for(let i=0;i<ids.length;i++){if(base[3*i+1]>1.214&&Math.abs(base[3*i])<.146)continue;
    const code=ids[i],src=clothSources[Math.floor(code/5000)],k=3*(code%5000);
    for(let j=0;j<3;j++)attr.array[3*i+j]=base[3*i+j]+src.attr.array[k+j]-src.base[k+j];
   }
   attr.needsUpdate=true;
  }
 }

 function restore(){
  for(const s of surfaces){s.attr.array.set(s.base);s.attr.needsUpdate=true}
 }
 function deform(){
  for(const n of nodes)bindDelta(n);
  for(const {base,map,attr} of surfaces){
   const q=attr.array;
   for(const [i,a,b,c,d,w,x,y,z] of map){
    q[i]=base[i]+a.x*w+b.x*x+c.x*y+d.x*z;
    q[i+1]=base[i+1]+a.y*w+b.y*x+c.y*y+d.y*z;
    q[i+2]=base[i+2]+a.z*w+b.z*x+c.z*y+d.z*z;
   }
   attr.needsUpdate=true;
  }
 }
 function step(h,f,dt){
  const h2=h*h,drag=Math.exp(-34*h);
  for(const n of nodes){
   n.target.lerpVectors(n.prev,n.goal,f);n.old.copy(n.p);n.lambda.setScalar(0);
   if(!n.w){n.p.copy(n.target);continue}
   // Dissipate velocity relative to the moving pattern, preserving rigid translation.
   tmp.subVectors(n.goal,n.prev).multiplyScalar((1-drag)*h/dt);
   n.p.addScaledVector(n.vel,drag*h).add(tmp);n.p.y-=9.81*h2*n.w*(n.arm?.45:.23);
  }
  for(const n of nodes){
   if(n.arm)n.normal.subVectors(n.target,n.opposite.target).normalize();
   else n.normal.copy(n.target).addScaledVector(n.left.target,-.5).addScaledVector(n.right.target,-.5).normalize();
  }
  for(const e of edges){e.l=0;e.len=e.a.target.distanceTo(e.b.target)}
  for(let iter=0;iter<4;iter++){
   for(const e of edges){
    const {a,b}=e,alpha=e.compliance/h2;
    const len=tmp.subVectors(a.p,b.p).length();if(len<1e-8)continue;
    const dl=(e.len-len-alpha*e.l)/(a.w+b.w+alpha);e.l+=dl;
    a.p.addScaledVector(tmp,a.w*dl/len);b.p.addScaledVector(tmp,-b.w*dl/len);
   }
   for(const n of nodes){
    if(!n.w)continue;
    // XPBD vector attachment. Tighter at the yoke, waistband and cuffs.
    const alpha=(n.arm?.00057:.0027)*n.w*n.w*amplitude/h2;
    tmp.subVectors(n.target,n.p).addScaledVector(n.lambda,-alpha).multiplyScalar(1/(n.w+alpha));
    n.lambda.add(tmp);n.p.addScaledVector(tmp,n.w);
    const depth=tmp.subVectors(n.p,n.target).dot(n.normal);
    const clearance=n.arm?.005:.006;
    if(depth < -clearance)n.p.addScaledVector(n.normal,-clearance-depth);
    const limit=(n.arm?.010:.022)*n.w*amplitude;
    if(tmp.subVectors(n.p,n.target).lengthSq()>limit*limit)n.p.copy(n.target).add(tmp.setLength(limit));
   }
  }
  for(const n of nodes)n.vel.subVectors(n.p,n.old).multiplyScalar(1/h).clampLength(0,2.8);
 }
// One-way contact with posed triangles in avatar space. The knit drives
// the outer panels. Their corrected surfaces drive the ends of each lock.
const contact=(()=>{
 const knit=byCount(3640)[0],collar=meshes.find(o=>o.name==="Body_7"),hair=byCount(13480)[0],cap=byCount(12868)[0];
 const local=new THREE.Matrix4(),w=new V(),q=new V(),probe={p:new V(),goal:new V(),delta:new V()};
 const stats={};
 function sample(m,i,p){return m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld).applyMatrix4(local)}
 function move(m,i,x,y,z){
  probe.m=m;probe.i=i;
  probe.p.set(x,y,z).applyMatrix3(rot);
  bindDelta(probe);
  const a=m.geometry.attributes.position,b=probe.delta;
  a.setXYZ(i,a.getX(i)+b.x,a.getY(i)+b.y,a.getZ(i)+b.z);
 }
 const rot=new THREE.Matrix3();
 function triangles(m,filter){
  const idx=m.geometry.index.array,p=m.geometry.attributes.position;
  const verts=new Map(),faces=[];
  const get=i=>{if(!verts.has(i))verts.set(i,new V());return verts.get(i)};
  for(let k=0;k<idx.length;k+=3){
   const i=idx[k],j=idx[k+1],l=idx[k+2];
   if(filter(i,p)||filter(j,p)||filter(l,p))faces.push([get(i),get(j),get(l)]);
  }
  return {faces,pose(){for(const [i,v] of verts)sample(m,i,v)}};
 }
 const lining=triangles(knit,()=>true);
 const top=[...pieces.map(s=>triangles(s.m,(i,p)=>p.getY(i)>1.226&&Math.abs(p.getX(i))<.22)),triangles(knit,(i,p)=>p.getY(i)>1.214),...panels.map(m=>triangles(m,(i,p)=>p.getY(i)>1.214)),
 ...sleeves.map(m=>triangles(m,(i,p)=>Math.abs(p.getX(i))<.24)),
 triangles(collar,(i,p)=>p.getY(i)>1.29&&p.getY(i)<1.365),
 triangles(trim,(i,p)=>i<7011&&p.getY(i)>1.21)];
 const bins=Array.from({length:128*48},()=>[]);
 const bin=y=>Math.max(0,Math.min(127,Math.floor((y-.8)*200)));
 const sector=(x,z)=>Math.floor(Math.atan2(x,z)*24/Math.PI+24)%48;
 function liningContact(){
  lining.pose();for(const b of bins)b.length=0;
  for(const tri of lining.faces){
   const [a,b,c]=tri,lo=bin(Math.min(a.y,b.y,c.y)),hi=bin(Math.max(a.y,b.y,c.y));
   const u=sector(a.x,a.z+.012),v=sector(b.x,b.z+.012),w=sector(c.x,c.z+.012);
   let start=Math.min(u,v,w),end=Math.max(u,v,w);
   if(end-start>24){start=Math.min(...[u,v,w].filter(i=>i>23));end=48+Math.max(...[u,v,w].filter(i=>i<=23))}
   for(let j=lo;j<=hi;j++)for(let k=start;k<=end;k++)bins[j*48+k%48].push(tri);
  }
  stats.coat=0;stats.minGap=1;
  // Horizontal ray from inside the sweater to the posed outer vertex.
  for(const m of [...panels,...sleeves,trim]){
   const p=m.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    if(m===trim&&(i>=7011||p.getY(i)<.955||i>=1618&&i<2660||i>=4876&&i<4949))continue;
    if(p.getY(i)<.932||Math.abs(p.getX(i))>.211)continue;
    sample(m,i,w);
    const x=w.x,z=w.z+.012,y=w.y,r=Math.hypot(x,z);
    if(r<.02)continue;
    let surface=0;
    for(const [a,b,c] of bins[bin(y)*48+sector(x,z)]){
     if(y<a.y&&y<b.y&&y<c.y||y>a.y&&y>b.y&&y>c.y)continue;
     const ax=a.x*z-(a.z+.012)*x,bx=b.x*z-(b.z+.012)*x,cx=c.x*z-(c.z+.012)*x;
     if(ax<0&&bx<0&&cx<0||ax>0&&bx>0&&cx>0)continue;
     const ay=a.y-y,by=b.y-y,cy=c.y-y;
     const A=bx*cy-cx*by,B=cx*ay-ax*cy,C=ax*by-bx*ay,D=A+B+C;
     if(Math.abs(D)<1e-14||A*D<0||B*D<0||C*D<0)continue;
     surface=Math.max(surface,((A*a.x+B*b.x+C*c.x)*x+(A*(a.z+.012)+B*(b.z+.012)+C*(c.z+.012))*z)/(D*r));
    }
    if(!surface)continue;
    const need=surface+.004-r;
    stats.minGap=Math.min(stats.minGap,r-surface);
    if(need>0){move(m,i,x*need/r,0,z*need/r);stats.coat++}
   }
   p.needsUpdate=true;
  }
 }
 const cells=Array.from({length:48*48},()=>[]);
 const cell=x=>Math.min(47,Math.max(0,Math.floor(x*80)+24));
 function indexTop(){
  for(const b of cells)b.length=0;
  for(const t of top){
   t.pose();
   for(const face of t.faces){
    const [a,b,c]=face;
    if(Math.max(a.y,b.y,c.y)<1.19)continue;
    const x0=cell(Math.min(a.x,b.x,c.x)),x1=cell(Math.max(a.x,b.x,c.x)),z0=cell(Math.min(a.z,b.z,c.z)),z1=cell(Math.max(a.z,b.z,c.z));
    for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)cells[48*i+j].push(face);
   }
  }
 }
 function lift(p){
  let dy=0;
  for(const [a,b,c] of cells[cell(p.x)*48+cell(p.z)]){
   const x=b.x-a.x,z=b.z-a.z,u=c.x-a.x,v=c.z-a.z,d=x*v-z*u;
   if(Math.abs(d)<1e-12)continue;
   const X=p.x-a.x,Z=p.z-a.z,s=(X*v-Z*u)/d,t=(x*Z-z*X)/d;
   if(s>=0&&t>=0&&s+t<=1)dy=Math.max(dy,a.y+s*(b.y-a.y)+t*(c.y-a.y)+.0035-p.y);
  }
  return dy;
 }
 const locks=[],saved=[hair,cap].map(m=>[m,m.geometry.attributes.position.array.slice()]);
 for(let j=0;j<32;j++){
  const width=j<20?16:10,start=j<20?j*512:10240+(j-20)*270,rows=j<20?32:27;
  locks.push({width,start,rows,shift:new Float32Array(rows)});
 }
 const capIds=Array.from({length:cap.geometry.attributes.position.count},(_,i)=>i).filter(i=>cap.geometry.attributes.position.getY(i)<1.445);
 function reset(){for(const [m,base] of saved){const p=m.geometry.attributes.position;p.array.set(base);p.needsUpdate=true}}
 function solve(dt){
  reset();local.copy(vrm.scene.matrixWorld).invert();rot.setFromMatrix4(vrm.scene.matrixWorld);
  liningContact();attach();indexTop();
  stats.hair=0;stats.lift=0;
  for(const {width,start,rows,shift} of locks){
   // Smooth along the lock while preserving the cross-section and minimum clearance.
   for(let r=rows-1;r>=rows-15;r--){
    let h=0;
    for(let i=start+r*width;i<start+(r+1)*width;i++){
     sample(hair,i,q);if(q.y<1.405)h=Math.max(h,lift(q));
    }
    if(h>0)stats.hair++;
    shift[r]=Math.max(h,shift[r]*Math.exp(-15*dt),r===rows-1?0:shift[r+1]*.80);
   }
   for(let r=rows-15;r<rows;r++){
    shift[r]=Math.max(shift[r],shift[r-1]*.91);
    if(shift[r]<.00002)continue;
    stats.lift=Math.max(stats.lift,shift[r]);
    for(let i=start+r*width;i<start+(r+1)*width;i++)move(hair,i,0,shift[r],0);
   }
  }
  for(const i of capIds){
   sample(cap,i,q);const h=lift(q);if(h>0)move(cap,i,0,h,0);
  }
 }
 return {solve,stats,reset,lift,locks,sample,hair};
})();

 function update(dt){

  restore();
  for(const [b,q] of springs)b.quaternion.copy(q);
  vrm.scene.updateMatrixWorld(true);
  let jump=0;
  for(const n of nodes){
   n.prev.copy(n.goal);n.m.localToWorld(n.m.getVertexPosition(n.i,n.goal));
   jump=Math.max(jump,n.prev.distanceToSquared(n.goal));
  }
  if(initial||jump>.14**2){
   for(const n of nodes){n.prev.copy(n.goal);n.p.copy(n.goal);n.vel.setScalar(0)}
   initial=false;
  }
  dt=Math.max(.001,Math.min(dt,.05));
  const count=Math.ceil(dt*100);
  for(let s=1;s<=count;s++)step(dt/count,s/count,dt);
  deform();contact.solve(dt);
 }
 return {update};
})();
return jacket;
};

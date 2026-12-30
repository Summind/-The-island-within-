"use strict";

function buildBeachTide(scene,shoreline,height){
  const T=THREE;
  function nearest(x,z){
    let at=0;
    shoreline.forEach((p,i)=>{if(p.distanceToSquared({x,y:z})<shoreline[at].distanceToSquared({x,y:z}))at=i;});
    return at;
  }
  const points=shoreline.slice(nearest(6.92,4.54),nearest(2.13,4.65)+1);
  const curve=new T.SplineCurve(points),samples=64;
  const coast=Array.from({length:samples+1},(_,i)=>{
    const p=curve.getPoint(i/samples),t=curve.getTangent(i/samples);
    const nx=-t.y,nz=t.x;
    const slope=Math.max(.12,height(p.x+nx*.40,p.y+nz*.40)/.40);
    return {x:p.x,z:p.y,nx,nz,slope};
  });
  function strip(color,opacity){
    const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((samples+1)*6),3);
    pos.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',pos);
    const idx=[];for(let i=0;i<samples;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    geo.setIndex(idx);
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide}));
    m.frustumCulled=false;scene.add(m);return pos;
  }
  const sheet=strip('#b9e3db',.42),foam=strip('#f6f2dd',.85);
  return function tide(time){
    coast.forEach(({x,z,nx,nz,slope},i)=>{
      const phase=time*.53+.38*Math.sin(i*.09),reach=.06+.27*Math.sin(phase)+.035*Math.cos(i*.66+time*.40);
      function vertex(buffer,index,d,lift){buffer.setXYZ(i*2+index,x+nx*d,Math.max(.013,slope*d+.016)+lift,z+nz*d);}
      vertex(sheet,0,reach-.55,0);vertex(sheet,1,reach,0);
      vertex(foam,0,reach-.035-.025*Math.cos(i*.6),.005);vertex(foam,1,reach+.018,.005);
    });
    sheet.needsUpdate=foam.needsUpdate=true;
  };
}

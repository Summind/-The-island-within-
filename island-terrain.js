"use strict";

function createIslandTerrain(scene) {
  const T=THREE, clamp=T.MathUtils.clamp, smooth=T.MathUtils.smoothstep;
  const shoreline=new T.SplineCurve([
    [-7.4,.8],[-6.8,-.5],[-7.4,-2.3],[-5.6,-3.1],[-5.1,-4.7],[-3.6,-5.4],
    [-1.7,-4.4],[.2,-5.1],[2.4,-5.9],[4.4,-5.3],[5.7,-4.2],[5.4,-3.05],
    [6.3,-2.1],[7.1,-1.7],[6.7,-.4],[7.6,.7],[7.25,2.1],[7.45,3.8],
    [6.72,4.65],[5.89,4.05],[5.05,3.35],[4.04,3.15],[3.0,3.65],[2.13,4.65],
    [1.67,5.21],[.54,4.61],[-.42,5.01],[-1.49,5.23],[-2.35,4.28],
    [-3.55,3.92],[-4.9,3.85],[-5.9,4.27],[-6.55,3.83],[-6.39,2.45],[-7.4,.8]
  ].map(([x,z])=>new T.Vector2(x,z))).getPoints(150);
  function shoreDistance(x,z){
    let squared=Infinity, inside=false;
    for(let i=1;i<shoreline.length;i++){
      const a=shoreline[i-1],b=shoreline[i],dx=b.x-a.x,dz=b.y-a.y;
      const t=clamp(((x-a.x)*dx+(z-a.y)*dz)/(dx*dx+dz*dz||1),0,1);
      squared=Math.min(squared,(x-a.x-t*dx)**2+(z-a.y-t*dz)**2);
      if((a.y>z)!==(b.y>z)&&x<a.x+dx*(z-a.y)/dz)inside=!inside;
    }
    return Math.sqrt(squared)*(inside?1:-1);
  }
  const streamX=z=>-.2+.64*Math.sin(z*.92)+.31*Math.cos(z*1.46);
  const bank=z=>.30+1.08*Math.exp(-((z-.4)**2)/1.8)+.34*smooth(z,2.4,4.6);
  const end=3.65;
  const streamY=z=>.83+.13*(end-z);
  function beach(x,z){return smooth(x,1.4,2.6)*smooth(z,1.65,2.65);}
  function height(x,z,d=shoreDistance(x,z)){
    const hill=3.7*Math.exp(-((x-3.44)**2/5.0+(z+3.23)**2/3.9));
    const woods=1.12*Math.exp(-((x+4.4)**2/7+(z+.94)**2/6));
    const port=Math.exp(-((x+3.4)**2/5+(z-3.25)**2/2.7));
    const ground=1.35+hill+woods+.15*Math.sin(x+.55*z)-1.10*port;
    const sand=beach(x,z);
    const y=d<0?Math.max(-1.8,d*.47):T.MathUtils.lerp(ground*smooth(d,-.12,.39),Math.min(ground,d*.36+.015),sand);
    if(z>end){
      const channel=1-smooth(Math.abs(x-streamX(end)),bank(end)*.89,bank(end)+.45);
      const bed=T.MathUtils.lerp(streamY(end)-.27,-.34,smooth(z,end,end+.12));
      return Math.min(y,T.MathUtils.lerp(y,bed,channel));
    }
    if(z< -4.38)return y;
    const edge=Math.abs(x-streamX(z))-bank(z);
    const blend=(1-smooth(edge,-.08,.48))*smooth(z,-4.38,-3.5);
    return T.MathUtils.lerp(y,streamY(z)-.20+.32*smooth(edge,-.09,.38),blend);
  }
  const colors=[],ground=new T.PlaneGeometry(20,16,184,148);
  ground.rotateX(-Math.PI/2);
  const pos=ground.attributes.position;
  const meadow=new T.Color('#a3b96b'), sand=new T.Color('#e9cf9c'), cliff=new T.Color('#8195a5');
  const c=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=shoreDistance(x,z),y=height(x,z,d);
    pos.setY(i,y);
    c.copy(meadow).lerp(cliff,(1-smooth(d,.14,.68))*(1-beach(x,z)));
    c.lerp(sand,beach(x,z)*(1-smooth(d,1.15,2.45)));
    c.lerp(cliff,.47*smooth(y,2.45,4.5)*(1-smooth(d,1.0,2.35)));
    if(d<0)c.copy(cliff).lerp(sand,beach(x,z));
    c.multiplyScalar(.98+.044*Math.sin(x*3.5+z*1.3)+.022*Math.cos(z*6-x));
    colors.push(c.r,c.g,c.b);
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
  const land=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  land.receiveShadow=true;land.castShadow=true;scene.add(land);
  const vertices=[], waterColors=[];
  function ribbon(a,b,c,d,tint){
    for(const p of [a,b,c,a,c,d]){vertices.push(...p);waterColors.push(tint.r,tint.g,tint.b);}
  }
  const start=-4.15;
  for(let i=0;i<72;i++){
    const z=start+(end-start)*i/72,next=start+(end-start)*(i+1)/72;
    const edge=(v,k)=>[streamX(v)+bank(v)*k,streamY(v),v];
    for(const [l,r,col] of [[-1,-.72,'#9cd6c8'],[-.72,.72,'#62babc'],[.72,1,'#96d1c2']])
      ribbon(edge(z,l),edge(next,l),edge(next,r),edge(z,r),new T.Color(col));
  }
  const fallsX=streamX(end),lip=streamY(end),span=bank(end);
  ribbon([fallsX-span,lip,end],[fallsX+span,lip,end],[fallsX+span,.01,end+.36],[fallsX-span,.01,end+.36],new T.Color('#b7e6de'));
  const water=new T.BufferGeometry();water.setAttribute('position',new T.Float32BufferAttribute(vertices,3));water.setAttribute('color',new T.Float32BufferAttribute(waterColors,3));water.computeVertexNormals();
  const riverMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.85});
  riverMaterial.userData.river=true;
  scene.add(new T.Mesh(water,riverMaterial));
  return {height,streamX,streamY,bank,end,fallsX,lip,span,shoreDistance,shoreline,beach};
}

"use strict";

// All positions are in island space. The terrain, moving parts and signs share this coordinate system.
function buildIsland(scene) {
  const T = THREE;
  const tau = Math.PI * 2;
  let seed = 7163;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const geo = {
    box: new T.BoxGeometry(1,1,1),
    stone: new T.IcosahedronGeometry(1,0),
    crown: new T.IcosahedronGeometry(1,1),
    tube: new T.CylinderGeometry(1,1,1,12),
    taper: new T.CylinderGeometry(.73,1,1,12),
    cone: new T.ConeGeometry(1,1,10),
    ...forestGeometries(),
  };
  const matte = islandSurface('#ffffff');
  const batches = new Map();
  const pose = new T.Object3D();
  function piece(shape,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    pose.position.set(x,y,z);
    pose.scale.set(sx,sy,sz);
    pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([pose.matrix.clone(),new T.Color(color)]);
  }
  const box = (...args) => piece('box',...args);
  const stone = (...args) => piece('stone',...args);
  const tube = (...args) => piece('tube',...args);
  function mesh(geometry,color,parent=scene) {
    const obj = new T.Mesh(geometry,islandSurface(color,['#d97850','#c46548','#c87758','#526d61'].includes(color)?'tile':'paper'));
    parent.add(obj);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  const {height,streamX,streamY,bank,end,fallsX,lip,span,shoreDistance,shoreline}=createIslandTerrain(scene);
  const pick=list=>list[Math.floor(random()*list.length)];
  function tree(x,z,size,pine=false,blossom=false) {
    // Transplant only the tree that used to stand against the new shop entrance.
    if(x>-5.1 && x< -4.65 && z>2.85 && z<3.25){x-=.75;z-=.50;}
    const y=height(x,z);
    tube('#806849',x,y+.45*size,z,.077*size,.94*size,.077*size);
    if(pine){
      for(let k=0;k<3;k++) piece('pine',['#397f68','#4b9472','#62a17b'][k],x,y+(.67+k*.35)*size,z,(.52-.1*k)*size,.96*size,(.52-.1*k)*size);
    }else{
      const leaves=blossom?['#e5959c','#f2a9af','#f6bdb8']:['#79a25c','#94ba66','#aec76f'];
      for(let k=0;k<4;k++){
        const a=k*tau/3+.27*Math.sin(x+z), radius=k===3?0:.30;
        piece('crown',leaves[k%3],x+Math.cos(a)*radius*size,y+(k===3?1.51:1.16)*size,z+Math.sin(a)*radius*size,.55*size,(.44+.10*Math.sin(x))*size,.49*size,.12,a);
      }
    }
  }
  function cottage(x,z,s,roof,wall='#fbebc9'){
    const y=height(x,z);
    box(wall,x,y+.47*s,z,1.48*s,.98*s,1.02*s);
    const ends=[-.62,.62].map(d=>[[x-.87*s,y+.92*s,z+d*s],[x+.87*s,y+.92*s,z+d*s],[x,y+1.59*s,z+d*s]]);
    const roofGeo=new T.BufferGeometry(), [a,b]=ends;
    roofGeo.setAttribute('position',new T.Float32BufferAttribute([a[0],a[1],a[2],b[0],b[2],b[1],a[0],a[2],b[2],a[0],b[2],b[0],a[2],a[1],b[1],a[2],b[1],b[2]].flat(),3));
    roofGeo.computeVertexNormals();mesh(roofGeo,roof);
    box('#825c45',x-.23*s,y+.34*s,z+.52*s,.29*s,.7*s,.05*s);
    for(const offset of [.27,.51]) box('#ffd995',x+offset*s,y+.61*s,z+.522*s,.18*s,.26*s,.045*s);
    box('#f1d9b7',x-.48*s,y+1.39*s,z-.23*s,.2*s,.52*s,.21*s);
    box('#8e6654',x-.48*s,y+1.66*s,z-.23*s,.26*s,.08*s,.26*s);
  }
  const lx=3.35,lz=-2.9,ly=height(lx,lz);
  const towerRadius=h=>.52-.061*h+.055*Math.exp(-h*4);
  for(let i=0;i<5;i++){
    const bottom=i*.56,top=bottom+.56;
    const band=mesh(new T.CylinderGeometry(towerRadius(top),towerRadius(bottom),.56,28),i%2?'#ca684e':'#f2eada');
    band.position.set(lx,ly+bottom+.28,lz);
  }
  tube('#3b686c',lx,ly+2.87,lz,.50,.12,.50);
  
  for(let k=0;k<6;k++) tube('#526765',lx+.30*Math.cos(k*tau/6),ly+3.14,lz+.30*Math.sin(k*tau/6),.028,.55,.028);
  piece('cone','#ce6955',lx,ly+3.57,lz,.48,.40,.48);
  tube('#805c43',lx,ly+3.80,lz,.035,.20,.035);
  cottage(lx+1.14,lz+.56,.60,'#c87758');

  const mx=-2.6,mz=-2.45,my=height(mx,mz);
  piece('taper','#f5dfac',mx,my+.94,mz,.65,1.9,.65);
  piece('cone','#b96949',mx,my+2.10,mz,.72,.62,.72);
  const blades=new T.Group(); blades.position.set(mx,my+1.63,mz+.6);scene.add(blades);
  for(let k=0;k<4;k++){
    const arm=new T.Group();arm.rotation.z=k*Math.PI/2+.23;blades.add(arm);
    const beam=mesh(new T.BoxGeometry(.07,1.38,.065),'#7e614c',arm);beam.position.y=.66;
    const sail=mesh(new T.BoxGeometry(.25,.86,.045),'#f7e4a9',arm);sail.position.set(.13,.91,.035);
    for(let j=0;j<4;j++){
      const rib=mesh(new T.BoxGeometry(.26,.032,.03),'#ac8960',arm);rib.position.set(.13,.54+j*.22,.077);
    }
  }

  const bz=.57,bx=streamX(bz);
  const postY=height(3.72,.03);
  const landmarks=placeLandmarks({scene,height,streamX,streamY,bank,box,tube,stone,piece,mesh});
  // Footpaths follow the hillside. Low stepping stones remain visible from either side.
  const trails=[[[ -3.68,3.70],[-2.26,2.06],[-1.28,.86],[bx-bank(bz)-.18,bz]],
    [[bx+bank(bz)+.18,bz],[2.95,1.34],[4.62,1.45],[4.65,.30]],
    [[2.9,1.23],[2.30,-.85],[2.70,-1.63],[3.76,-1.94],[3.8,-2.65],[3.38,-2.85]],
    [[4.62,1.45],[4.95,1.9],[4.72,2.36],[4.10,2.86]],
    [[-2.26,2.06],[-3.3,1.05],[-4.65,.13]],
    [[-3.38,.93],[-3.72,-1.13],[-2.65,-1.84]]];
  const trailPoints=[];
  for(const path of trails)for(let j=1;j<path.length;j++){
    const [ax,az]=path[j-1],[ex,ez]=path[j];
    const count=Math.ceil(Math.hypot(ex-ax,ez-az)/.24);
    for(let k=0;k<count;k++){
      const u=k/count,x=ax+(ex-ax)*u,z=az+(ez-az)*u;
      trailPoints.push([x,z]);
      stone(pick(['#d3c2a1','#dacaa9','#c7b899']),x,height(x,z)+.032,z,.21,.04,.16,0,Math.atan2(ex-ax,ez-az));
    }
  }
  // Lanterns and warm windows keep the landmarks legible after sunset.
  const lit=new T.MeshBasicMaterial({color:0xffdf93});
  function lantern(x,y,z){
    tube('#536965',x,y+.39,z,.037,.82,.037);
    const bulb=new T.Mesh(geo.tube,lit);bulb.position.set(x,y+.86,z);bulb.scale.set(.095,.16,.095);scene.add(bulb);
    piece('cone','#466662',x,y+.99,z,.15,.12,.15);
  }
  for(const [x,z] of [[3,1.48],[3.65,-2.02],[-4.4,.16],[bx+1.39,.2]])lantern(x,height(x,z),z);
  // A low mooring light leaves the arrival sightline open to the hanging sign.
  tube('#716b55',-4.20,.72,4.38,.045,.43,.045);
  const pierLight=new T.Mesh(geo.tube,lit);
  pierLight.position.set(-4.20,.96,4.38);pierLight.scale.set(.052,.072,.052);scene.add(pierLight);
  piece('cone','#4f706a',-4.20,1.028,4.38,.08,.067,.08);
  const lens=new T.Mesh(geo.tube,lit);lens.position.set(lx,ly+3.13,lz);lens.scale.set(.13,.31,.13);scene.add(lens);
  for(let i=0;i<8;i++){
    const a=i*tau/8; tube('#516763',lx+.45*Math.cos(a),ly+3.035,lz+.45*Math.sin(a),.018,.27,.018);
  }
  const rail=mesh(new T.TorusGeometry(.45,.023,5,24),'#516763');
  rail.position.set(lx,ly+3.17,lz);rail.rotation.x=Math.PI/2;
  for(let i=0;i<3;i++)box('#4a6971',lx,ly+.60+i*.8,lz+.47-i*.056,.108,.165,.04);
  // A recessed spring, with slaty outcrops continuing into the lighthouse headland.
  for(let j=0;j<12;j++){
    const a=j*Math.PI/11, z=-4.11-.35*Math.sin(a), x=streamX(-4.1)+.44*Math.cos(a);
    stone('#899b93',x,streamY(-4.1)-.04,z,.20,.12+.09*Math.sin(a),.17,0,a);
  }
  for(let j=0;j<19;j++){
    const z=-4.68+.16*j,x=4.46+.56*Math.sin(j*.20),y=height(x,z);
    if(y<.3)continue;
    stone(j%3===0?'#9ba8a4':'#88999b',x,y-.14,z,.37+.11*Math.sin(j),.22,.31,.14,j*.41);
  }
  const fixed=[[lx,lz,1.38],[mx,mz,1.6],[-3.35,2.75,1.27],[3.7,.26,1.52],[-4.79,-.70,1.7],[-6.09,-1.61,.86],[bx,bz,1.62]];
  for(let i=0;i<106;i++){
    const z=random()*9.8-5, x=(random()*2-1)*7.4;
    if(shoreDistance(x,z)<.50 || Math.abs(x-streamX(z))<bank(z)+.44 || fixed.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))continue;
    if(z>2.1 && x>2.4 || trailPoints.some(([a,b])=>Math.hypot(x-a,z-b)<.40))continue;
    const forest=x<-2 && z<.75;
    if(x>2.8 && z<-.8 && random()<.7)continue;
    tree(x,z,(forest?.68:.44)+random()*.65,forest?random()<.72:random()<.21,!forest && random()<.23);
  }
  // Sand, beach glass, stone paths and little clumps of meadow flowers.
  for(let i=0;i<34;i++){
    const z=2.42+random()*1.08,x=2.75+random()*3.65;
    if(shoreDistance(x,z)<.14)continue;
    stone(pick(['#8fc8bb','#78b5cd','#dab87e','#bcacc7','#e8d8c3']),x,height(x,z)+.07,z,.052+random()*.07,.045,.085,0,random()*6);
  }
  for(let i=0;i<100;i++){
    const z=random()*9.7-4.9,x=(random()*2-1)*7.4;
    if(shoreDistance(x,z)<.50 || Math.abs(x-streamX(z))<bank(z)+.3 || x>2.6 && z>2.1) continue;
    for(let k=0;k<3;k++)stone(pick(['#fff0b6','#faf3d3','#e5b079']),x+k*.09,height(x,z)+.065,z+.08*Math.sin(k),.055,.055,.052);
  }
  for(let i=0;i<240;i++){
    const x=random()*15-7.5,z=random()*10-5,d=shoreDistance(x,z);
    if(d<.45 || Math.abs(x-streamX(z))<bank(z)+.15 || fixed.some(([a,b,r])=>Math.hypot(x-a,z-b)<r*.8) || (x>2.5&&z>2.1))continue;
    const y=height(x,z),s=.14+random()*.18;
    if(i%4===0)piece('crown',pick(['#829d6a','#97b474']),x,y+.09,z,s,.18,s*.85,0,i);
    else piece('fern',pick(['#648b68','#89ab70','#9db477']),x,y+.015,z,s,s*.8,s,0,i);
  }
  // Loose clusters follow the rocky points and leave the open sand and harbour mouth clear.
  for(const [x,z] of [[-6.8,2.7],[-7.4,-1.8],[4.9,-4.8],[6.94,4.47],[2.05,4.85],[-1.32,5.12]]){
    for(let j=0;j<9;j++){
      const px=x+.86*(random()-.5),pz=z+.87*(random()-.5),s=.11+random()*.27;
      stone(pick(['#80949e','#9ba6a0','#aab0a5']),px,Math.max(.015,height(px,pz)),pz,s*1.4,s*.72,s,0,random()*tau);
    }
  }
  for(let j=0;j<6;j++){
    const x=-5.3+j*.22,z=1.15+.12*Math.sin(j*.5),y=height(x,z);
    box('#927b60',x,y+.18,z,.047,.39,.047);
    if(j<5)box('#b19877',x+.11,y+.26,z,.25,.051,.035);
  }
  const wind={value:0};
  const foliage=islandSurface('#ffffff');
  const addGrain=foliage.onBeforeCompile;
  foliage.onBeforeCompile=shader=>{
    addGrain(shader);
    shader.uniforms.breeze=wind;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      transformed.x+=.026*(.7+.3*position.y)*sin(breeze*.71+instanceMatrix[3].x*.6+instanceMatrix[3].z*.35);
      #include <project_vertex>`);
  };
  foliage.customProgramCacheKey=()=>'wind-grain';
  const tide=buildBeachTide(scene,shoreline,height);
  const leafy=foliage.clone();leafy.vertexColors=true;
  leafy.onBeforeCompile=foliage.onBeforeCompile;leafy.customProgramCacheKey=foliage.customProgramCacheKey;
  for(const [shape,items] of batches){
    const instance=new T.InstancedMesh(geo[shape],shape==='crown'?leafy:['pine','fern'].includes(shape)?foliage:matte,items.length);
    items.forEach(([matrix,color],i)=>{instance.setMatrixAt(i,matrix);instance.setColorAt(i,color);});
    instance.castShadow=instance.receiveShadow=true;scene.add(instance);
  }
  const glow=new T.Group();glow.position.set(lx,ly+3.15,lz);scene.add(glow);
  const ray=new T.Mesh(new T.ConeGeometry(.65,3.7,20,1,true),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying float along; void main(){along=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying float along; void main(){gl_FragColor=vec4(1.0,0.88,0.57,0.32*pow(along,0.65));}',
  }));
  ray.rotation.z=Math.PI/2;ray.position.x=1.88;glow.add(ray);
  const waterMaterial=new T.MeshBasicMaterial({color:0xcaf5ea});
  const rippleGeo=new T.SphereGeometry(1,6,4);
  const currents=new T.InstancedMesh(rippleGeo,waterMaterial,68);
  currents.frustumCulled=false;scene.add(currents);
  const seaMarks=new T.InstancedMesh(rippleGeo,new T.MeshBasicMaterial({color:0xb5dee0,transparent:true,opacity:.56}),160);
  seaMarks.frustumCulled=false;scene.add(seaMarks);
  const marks=Array.from({length:160},()=>[random()*41-20.5,random()*36-18,random()*.5+.13]);
  const bubbles=new T.InstancedMesh(rippleGeo,waterMaterial,23);
  bubbles.frustumCulled=false;scene.add(bubbles);
  const anchors={
    harbor:[-3.7,height(-3.35,2.75)+1.65,3.2], forest:[-4.85,height(-4.79,-.70)+3.10,-.45],
    bridge:[bx,streamY(bz)+1.22,bz], shore:[3.9,height(3.9,3.2)+.63,3.2],
    lighthouse:[lx,ly+3.96,lz], post:[3.7,postY+1.73,.26],
  };
  return {anchors, shoreDistance, setWindowLight:landmarks.setWindowLight, animate(time){
    wind.value=time;tide(time);
    landmarks.boats.forEach(({group,y,angle},i)=>{
      const phase=time*.83+i;
      group.position.y=y+.023*Math.sin(phase);group.rotation.set(.024*Math.cos(phase),angle,.035*Math.sin(phase*.83));
    });
    landmarks.harbor.animate(time);
    landmarks.cards.forEach((card,i)=>{card.rotation.z=.028*Math.sin(time*.64+i);});
    for(let i=0;i<23;i++){
      const u=(i*.219+time*.42)%1;
      pose.position.set(fallsX+Math.sin(i*2.39)*span*(.75+.3*u),.03+.10*Math.sin(u*Math.PI),end+.33+.39*u);
      pose.rotation.set(0,0,0);pose.scale.set(.028+.05*Math.sin(u*Math.PI),.026,.05);pose.updateMatrix();bubbles.setMatrixAt(i,pose.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
    blades.rotation.z=time*.38;glow.rotation.y=time*.46;
    for(let i=0;i<68;i++){
      if(i<45){
        const z=((i*.837+time*.62)%(end+4.05))-4.05;
        pose.position.set(streamX(z)+Math.sin(i*45)*bank(z)*.8,streamY(z)+.023,z);
        pose.scale.set(.019,.012,.08+(i%4)*.025);
      }else{
        const u=(i*.311+time*1.26)%1;
        pose.position.set(fallsX+Math.sin(i*2.1)*span*.93,lip*(1-u)+.022,end+.36*u+.02);
        pose.scale.set(.024,.086,.027);
      }
      pose.rotation.set(0,0,0);pose.updateMatrix();currents.setMatrixAt(i,pose.matrix);
    }
    currents.instanceMatrix.needsUpdate=true;
    marks.forEach(([x,z,s],i)=>{
      pose.position.set(x+.16*Math.sin(time*.48+i),.014,z);
      pose.scale.set(s*(.8+.19*Math.sin(time*.7+i)),.009,.028);pose.updateMatrix();seaMarks.setMatrixAt(i,pose.matrix);
    });
    seaMarks.instanceMatrix.needsUpdate=true;
  }};
}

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
    pine: new T.ConeGeometry(1,1,7),
  };
  const matte = new T.MeshStandardMaterial({flatShading:true, roughness:.94});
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
    const obj = new T.Mesh(geometry,new T.MeshStandardMaterial({color,flatShading:true,side:T.DoubleSide}));
    parent.add(obj);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  const streamX = z => .36 + .68*Math.sin(z*.63);
  const streamY = z => 1.34-.065*z;
  const bank = z => .53+.10*Math.cos(z*1.24);
  const extent = z => (7.15+.35*Math.sin(z*1.2))*Math.sqrt(Math.max(.075,1-(z/5.68)**2));
  function height(x,z) {
    const distance=Math.min(1,Math.max(0,(Math.abs(x-streamX(z))-bank(z))/1.25));
    const hill=1.67*Math.exp(-((x-3.4)**2+(z+3.0)**2)/4.6);
    const forest=.7*Math.exp(-((x+3.8)**2+(z+1.3)**2)/7);
    return streamY(z)+.07+distance*(.24+hill+forest+.11*Math.sin(x*1.2+z*.48));
  }
  const vertices=[], colors=[];
  function triangle(a,b,c,color) {
    const tint=new T.Color(color);
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(tint.r,tint.g,tint.b);
  }
  function quad(a,b,c,d,color) {triangle(a,b,c,color);triangle(a,c,d,color);}
  const grass=['#adc873','#acc975','#b5ce7c','#b2cc79'];
  const coast=['#f1db9e','#f3dfab','#e8d39b'];
  const rock=['#9e997d','#b4a78a','#b7ae95','#9aa18c'];
  const pick = list => list[Math.floor(random()*list.length)];
  const end=5.36, rows=32, cols=10;
  for (const side of [-1,1]) {
    function point(i,j) {
      const z=-end+2*end*i/rows;
      const u=j/cols;
      const x=(streamX(z)+side*bank(z))*(1-u)+side*extent(z)*u;
      return [x,height(x,z),z];
    }
    function cliff(a,b) {
      const foot=p=>[p[0]*1.055,-.24,p[2]*1.055];
      const mid=p=>[p[0]*1.033,p[1]*.58,p[2]*1.033];
      quad(a,b,mid(b),mid(a),'#c4ae85');
      quad(mid(a),mid(b),foot(b),foot(a),pick(rock));
    }
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){
      const a=point(i,j), b=point(i+1,j), c=point(i+1,j+1), d=point(i,j+1);
      quad(a,b,c,d,pick(a[0]>2.5 && a[2]>2.1 ? coast : grass));
      if(j===cols-1) cliff(c,d);
      if(i===0) cliff(d,a);
      if(i===rows-1) cliff(b,c);
      if(j===0) quad(a,b,[b[0],streamY(b[2])-.08,b[2]],[a[0],streamY(a[2])-.08,a[2]],'#b6bd89');
    }
  }
  for(let i=0;i<rows;i++){
    const z=-end+i*2*end/rows, next=z+2*end/rows;
    const edge=(v,dir)=>[streamX(v)+dir*(bank(v)+.02),streamY(v),v];
    quad(edge(z,-1),edge(next,-1),edge(next,1),edge(z,1),'#62c7c8');
  }
  const fallsX=streamX(end), lip=streamY(end), span=bank(end);
  quad([fallsX-span,lip,end],[fallsX+span,lip,end],[fallsX+span,.01,end+.36],[fallsX-span,.01,end+.36],'#94dfdf');
  for(let i=0;i<19;i++){
    stone('#d6f3e8',fallsX+(random()*2-1)*span,.04+random()*.04,end+.38+random()*.30,.11,.057,.11);
  }
  const terrain=new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  terrain.computeVertexNormals();
  const land=new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));
  land.receiveShadow=true; scene.add(land);

  function tree(x,z,size,pine=false,blossom=false) {
    const y=height(x,z);
    tube('#806849',x,y+.45*size,z,.077*size,.94*size,.077*size);
    if(pine){
      for(let k=0;k<3;k++) piece('pine',['#397f68','#4b9472','#62a17b'][k],x,y+(.67+k*.35)*size,z,(.52-.1*k)*size,.96*size,(.52-.1*k)*size);
    }else{
      const leaves=blossom?['#e5959c','#f2a9af','#f6bdb8']:['#79a25c','#94ba66','#aec76f'];
      for(let k=0;k<4;k++){
        const a=k*tau/3, radius=k===3?0:.25;
        piece('crown',leaves[k%3],x+Math.cos(a)*radius*size,y+(k===3?1.44:1.13)*size,z+Math.sin(a)*radius*size,.49*size,.49*size,.48*size,0,a);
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
  for(let i=0;i<5;i++) piece('taper',i%2?'#cf6855':'#fae9c4',lx,ly+.32+i*.55,lz,.49-i*.038,.59,.49-i*.038);
  tube('#3b686c',lx,ly+2.87,lz,.50,.12,.50);
  tube('#ffe391',lx,ly+3.13,lz,.29,.46,.29);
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
  for(let i=-8;i<=8;i++){
    const x=bx+i*.145, y=streamY(bz)+.19+.46*(1-(i/8)**2);
    box('#c59765',x,y,bz,.155,.14,.91);
    for(const side of [-1,1]){
      box('#ae8056',x,y+.46,bz+side*.43,.17,.075,.07,0,0,-i*.024);
      if(i%4===0) box('#886c50',x,y+.23,bz+side*.43,.07,.48,.07);
    }
  }
  cottage(-3.35,2.75,.88,'#cd8060');
  cottage(3.7,.26,.99,'#b55d4e');
  const postY=height(3.7,.26);
  box('#ae473c',4.61,postY+.39,1.01,.28,.63,.26);
  box('#eedab1',4.61,postY+.54,1.15,.17,.07,.025);
  cottage(-4.7,-.63,.68,'#707e58');
  for(let i=0;i<12;i++){
    const z=3.55+i*.21;
    box('#ba8b5f',-3.7,.58,z,1,.13,.20);
    if(i%3===0)for(const d of [-.47,.47]) tube('#785d49',-3.7+d,.31,z,.073,.94,.073);
  }
  // A little moored sailboat beside the landing.
  stone('#985f47',-4.77,.19,5.05,.36,.22,.85);
  tube('#8e6d4b',-4.77,.85,5.05,.034,1.30,.034);
  const sailGeo=new T.BufferGeometry();
  sailGeo.setAttribute('position',new T.Float32BufferAttribute([-4.74,1.46,5.05,-4.74,.47,5.05,-4.13,.49,5.14],3));
  sailGeo.computeVertexNormals();mesh(sailGeo,'#fff0cf');

  // Footpaths follow the hillside. Low stepping stones remain visible from either side.
  const trails=[[[ -3.68,3.70],[-2.26,2.06],[-1.28,.86],[bx-1.12,bz]],
    [[bx+1.14,bz],[2.95,1.34],[4.62,1.45],[4.65,.30]],
    [[2.9,1.23],[2.1,-.74],[2.32,-2.37],[3.1,-2.45]],
    [[-2.26,2.06],[-3.3,1.05],[-4.65,.13]],
    [[-3.38,.93],[-3.72,-1.13],[-2.65,-1.84]]];
  const trailPoints=[];
  for(const path of trails)for(let j=1;j<path.length;j++){
    const [ax,az]=path[j-1],[ex,ez]=path[j];
    const count=Math.ceil(Math.hypot(ex-ax,ez-az)/.24);
    for(let k=0;k<count;k++){
      const u=k/count,x=ax+(ex-ax)*u,z=az+(ez-az)*u;
      trailPoints.push([x,z]);
      stone(pick(['#e4cb9b','#e9d5a6','#dcc49a']),x,height(x,z)+.045,z,.22,.048,.14,0,Math.atan2(ex-ax,ez-az));
    }
  }
  // Lanterns and warm windows keep the landmarks legible after sunset.
  const lit=new T.MeshBasicMaterial({color:0xffdf93});
  function lantern(x,y,z){
    tube('#536965',x,y+.39,z,.037,.82,.037);
    const bulb=new T.Mesh(geo.tube,lit);bulb.position.set(x,y+.86,z);bulb.scale.set(.095,.16,.095);scene.add(bulb);
    piece('cone','#466662',x,y+.99,z,.15,.12,.15);
  }
  for(const [x,z] of [[-3,3.4],[-2.6,1.9],[3,1.48],[3.65,-2.02],[-4.4,.16],[bx+1.39,.2]])lantern(x,height(x,z),z);
  lantern(-3.3,.63,5.7);
  for(const [x,z,s] of [[-3.35,2.75,.88],[3.7,.26,.99],[-4.7,-.63,.68]]){
    for(const offset of [.27,.51]){
      const pane=new T.Mesh(geo.box,lit);
      pane.position.set(x+offset*s,height(x,z)+.61*s,z+.556*s);
      pane.scale.set(.13*s,.20*s,.009);scene.add(pane);
    }
  }
  const lens=new T.Mesh(geo.tube,lit);lens.position.set(lx,ly+3.13,lz);lens.scale.set(.296,.405,.296);scene.add(lens);
  for(let i=0;i<8;i++){
    const a=i*tau/8; tube('#516763',lx+.45*Math.cos(a),ly+3.035,lz+.45*Math.sin(a),.018,.27,.018);
  }
  const rail=mesh(new T.TorusGeometry(.45,.023,5,24),'#516763');
  rail.position.set(lx,ly+3.17,lz);rail.rotation.x=Math.PI/2;
  for(let i=0;i<3;i++)box('#4a6971',lx,ly+.60+i*.8,lz+.47-i*.056,.108,.165,.04);
  const ux=4.93,uz=2.7,uy=height(ux,uz);
  tube('#ba916d',ux,uy+.51,uz,.029,1.02,.029);
  const parasol=mesh(new T.ConeGeometry(.59,.25,10),'#f4b85b');parasol.position.set(ux,uy+1.03,uz);
  box('#e8a77c',ux-.16,uy+.06,uz+.41,.4,.04,.65,0,.24);
  const fixed=[[lx,lz,1.38],[mx,mz,1.6],[-3.35,2.75,1.27],[3.7,.26,1.52],[-4.7,-.63,1],[bx,bz,1.62]];
  for(let i=0;i<130;i++){
    const z=random()*9.8-5, x=(random()*2-1)*(extent(z)-.45);
    if(Math.abs(x-streamX(z))<bank(z)+.44 || fixed.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))continue;
    if(z>2.1 && x>2.4 || trailPoints.some(([a,b])=>Math.hypot(x-a,z-b)<.40))continue;
    tree(x,z,.48+random()*.68,x<-.8 && z<1.1 || random()<.2,random()<.38);
  }
  // Sand, beach glass, stone paths and little clumps of meadow flowers.
  for(let i=0;i<34;i++){
    const z=2.35+random()*1.9,x=2.75+random()*2.6;
    if(x>extent(z)-.3)continue;
    stone(pick(['#8fc8bb','#78b5cd','#dab87e','#bcacc7','#e8d8c3']),x,height(x,z)+.07,z,.09+random()*.1,.07,.13,0,random()*6);
  }
  for(let i=0;i<100;i++){
    const z=random()*9.7-4.9,x=(random()*2-1)*(extent(z)-.23);
    if(Math.abs(x-streamX(z))<bank(z)+.3 || x>2.6 && z>2.1) continue;
    for(let k=0;k<3;k++)stone(pick(['#fff0b6','#faf3d3','#e5b079']),x+k*.09,height(x,z)+.065,z+.08*Math.sin(k),.055,.055,.052);
  }
  for(let i=0;i<37;i++){
    const a=random()*tau,x=Math.cos(a)*(7.6+random()),z=Math.sin(a)*(5.9+random());
    const s=.15+random()*.35;stone('#a8aba0',x,.02,z,s*1.75,s,s*1.23,0,a);
  }
  for(const [shape,items] of batches){
    const instance=new T.InstancedMesh(geo[shape],matte,items.length);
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
  const anchors={
    harbor:[-3.7,height(-3.35,2.75)+1.65,3.2], forest:[-4.85,height(-4.7,-.63)+1.8,-.45],
    bridge:[bx,streamY(bz)+1.22,bz], shore:[3.9,height(3.9,3.2)+.63,3.2],
    lighthouse:[lx,ly+3.96,lz], post:[3.7,postY+1.73,.26],
  };
  return {anchors, animate(time){
    blades.rotation.z=time*.38;glow.rotation.y=time*.46;
    for(let i=0;i<68;i++){
      if(i<45){
        const z=((i*.837+time*.62)%(end*2))-end;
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

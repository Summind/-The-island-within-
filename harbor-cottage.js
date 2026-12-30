"use strict";

// Five hand-lettered glyphs, in sign painter's coordinates. The small variations
// in baseline and stroke angle are baked once and do not depend on device fonts.
function harborLettering() {
  const paths = [
    ['M33 12 Q26 24 13 31','M36 34 Q28 49 12 59','M26 49 L25 86','M51 23 Q65 22 82 21','M43 45 Q63 44 89 44','M72 45 L71 80 Q71 87 59 83'],
    ['M18 28 Q48 29 82 26','M49 12 L49 52','M47 29 Q37 44 15 52','M52 30 Q65 43 85 47','M30 57 L67 55 Q60 64 50 68 L51 80 Q52 88 40 84','M15 73 Q47 72 85 70'],
    ['M46 9 L53 16','M15 31 L17 20 Q47 21 84 19 L81 30','M29 34 Q48 34 69 32','M51 26 Q49 40 32 46','M51 36 Q61 38 72 45','M12 53 Q49 52 88 51','M75 52 L75 83 Q75 89 64 85','M27 61 L27 77','M28 61 L54 60 L54 74 L27 76'],
    ['M15 28 Q49 29 84 25','M46 12 Q36 42 12 57','M29 40 L28 84','M45 45 Q61 45 78 42 Q72 51 61 56 L61 80 Q61 87 51 83','M38 64 Q60 63 87 61'],
    ['M35 14 Q31 37 16 51','M31 33 L50 31 Q46 59 16 83','M24 49 Q44 78 65 80 Q75 82 88 80','M63 14 L62 69','M65 34 Q75 40 83 50']
  ];
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.scale(1.9,1.9);ctx.strokeStyle='#fff2d6';ctx.lineWidth=7.8;ctx.lineCap='round';ctx.lineJoin='round';
  paths.forEach((strokes,i)=>{
    ctx.save();ctx.translate(4+i*100,[0,2,-1,1,0][i]);ctx.rotate([-.022,.018,-.016,.014,-.015][i]);
    strokes.forEach(d=>ctx.stroke(new Path2D(d)));ctx.restore();
  });
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;return texture;
}

function buildHarborCottage(island) {
  const T=THREE, root=new T.Group(), sign=new T.Group(), vine=new T.Group();
  root.name='Harbor luggage cottage';root.position.set(-3.76,.48,2.49);root.rotation.y=-.18;
  island.add(root);root.add(sign,vine);
  const colors={plaster:'#f4eddd',oak:'#997253',timber:'#735746',cream:'#f3dfb5',teal:'#578a89',dark:'#385e63',brass:'#c59657'};
  const surface=islandSurface('#ffffff');surface.vertexColors=true;
  const batches=new Map();
  // Static miniature parts share one vertex-colored mesh per moving assembly.
  function part(geo,color,x,y,z,rx=0,ry=0,rz=0,parent=root){
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
    const g=geo.index?geo.toNonIndexed():geo;
    g.applyMatrix4(matrix);
    if(!batches.has(parent))batches.set(parent,{points:[],normals:[],colors:[]});
    const batch=batches.get(parent),c=new T.Color(color),pos=g.attributes.position,normal=g.attributes.normal;
    for(let i=0;i<pos.count;i++){
      batch.points.push(pos.getX(i),pos.getY(i),pos.getZ(i));
      batch.normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      batch.colors.push(c.r,c.g,c.b);
    }
    g.dispose();if(g!==geo)geo.dispose();
  }
  function outline(pts){return new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));}
  function round(w,h,r){
    r=Math.min(w/2,h/2,r);const a=w/2,b=h/2,s=new T.Shape();
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;
  }
  function relief(shape,depth,bevel=.008){
    const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:5});
    return g.translate(0,0,-depth/2);
  }
  function board(x,y,z,w,h,d,color,r=.018,angle=0,parent=root){
    part(relief(round(w,h,r),d,Math.min(r*.33,d*.22)),color,x,y,z,0,0,angle,parent);
  }
  function beam(a,b,r,color,parent=root){
    const v=new T.Vector3(...a),w=new T.Vector3(...b),delta=w.clone().sub(v);
    const g=new T.CylinderGeometry(r,r,delta.length(),8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
    const m=v.lerp(w,.5);part(g,color,m.x,m.y,m.z,0,0,0,parent);
  }
  function ring(x,y,z,r,t,color,parent=root){
    part(new T.TorusGeometry(r,t,7,28),color,x,y,z,0,0,0,parent);
  }
  function disk(x,y,z,r,h,color){
    part(new T.CylinderGeometry(r,r,h,24),color,x,y,z,Math.PI/2);
  }
  function arch(x,y,w,h){
    const r=w/2,s=new T.Shape();s.moveTo(x-r,y);s.lineTo(x+r,y);
    s.lineTo(x+r,y+h-r);s.absarc(x,y+h-r,r,0,Math.PI,false);s.closePath();return s;
  }
  function hole(shape){return new T.Path(shape.getPoints(24));}
  const wall=outline([[-1.02,-.09],[.42,-.09],[.42,1.16],[-.34,1.87],[-1.02,1.15]]);
  wall.holes.push(hole(arch(-.22,.055,.42,.84)),hole(arch(-.765,.39,.30,.44)));
  const oculus=new T.Path();oculus.absellipse(-.32,1.39,.155,.155,0,Math.PI*2,true);wall.holes.push(oculus);
  part(relief(wall,1.05,.017),colors.plaster,0,0,0);
  // Solid foundation and front stoop step down to the existing pier.
  board(.034,-.237,.03,2.54,.51,1.29,'#9a9f92',.048);
  board(.01,-.175,.677,2.50,.36,.31,'#a4a496',.032);
  for(let i=0;i<9;i++){
    const x=-1.12+i*.28;
    board(x,-.047,.805,.268,.134,.076,i%3?'#bbb9a7':'#b5b2a2',.015);
    board(x-.057,-.186,.796,.265,.125,.072,i%2?'#a6a79a':'#abae9e',.012);
  }
  board(.02,.008,.591,2.54,.078,.56,'#cdc5ad',.034);
  board(-.27,.035,0,1.53,.16,1.12,'#a3a69a',.035);
  board(-.24,.062,.59,.64,.12,.31,'#c3bdaa',.03);
  board(-.23,.032,.76,.79,.07,.19,'#d6c9b0',.032);

  const glass=new T.MeshStandardMaterial({color:'#6e9e9c',roughness:.75,emissive:'#ffbe6c',emissiveIntensity:0});
  const lampGlass=glass.clone();lampGlass.color.set('#eac78d');
  function pane(geometry,x,y,z,material=glass){
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);root.add(m);return m;
  }
  function archFrame(x,y,w,h,border,color){
    const frame=arch(x,y,w,h);frame.holes.push(hole(arch(x,y+.016,w-border*2,h-border-.016)));
    part(relief(frame,.045,.004),color,0,0,.54);
  }
  archFrame(-.22,.042,.49,.93,.036,colors.timber);
  part(relief(arch(-.22,.062,.418,.824),.035,.005),colors.teal,0,0,.490);
  for(let i=-2;i<=2;i++)board(-.22+i*.069,.33,.512,.006,.48,.004,'#4d7474',.002);
  disk(-.22,.682,.513,.091,.009,'#314f55');ring(-.22,.682,.524,.087,.012,colors.cream);
  board(-.22,.681,.533,.157,.009,.012,colors.cream,.003);
  for(const y of [.19,.49]){
    board(-.36,y,.518,.075,.018,.008,'#60706b',.007);
    disk(-.38,y,.53,.008,.008,colors.brass);
  }
  board(-.068,.402,.522,.044,.069,.009,'#a28355',.013);
  disk(-.068,.41,.538,.020,.018,colors.brass);
  archFrame(-.765,.378,.37,.53,.04,colors.teal);
  pane(relief(arch(-.765,.39,.30,.44),.016,0),0,0,.483);
  board(-.765,.587,.504,.019,.36,.021,colors.cream,.005);
  board(-.765,.619,.507,.285,.022,.023,colors.cream,.005);
  board(-.765,.375,.56,.43,.052,.12,colors.oak);
  pane(new T.CircleGeometry(.152,32),-.32,1.39,.477);
  ring(-.32,1.39,.548,.171,.026,colors.teal);ring(-.32,1.39,.565,.153,.009,colors.brass);
  beam([-.46,1.39,.52],[-.18,1.39,.52],.009,colors.cream);
  beam([-.32,1.25,.52],[-.32,1.53,.52],.009,colors.cream);
  for(const x of [-.998,.397])board(x,.63,.533,.053,1.09,.045,colors.oak);
  for(const side of [-1,1])beam([-.32+side*.62,1.19,.55],[-.32+side*.25,1.57,.55],.027,colors.oak);

  // Each slope is a curved deck. Rows of overlapping, cambered clay shingles
  // have rounded lower corners and rolled noses that catch the skylight.
  const clay=['#cc7754','#dc8b62','#cf805b','#d98a64','#be704f','#d18159'];
  function tiledSlope(ridgeX,span,ridgeY,drop,centerZ,length,rows,columns){
    function roofY(u){return ridgeY-drop*(1.32*u-.32*u*u);}
    function patch(u0,u1,z0,z1,row,tile){
      const vertices=[],indices=[];
      for(let j=0;j<=3;j++)for(let k=0;k<=6;k++){
        const v=k/6,t=j/3;
        const scallop=tile?.023*(1-Math.pow(2*v-1,4)):0;
        const u=u0+(u1-u0)*t+scallop*t*t;
        const uplift=tile?.028+.011*Math.sin(v*Math.PI)+.016*t:0;
        vertices.push(ridgeX+span*u,roofY(u)+uplift,centerZ+z0+(z1-z0)*v);
      }
      function quad(a,b,c,d){if(span>0)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);}
      for(let j=0;j<3;j++)for(let k=0;k<6;k++){const a=j*7+k;quad(a,a+1,a+7,a+8);}
      for(const edge of [[21,22,23,24,25,26,27],[27,20,13,6],[0,7,14,21]]){
        const base=vertices.length/3;
        for(const i of edge)vertices.push(vertices[i*3],vertices[i*3+1]-(tile?.022:.062),vertices[i*3+2]);
        for(let i=0;i<edge.length-1;i++)quad(edge[i],edge[i+1],base+i,base+i+1);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
      part(g,tile?clay[(row*7+Math.round((z0+length)*31))%clay.length]:'#8b5d48',0,0,0);
    }
    patch(0,1,-length/2,length/2,0,false);
    for(let row=0;row<rows;row++){
      const start=-length/2,w=length/columns;
      for(let col=-(row%2);col<columns;col++){
        const edge=start+(col+(row%2)*.5)*w;
        const a=Math.max(start,edge)+.002,b=Math.min(length/2,edge+w)-.002;
        if(b>a)patch(row/rows,(row+1)/rows,a,b,row,true);
      }
    }
    const edgeX=ridgeX+span;
    beam([edgeX,roofY(1)-.038,centerZ-length/2],[edgeX,roofY(1)-.038,centerZ+length/2],.035,colors.oak);
  }
  tiledSlope(-.32,-.88,1.98,.88,-.015,1.46,5,8);
  tiledSlope(-.32,.91,1.98,.88,-.015,1.46,5,8);
  // Saddle-shaped ridge caps, also visible from the overview.
  for(let i=0;i<9;i++){
    const g=new T.CylinderGeometry(.081,.076,.172,12,1,false,0,Math.PI*2);
    part(g,clay[(i+1)%3],-.32,1.983,-.665+i*.164,Math.PI/2);
  }
  // A side-facing eyebrow dormer breaks the long sweep of the east-facing tiles.
  const dormer=new T.Group();dormer.position.set(.15,1.46,-.24);dormer.rotation.y=1.12;root.add(dormer);
  const cheek=outline([[-.209,-.17],[.209,-.17],[.209,.18],[.02,.35],[-.209,.19]]);
  part(relief(cheek,.32,.012),colors.plaster,0,0,0,0,0,0,dormer);
  for(const side of [-1,1]){
    const slope=outline([[0,.35],[side*.265,.14],[side*.257,.20],[0,.412]]);
    part(relief(slope,.439,.014),side<0?'#6a8c83':'#789c91',0,0,0,0,0,0,dormer);
  }
  part(relief(arch(0,-.025,.222,.258),.02,.009),colors.oak,0,0,.173,0,0,0,dormer);
  part(relief(arch(0,-.014,.17,.214),.015,.004),colors.dark,0,0,.189,0,0,0,dormer);
  for(let i=0;i<4;i++)board(0,.008+i*.040,.204,.153-i*.009,.016,.014,colors.teal,.005,0,dormer);
  // A tiny copper sailing vane at the ridge, visible above the roof from the pier.
  beam([-.32,1.98,-.47],[-.32,2.32,-.47],.013,colors.brass);
  part(relief(outline([[-.14,0],[.14,.026],[.080,-.051],[-.073,-.049]]),.019,.005),'#72948a',-.32,2.32,-.47);
  part(relief(outline([[0,.02],[0,.15],[-.107,.022]]),.011,.003),'#cba567',-.32,2.32,-.47);
  // Short vent with a ceramic cap, tucked behind the crown.
  board(-.79,1.73,-.36,.16,.77,.18,'#e7d9b9',.025);
  board(-.79,2.088,-.36,.205,.069,.22,'#8b9b8d');
  board(-.79,2.158,-.36,.144,.096,.15,'#586e6b');
  board(-.79,2.222,-.36,.23,.055,.24,'#829587');
  // Recessed baggage alcove with an open front and a lower saltbox roof.
  board(.82,.043,-.025,.91,.15,1.08,'#ada995');
  board(.85,.54,-.43,.88,1.03,.14,colors.plaster);
  board(1.25,.47,-.16,.072,.91,.6,colors.plaster);
  tiledSlope(.32,1.055,1.32,.39,-.015,1.35,4,7);
  for(const x of [.53,1.224]){
    board(x,.51,.508,.060,.95,.075,colors.oak);
    beam([x,.76,.51],[x,.95,.36],.025,colors.oak);
  }
  board(.862,.92,.505,.75,.061,.083,colors.oak);
  board(.86,.49,.257,.72,.77,.17,colors.timber,.035);
  const lockers=[[.66,.64,.26,.34],[.994,.719,.34,.184],[.994,.519,.34,.174],[.677,.307,.30,.27],[1.012,.293,.305,.25]];
  lockers.forEach(([x,y,w,h],i)=>{
    board(x,y,.357,w,h,.031,['#83a49a','#93aba1','#759b94'][i%3],.021);
    board(x+w*.22,y+.02,.382,.048,.012,.014,colors.brass,.005);
    board(x-.064,y+.055,.377,.044,.021,.006,'#e5d7b4',.003);
  });
  function suitcase(x,y,z,s,parent,color){
    const w=.34*s,h=.225*s,d=.14*s;
    board(x,y,z,w,h,d,color,.028*s,-.025,parent);
    for(const side of [-1,1]){
      board(x+side*w*.29,y,z+d*.52,.032*s,h*.96,.009*s,'#805e47',.005*s,0,parent);
      board(x+side*w*.29,y+.03*s,z+d*.59,.038*s,.032*s,.009*s,colors.brass,.004*s,0,parent);
      beam([x+side*.054*s,y+h/2,z],[x+side*.054*s,y+h/2+.041*s,z],.011*s,colors.timber,parent);
    }
    beam([x-.054*s,y+h/2+.041*s,z],[x+.054*s,y+h/2+.041*s,z],.014*s,colors.timber,parent);
    board(x+.062*s,y+.038*s,z+d*.65,.045*s,.071*s,.004*s,'#efe5c6',.005*s,-.24,parent);
  }
  // A bent plank on two bronze eyes, with its own miniature leather case.
  sign.position.set(-.25,1.23,.69);
  for(const x of [-.31,.31]){
    beam([x-.25,1.245,.526],[x-.25,1.245,.694],.015,colors.timber);
    ring(x,-.016,.003,.029,.008,colors.brass,sign);
  }
  const plaque=new T.Shape();
  plaque.moveTo(-.444,-.082);plaque.quadraticCurveTo(-.44,-.051,-.36,-.05);
  plaque.quadraticCurveTo(-.04,-.013,.36,-.05);plaque.quadraticCurveTo(.445,-.057,.448,-.112);
  plaque.lineTo(.427,-.207);plaque.quadraticCurveTo(.42,-.235,.35,-.231);
  plaque.quadraticCurveTo(0,-.195,-.366,-.234);plaque.quadraticCurveTo(-.441,-.237,-.444,-.178);plaque.closePath();
  part(relief(plaque,.046,.012),'#a07d59',0,0,0,0,0,0,sign);
  const inlay=relief(plaque,.009,.006);inlay.scale(.964,.88,1);
  part(inlay,'#426a68',0,-.015,.031,0,0,0,sign);
  suitcase(-.334,-.145,.046,.44,sign,'#c28256');
  const lettering=new T.Mesh(new T.PlaneGeometry(.647,.1294),new T.MeshBasicMaterial({map:harborLettering(),transparent:true,depthWrite:false}));
  lettering.name='行李寄存处';lettering.position.set(.069,-.14,.046);sign.add(lettering);

  // A small seating bay faces the landing, with enough width for the door approach.
  board(-.92,.225,.67,.51,.05,.16,colors.oak);
  board(-.92,.35,.605,.51,.085,.036,'#ac8764');
  for(const dx of [-.18,.18])board(-.92+dx,.12,.666,.04,.2,.13,colors.timber);
  suitcase(.70,.18,.55,1,root,'#ba7651');
  suitcase(1.038,.149,.56,.76,root,'#849e91');
  // Wall lantern and shadowed reveals.
  beam([.094,.87,.53],[.094,.90,.677],.014,colors.timber);
  beam([.094,.90,.666],[.094,.83,.666],.012,colors.timber);
  pane(new T.CylinderGeometry(.053,.041,.101,8),.094,.775,.666,lampGlass);
  part(new T.ConeGeometry(.078,.06,8),colors.dark,.094,.856,.666);
  part(new T.CylinderGeometry(.053,.041,.022,8),colors.dark,.094,.714,.666);

  // Leather loop and four painted bands share one continuous flotation ring.
  // Its backing pegs stand proud of the wall so the band edges never intersect it.
  const floatX=1.342;
  beam([1.28,.752,-.12],[floatX,.752,-.12],.017,colors.oak);
  for(const dz of [-.068,.068])beam([floatX,.75,-.12],[floatX,.68,-.12+dz],.009,colors.timber);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,accent=i%2===0;
    const g=new T.TorusGeometry(.12,.031,8,5,Math.PI/4);
    g.rotateZ(angle);part(g,accent?'#b9654e':'#f2e2bb',floatX,.555,-.12,0,Math.PI/2);
  }
  // The climber follows the corner post; only its unsupported tips move.
  vine.position.set(-.985,1.22,.61);
  for(let i=0;i<17;i++){
    const y=-i*.047,x=-.025+.06*Math.sin(i*.4);
    if(i<16)beam([x,y,0],[-.025+.06*Math.sin((i+1)*.4),y-.047,.003],.007,'#74875a',vine);
    for(const side of [-1,1]){
      const g=new T.SphereGeometry(1,6,4);g.scale(.043,.027,.013);
      part(g,['#839b6a','#9aad70','#758f64'][i%3],x+side*.036,y-.012,.017,0,0,side*.51,vine);
    }
    if(i%5===2)part(new T.IcosahedronGeometry(.024,1),'#e9c7a1',x+.043,y,.040,0,0,0,vine);
  }
  board(-.78,.353,.641,.39,.10,.09,'#a87b5f');
  for(let i=0;i<13;i++){
    const x=-.947+i*.028,a=i*2.40;
    const g=new T.IcosahedronGeometry(1,1);g.scale(.033,.042,.024);
    part(g,i%2?'#7c9b6c':'#97a975',x,.419+.020*Math.cos(a),.661,0,a,.26*Math.sin(a));
    if(i%3!==0)part(new T.IcosahedronGeometry(.018,1),i%2?'#d59676':'#eabca2',x,.456+.02*Math.cos(a),.675);
  }
  for(const [x,z,scale] of [[-1.1,.74,.85],[1.27,.53,1]]){
    part(new T.CylinderGeometry(.10*scale,.076*scale,.16*scale,12),'#bd8569',x,.14,z);
    part(new T.CylinderGeometry(.11*scale,.108*scale,.035,12),'#d49c78',x,.22,z);
    for(let i=0;i<8;i++){
      const a=i*2.4,g=new T.IcosahedronGeometry(1,1);g.scale(.047,.081,.042);
      part(g,i%2?'#819c72':'#94ae78',x+.068*Math.cos(a),.265+.015*(i%3),z+.066*Math.sin(a),.28,a,.36);
      if(i%2===0)part(new T.IcosahedronGeometry(.024,1),'#f0cea8',x+.068*Math.cos(a),.335,z+.066*Math.sin(a));
    }
  }

  const mast=[1.16,0,-.40];
  beam(mast,[mast[0],1.88,mast[2]],.022,colors.oak);
  part(new T.IcosahedronGeometry(.035,1),colors.brass,1.16,1.89,-.4);
  const pennant=new T.BufferGeometry(),flagVertices=new Float32Array(11*6),flagColors=[],indices=[];
  for(let i=0;i<=10;i++){
    const tint=new T.Color(i<3?'#e8d7ab':'#c96f57');
    flagColors.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b);
    if(i){const j=i*2;indices.push(j-2,j-1,j,j-1,j+1,j);}
  }
  const positions=new T.BufferAttribute(flagVertices,3).setUsage(T.DynamicDrawUsage);
  pennant.setAttribute('position',positions);pennant.setAttribute('color',new T.Float32BufferAttribute(flagColors,3));pennant.setIndex(indices);
  const flag=new T.Mesh(pennant,surface);flag.position.set(1.16,1.84,-.4);flag.frustumCulled=false;root.add(flag);
  for(const [parent,batch] of batches){
    const g=new T.BufferGeometry();
    for(const [attr,values] of [['position',batch.points],['normal',batch.normals],['color',batch.colors]])g.setAttribute(attr,new T.Float32BufferAttribute(values,3));
    const mesh=new T.Mesh(g,surface);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  let lastTime;
  function animate(time){
    if(time===lastTime)return;
    lastTime=time;
    sign.rotation.x=.027*Math.sin(time*.81);sign.rotation.z=.010*Math.sin(time*.55+.3);
    vine.rotation.z=.014*Math.sin(time*.64);
    for(let i=0;i<=10;i++){
      const u=i/10,z=u*(.056*Math.sin(u*6-time*1.6)+.02);
      const y=-.064*u+.023*u*Math.sin(u*4-time*1.2);
      positions.setXYZ(i*2,u*.36,y,z);positions.setXYZ(i*2+1,u*.36,y-.17*(1-u)+.003*u,z);
    }
    positions.needsUpdate=true;pennant.computeVertexNormals();
  }
  animate(0);
  return {animate,setWindowLight(amount){glass.emissiveIntensity=.85*amount;lampGlass.emissiveIntensity=.12+amount;}};
}

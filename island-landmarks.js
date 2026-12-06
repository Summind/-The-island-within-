"use strict";

// Bespoke silhouettes share the island's small palette and batched timber/stone parts.
function placeLandmarks({scene,height,streamX,streamY,bank,box,tube,stone,piece,mesh}) {
  const T=THREE, boats=[],cards=[];
  function profile(outline,depth,bevel,color,x,y,z,holes=[]){
    const shape=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)));
    shape.closePath();
    for(const hole of holes)shape.holes.push(hole);
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:12});
    const obj=mesh(geo,color);obj.position.set(x,y,z-depth/2);return obj;
  }
  function beam(a,b,r,color){
    const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));
    tube(color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,d.length(),r,rot.x,rot.y,rot.z);
  }
  function panel(x,y,z,w,h,draw){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
    const ctx=canvas.getContext('2d');draw(ctx);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false}));
    obj.position.set(x,y,z);scene.add(obj);return obj;
  }
  function bench(x,y,z){
    for(let j=0;j<3;j++)box('#b48357',x,y+.2,z+j*.064,.53,.055,.055);
    box('#a57550',x,y+.37,z-.055,.55,.12,.04);
    for(const d of [-.20,.20])box('#5f7368',x+d,y+.14,z,.045,.30,.16);
  }
  function boat(x,y,z,scale,angle){
    const group=new T.Group();group.position.set(x,y,z);group.rotation.y=angle;group.scale.setScalar(scale);scene.add(group);
    const outline=new T.Shape();outline.moveTo(0,-.72);outline.quadraticCurveTo(.55,-.10,.25,.61);outline.quadraticCurveTo(0,.77,-.25,.61);outline.quadraticCurveTo(-.55,-.1,0,-.72);
    const hull=mesh(new T.ExtrudeGeometry(outline,{depth:.14,bevelEnabled:true,bevelSegments:3,bevelSize:.065,bevelThickness:.06}),'#ce6050',group);hull.rotation.x=-Math.PI/2;
    const rim=mesh(new T.ShapeGeometry(outline),'#f4e2bb',group);rim.rotation.x=-Math.PI/2;rim.position.y=.205;
    for(const d of [-.2,.21]){const seat=mesh(new T.BoxGeometry(.53,.035,.09),'#9b6e50',group);seat.position.set(0,.24,d);}
    boats.push({group,y,angle});
  }
  // A long locker pavilion, with a shelter opening directly onto the landing.
  const hx=-3.65,hz=2.8,hy=.52;
  profile([[-1,0],[1,0],[1,.85],[-1,1.12]],1,.045,'#f3ebd8',hx,hy,hz);
  profile([[-1.15,1.11],[1.15,.80],[1.15,.92],[-1.15,1.25]],1.40,.035,'#d97850',hx,hy,hz);
  box('#527875',hx,hy+.46,hz+.54,1.73,.71,.045);
  for(let j=0;j<6;j++)for(let k=0;k<2;k++){
    const x=hx-.7+j*.28,y=hy+.29+k*.32;
    box('#9cb7a4',x,y,hz+.58,.252,.288,.05);
    box('#e1c999',x+.077,y,hz+.617,.027,.065,.02);
  }
  panel(hx,hy+1.25,hz+.75,1.39,.39,ctx=>{
    ctx.fillStyle='#365b5a';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#fff0cd';ctx.lineWidth=5;
    ctx.strokeRect(12,53,47,34);ctx.strokeRect(25,43,20,10);
    ctx.fillStyle='#fff0cd';ctx.font='bold 39px serif';ctx.fillText('寄存处',77,84);
  });
  for(let i=0;i<18;i++){
    const z=3.26+i*.155;box('#b9926e',hx,.49,z,1.18,.13,.145);
    if(i%4===0)for(const d of [-.56,.56])tube('#79644f',hx+d,.36,z,.065,.90,.065);
  }
  for(let i=0;i<3;i++){
    const z=3.88+i*.62;
    beam([hx-.56,.78,z],[hx-.56,.68,z+.31],.019,'#d6bc93');
    beam([hx-.56,.68,z+.31],[hx-.56,.78,z+.62],.019,'#d6bc93');
  }
  tube('#836e53',hx+1.08,hy+.92,hz+.43,.034,1.84,.034);
  profile([[0,0],[.47,-.13],[0,-.30]],.015,.003,'#de8166',hx+1.1,hy+1.8,hz+.43);
  boat(hx-.98,.075,5.08,.85,-.18);

  // Split, hollow trunk drawn as an irregular profile, with a real opening through the wood.
  const tx=-4.79,tz=-.70,ty=height(tx,tz);
  const hollow=new T.Path();hollow.absellipse(-.06,.61,.245,.40,0,Math.PI*2,true,0);
  profile([[-.65,0],[-.46,.45],[-.39,1.28],[-.89,2.0],[-.72,2.06],[-.22,1.62],[.06,2.51],[.27,2.48],[.25,1.64],[.78,2.09],[.91,1.97],[.39,1.26],[.33,.43],[.58,0]],.66,.085,'#85684c',tx,ty,tz,[hollow]);
  const limbs=[[-1.13,2.28,-.18],[1.06,2.32,.01],[-.50,2.68,.31],[.40,2.93,-.38],[.17,2.57,.54]];
  for(const [dx,dy,dz] of limbs){
    beam([tx,ty+1.35,tz],[tx+dx,ty+dy,tz+dz],.125,'#8e7152');
    piece('crown',dy>2.6?'#a5bd70':'#76a06c',tx+dx,ty+dy,tz+dz,.84,.59,.73,.12,dx);
  }
  for(let j=0;j<3;j++){
    const x=tx-.92+j*.73,y=ty+2.02+.1*Math.sin(j),z=tz+.52;
    beam([x,y+.13,z],[x,y-.36,z],.012,'#ac9271');
    const card=panel(x,y-.48,z,.25,.23,ctx=>{
      ctx.fillStyle='#fff4d6';ctx.fillRect(0,0,256,128);ctx.fillStyle=['#94bec5','#dba28b','#a8b684'][j];ctx.fillRect(18,10,220,90);
      ctx.fillStyle='#f7d986';ctx.beginPath();ctx.arc(180,31,15,0,7);ctx.fill();
      ctx.fillStyle='#688e7e';ctx.beginPath();ctx.moveTo(18,100);ctx.lineTo(94,36);ctx.lineTo(210,100);ctx.fill();
    });cards.push(card);
  }
  const cx=-6.09,cz=-1.61,cy=height(cx,cz);
  profile([[-.62,0],[.62,0],[.57,.72],[.07,1.34],[-.60,.68]],.85,.035,'#966f51',cx,cy,cz);
  profile([[-.77,.65],[.08,1.49],[.76,.65],[.65,.61],[.07,1.31],[-.69,.60]],1.09,.03,'#526d61',cx,cy,cz);
  box('#514d3f',cx,cy+.33,cz+.45,.28,.64,.05);
  for(let i=0;i<3;i++)box(['#b59a68','#817c65','#bd8970'][i],tx-.78,ty+.23+i*.067,tz+.52,.27,.06,.19,0,.12*i);
  box('#a98058',tx-.78,ty+.10,tz+.52,.38,.21,.33);
  for(let i=0;i<5;i++){const x=tx+.36+i*.19,z=tz+.79+.13*Math.sin(i);stone('#79916a',x,height(x,z)+.06,z,.17,.10,.13);}

  // Two separate islets and short spans across the broad river basin.
  const bz=.57,bx=streamX(bz),by=streamY(bz);
  for(const [dx,dz,r] of [[-.62,.12,.42],[.67,-.18,.39]]){
    const x=bx+dx,z=bz+dz;
    piece('crown','#a4a894',x,by-.06,z,r,.22,r*.96);
    piece('crown','#a5bb70',x,by+.065,z,r*.91,.15,r*.9);
  }
  bench(bx-.61,by+.19,bz+.20);
  for(let j=0;j<5;j++)stone('#efc594',bx+.66+.16*Math.sin(j),by+.23,bz-.2+.13*Math.cos(j),.052,.06,.05);
  const ends=[[-bank(bz)-.19,0],[-.62,.12],[.67,-.18],[bank(bz)+.21,0]];
  for(let j=1;j<ends.length;j++){
    const [a,az]=ends[j-1],[b,bz2]=ends[j],n=Math.ceil((b-a)/.10);
    for(let k=0;k<=n;k++){
      const u=k/n,x=bx+a+(b-a)*u,z=bz+az+(bz2-az)*u,y=by+.23+.17*Math.sin(Math.PI*u);
      box('#b88d62',x,y,z,(b-a)/n+.006,.08,.35);
      for(const d of [-.18,.18]){
        box('#97754e',x,y+.22,z+d,(b-a)/n+.02,.033,.027);
        if(k%4===0)tube('#98744f',x,y+.12,z+d,.021,.30,.021);
      }
    }
  }
  boat(bx+.40,streamY(1.45)+.016,1.45,.38,.7);

  // The post office is a gabled sorting hall with a round corner turret and arched glazing.
  const px=3.72,pz=.03,py=height(px,pz);
  profile([[-.88,0],[.88,0],[.88,.96],[.14,1.45],[-.88,1.04]],1.06,.045,'#efdbb6',px,py,pz);
  profile([[-1.03,1.02],[.14,1.57],[1.02,.94],[.93,.88],[.13,1.41],[-.99,.95]],1.27,.04,'#c46548',px,py,pz);
  tube('#f3e5c7',px-.80,py+.65,pz+.32,.42,1.3,.42);
  piece('cone','#cf7151',px-.80,py+1.59,pz+.32,.52,.65,.52);
  function arch(x,y,z,w,h){
    const pts=[[-w/2,0],[w/2,0]];
    for(let i=0;i<=12;i++){const a=Math.PI*i/12;pts.push([Math.cos(a)*w/2,h-w/2+Math.sin(a)*w/2]);}
    profile(pts,.045,.016,'#487477',x,y,z);
    box('#eacfa3',x,y+h*.48,z+.045,.033,h*.92,.019);
  }
  arch(px+.32,py+.24,pz+.56,.49,.60);arch(px-.78,py+.3,pz+.74,.30,.49);
  box('#6a8d82',px+.32,py+.21,pz+.60,.64,.063,.13);
  for(const dx of [-.33,.33]){
    box('#759b8a',px+.32+dx,py+.50,pz+.585,.10,.38,.04);
  }
  panel(px+.14,py+1.16,pz+.62,.35,.21,ctx=>{
    ctx.fillStyle='#fff2ca';ctx.fillRect(4,4,248,120);ctx.lineWidth=9;ctx.strokeStyle='#a6644b';ctx.beginPath();ctx.moveTo(4,4);ctx.lineTo(128,83);ctx.lineTo(252,4);ctx.stroke();
  });
  tube('#bd5348',px+1.1,py+.35,pz+.67,.14,.70,.14);
  piece('crown','#c66051',px+1.1,py+.73,pz+.67,.16,.10,.16);
  box('#f2ce98',px+1.10,py+.56,pz+.81,.16,.045,.03);
  for(let i=0;i<2;i++){
    const wheel=mesh(new T.TorusGeometry(.13,.018,6,20),'#48605c');wheel.position.set(px-.63+i*.43,py+.16,pz+1.03);
  }
  for(const [a,b] of [[[0,0],[.17,.20]],[[.17,.20],[.43,0]],[[0,0],[.24,0]],[[.24,0],[.33,.25]],[[.33,.25],[.43,0]]])
    beam([px-.63+a[0],py+.16+a[1],pz+1.03],[px-.63+b[0],py+.16+b[1],pz+1.03],.017,'#72968c');
  panel(px-.78,py+.93,pz+.75,.49,.18,ctx=>{
    ctx.fillStyle='#436965';ctx.fillRect(0,0,256,128);ctx.fillStyle='#fff0d0';ctx.font='bold 55px serif';ctx.fillText('岛屿邮局',16,85);
  });
  const rackX=px+.80,rackZ=pz+1.13;
  box('#9a7357',rackX,py+.36,rackZ,.42,.52,.05,-.12);
  for(let j=0;j<4;j++)box(['#a9cfcc','#eac398','#e5cda5','#adc192'][j],rackX-.1+.2*(j%2),py+.28+.20*Math.floor(j/2),rackZ+.043,.15,.12,.02);
  for(const dx of [-1.18,.87]){piece('taper','#b77556',px+dx,py+.15,pz+.6,.17,.28,.17);piece('crown','#799c70',px+dx,py+.36,pz+.6,.20,.22,.19);}

  // Alternating sewn canvas panels make a scalloped beach umbrella.
  const ux=4.66,uz=2.82,uy=height(ux,uz);
  tube('#b29670',ux,uy+.55,uz,.028,1.12,.028);
  for(let j=0;j<12;j++){
    const slice=mesh(new T.SphereGeometry(.64,3,5,j*Math.PI/6,Math.PI/6,0,Math.PI*.47),j%2?'#f8e8c7':'#eab544');
    slice.scale.y=.46;slice.position.set(ux,uy+.88,uz);
  }
  box('#ca987b',ux-.34,uy+.045,uz+.22,.32,.025,.63,0,-.22);
  for(let i=0;i<10;i++){
    const x=2.95+i*.31,z=3.02+.41*Math.cos(i*.55),y=height(x,z);
    if(y<.05)continue;
    piece('crown','#f7e3c8',x,y+.032,z,.073,.036,.057,0,i);
  }
  const lx=3.35,lz=-2.9,ly=height(lx,lz);
  const glass=new T.Mesh(new T.CylinderGeometry(.32,.32,.42,12),new T.MeshStandardMaterial({color:'#a2dbdc',transparent:true,opacity:.38,roughness:.36,depthWrite:false}));
  glass.position.set(lx,ly+3.13,lz);scene.add(glass);
  const sx=lx-.65,sz=lz+.27,sy=height(sx,sz);
  box('#896a50',sx,sy+.14,sz,.46,.27,.32);
  box('#bc9462',sx,sy+.33,sz-.13,.46,.28,.055,-.23);
  for(let i=0;i<3;i++){
    const points=Array.from({length:10},(_,k)=>{const a=k*Math.PI/5+Math.PI/2,r=k%2?.045:.096;return [Math.cos(a)*r,Math.sin(a)*r];});
    profile(points,.022,.005,'#f5cc75',sx-.13+i*.13,sy+.28+i*.025,sz+.04);
  }
  const windowLight=new T.MeshBasicMaterial({color:'#ffce87',transparent:true,opacity:0,depthWrite:false});
  function warmWindow(x,y,z,w,h,turn=0){
    const pane=new T.Mesh(new T.PlaneGeometry(w,h),windowLight);
    pane.position.set(x,y,z);pane.rotation.y=turn;scene.add(pane);
  }
  warmWindow(px+.32-.105,py+.50,pz+.597,.15,.33);
  warmWindow(px+.32+.105,py+.50,pz+.597,.15,.33);
  warmWindow(cx-.40,cy+.49,cz+.465,.18,.20);
  box('#547876',hx+1.05,hy+.55,hz,.05,.38,.58);
  warmWindow(hx+1.081,hy+.55,hz,.47,.28,Math.PI/2);
  const signX=-2.08,signZ=1.81,signY=height(signX,signZ);
  tube('#947653',signX,signY+.32,signZ,.040,.70,.040);
  profile([[-.22,0],[.16,0],[.24,.075],[.16,.14],[-.22,.14]],.05,.012,'#c4aa78',signX,signY+.47,signZ);
  return {boats,cards,setWindowLight(strength){windowLight.opacity=.94*strength;}};
}

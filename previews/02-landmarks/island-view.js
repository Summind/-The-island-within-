"use strict";

function createIslandView(world, markers) {
  const canvas=world.querySelector("canvas");
  const reset=document.querySelector("#home-view");
  const minus=document.querySelector("#zoom-out"), plus=document.querySelector("#zoom-in");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});
  } catch {
    world.classList.add("flat");
    world.querySelector(".controls").hidden=true;
    document.querySelector("#instructions").textContent="点地标探访";
    const coords={harbor:[.251,.691],forest:[.295,.397],bridge:[.563,.549],shore:[.82,.612],lighthouse:[.757,.263],post:[.54,.826]};
    function fitMap(){
      const w=world.clientWidth,h=world.clientHeight,s=Math.min(w/960,h/1280);
      for(const [key,{button,line}] of Object.entries(markers)){
        const [x,y]=coords[key];
        button.style.transform=`translate(${w/2+(x-.5)*960*s}px,${h/2+(y-.5)*1280*s}px) translate(-50%,-50%)`;
        line.hidden=true;
      }
    }
    new ResizeObserver(fitMap).observe(world);
    return {start:fitMap,stop(){}};
  }
  const T=THREE, scene=new T.Scene();
  const camera=new T.OrthographicCamera(-10,10,8,-8,.1,130);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const sky=new T.HemisphereLight(0xfff5d5,0x91a8a4,1.78);
  const sun=new T.DirectionalLight(0xffe6b9,2.35);
  sun.position.set(-9,16,9);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:48});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
  scene.add(sky,sun);
  const seabed=new T.PlaneGeometry(180,180,144,144);
  const position=seabed.attributes.position, colors=[];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i), z=-position.getY(i);
    const distance=Math.hypot(x/7.3,z/5.7)+.038*Math.sin(x*2+z);
    const shoal=Math.exp(-((distance-1.08)**2)/.085);
    const deep=Math.min(1,Math.max(0,(distance-1)/3));
    colors.push(.86+.22*shoal-.18*deep,.94+.28*shoal-.12*deep,1+.17*shoal-.06*deep);
  }
  seabed.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const sea=new T.Mesh(seabed,new T.MeshStandardMaterial({color:0x83c9c9,vertexColors:true,roughness:.82}));
  sea.rotation.x=-Math.PI/2;sea.receiveShadow=true;scene.add(sea);
  const model=buildIsland(scene);
  const themes={
    day:['#c7e1da','#86cdd0','#fff4d6',1.78,2.35,'日景'],
    sunset:['#f1c5ac','#9ac4c5','#ffca99',1.65,2.05,'日落'],
    night:['#8a9db9','#628da6','#ffecd5',1.6,1.65,'夜景'],
  };
  let lastTheme='';
  function light(){
    const h=new Date().getHours();
    const mode=h<7||h>=18?'night':h>=16?'sunset':'day';
    if(mode===lastTheme)return;
    lastTheme=mode;
    const [mist,water,gold,fill,key,name]=themes[mode];
    scene.fog=new T.Fog(mist,30,60);
    renderer.setClearColor(mist);
    sea.material.color.set(water);sun.color.set(gold);sun.intensity=key;sky.intensity=fill;
    world.style.setProperty('--atlas-ink',mode==='night'?'#fff5dc':'#233f49');
    document.querySelector('#time-name').textContent='一个人的岛屿 · '+name;
  }

  let angle=.25,pitch=.54,zoom=1,active=false,frame=0,last=0,seconds=0;
  const vector=new T.Vector3();
  function cameraAndSigns(){
    const w=world.clientWidth,h=world.clientHeight;
    if(!w||!h)return;
    const units=Math.max(20.2/w,14.6/h)/zoom;
    Object.assign(camera,{left:-w*units/2,right:w*units/2,top:h*units/2,bottom:-h*units/2});
    const radius=28;
    camera.position.set(radius*Math.sin(angle)*Math.cos(pitch),2.78+radius*Math.sin(pitch),radius*Math.cos(angle)*Math.cos(pitch));
    camera.lookAt(0,2.78,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const used=[];
    const heading=world.querySelector('.atlas-title').getBoundingClientRect();
    const menu=world.querySelector('.menu').getBoundingClientRect();
    for(const [key,entry] of Object.entries(markers)){
      vector.set(...model.anchors[key]).project(camera);
      const x=(vector.x+1)*w/2,y=(1-vector.y)*h/2;
      const width=entry.button.offsetWidth, half=width/2;
      let best,score=Infinity;
      for(const dy of [-20,-52,22,-87,58,94]) for(const dx of [0,-32,32,-72,72]){
        const px=Math.max(half+5,Math.min(w-half-5,x+dx));
        const safeTop=Math.max(25,px-half<heading.right?heading.bottom+24:0,px+half>menu.left?menu.bottom+24:0);
        const py=Math.max(safeTop,Math.min(h-80,y+dy));
        const overlaps=used.filter(b=>Math.abs(px-b.x)<(width+b.w)/2+4 && Math.abs(py-b.y)<45).length;
        const cost=overlaps*2000+Math.hypot(px-x,py-(y-20));
        if(cost<score){score=cost;best={x:px,y:py,w:width};}
      }
      used.push(best);
      entry.button.style.transform=`translate(${best.x}px,${best.y}px) translate(-50%,-50%)`;
      entry.line.style.width=Math.hypot(best.x-x,best.y-y)+'px';
      entry.line.style.transform=`translate(${x}px,${y}px) rotate(${Math.atan2(best.y-y,best.x-x)}rad)`;
    }
    minus.disabled=zoom<=.80;plus.disabled=zoom>=1.48;
  }
  function resize(){
    if(!active || !world.clientWidth)return;
    renderer.setSize(world.clientWidth,world.clientHeight,false);
    cameraAndSigns();
  }
  new ResizeObserver(resize).observe(world);
  function draw(now){
    frame=0;
    if(!active||document.hidden)return;
    if(now-last>=32 || last===0){
      if(!reduced.matches && last)seconds+=Math.min(.09,(now-last)/1000);
      last=now;light();model.animate(seconds);renderer.render(scene,camera);
    }
    frame=requestAnimationFrame(draw);
  }
  function wake(){
    cancelAnimationFrame(frame);last=0;
    if(active&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange',wake);
  let pointer=null,prevX=0,prevY=0;
  canvas.addEventListener('pointerdown',e=>{
    if(pointer!==null||e.button!==0)return;
    pointer=e.pointerId;prevX=e.clientX;prevY=e.clientY;
    canvas.setPointerCapture(pointer);canvas.classList.add('dragging');
  });
  function orbit(dx,dy){
    angle-=dx*.008;pitch=Math.min(1.19,Math.max(.22,pitch+dy*.005));cameraAndSigns();
  }
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    orbit(e.clientX-prevX,e.clientY-prevY);prevX=e.clientX;prevY=e.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;canvas.classList.remove('dragging');});
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,12],ArrowDown:[0,-12]};
    if(keys[e.key]){e.preventDefault();orbit(...keys[e.key]);}
  });
  function magnify(step){zoom=Math.min(1.48,Math.max(.80,zoom+step));cameraAndSigns();}
  minus.onclick=()=>magnify(-.16);plus.onclick=()=>magnify(.16);
  reset.onclick=()=>{angle=.25;pitch=.54;zoom=1;cameraAndSigns();};
  return {start(){active=true;resize();wake();},stop(){active=false;wake();}};
}

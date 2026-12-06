"use strict";

function createIslandView(world, markers) {
  const canvas=world.querySelector("canvas");
  const reset=document.querySelector("#home-view");
  const minus=document.querySelector("#zoom-out"), plus=document.querySelector("#zoom-in");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const motion=document.querySelector('#motion-switch');
  let moving=!reduced.matches,userMotion=false;
  function showMotion(){motion.textContent=moving?'暂停动效':'开启动效';motion.setAttribute('aria-pressed',String(moving));}
  motion.onclick=()=>{moving=!moving;userMotion=true;showMotion();};
  reduced.addEventListener('change',()=>{if(!userMotion){moving=!reduced.matches;showMotion();}});
  showMotion();
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});
  } catch {
    motion.hidden=true;world.classList.add("flat");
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
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const sky=new T.HemisphereLight(0xfff5d5,0x91a8a4,1.78);
  const sun=new T.DirectionalLight(0xffe6b9,2.35);
  sun.position.set(-9,16,9);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,far:48});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
  scene.add(sky,sun);
  const model=buildIsland(scene);
  const sea=makeIslandSea(scene,model);
  const themes={
    day:['#c7e1da','#539bb8','#fff4e1',1.96,2.23,'日景'],
    sunset:['#f1c5ac','#9ac4c5','#ffca99',1.65,2.05,'日落'],
    night:['#627c9e','#294f70','#d8e4ff',1.64,1.50,'夜景'],
  };
  let lastTheme='';
  function light(){
    const h=new Date().getHours();
    const mode=h<7||h>=18?'night':h>=16?'sunset':'day';
    if(mode===lastTheme)return;
    lastTheme=mode;model.setNight(mode==='night');
    const [mist,water,gold,fill,key,name]=themes[mode];
    scene.fog=new T.Fog(mist,30,60);
    renderer.setClearColor(mist);
    sea.deep.value.set(water);sea.shoal.value.set(mode==='night'?'#699cb3':mode==='sunset'?'#95c9c4':'#90d2d1');
    sky.color.set(mode==='night'?'#b4c8ef':'#f5f6eb');
    sky.groundColor.set(mode==='night'?'#7686aa':'#bcc9ba');sun.color.set(gold);sun.intensity=key;sky.intensity=fill;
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
      if(moving && last)seconds+=Math.min(.09,(now-last)/1000);
      last=now;light();sea.clock.value=seconds;model.animate(seconds);renderer.render(scene,camera);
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

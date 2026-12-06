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
    function flatWeather(id){
      world.dataset.weather=id;
      document.querySelector("#time-name").textContent="平面地图 · "+islandWeather.labels[id];
    }
    flatWeather(islandWeather.current);islandWeather.subscribe(flatWeather);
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
  const weather=createIslandWeather(scene,model,sea,sky,sun,renderer,themes);
  let lastTheme='';
  function light(now,time){
    const h=new Date().getHours(),mode=h<7||h>=18?'night':h>=16?'sunset':'day';
    if(mode!==lastTheme){
      lastTheme=mode;
      world.style.setProperty('--atlas-ink',mode==='night'?'#fff5dc':'#233f49');
      document.querySelector('#time-name').textContent='一个人的岛屿 · '+themes[mode][5];
    }
    return weather.update(now,time,mode);
  }

  const overview={angle:.26,pitch:.56,zoom:1,x:0,y:2.78,z:0};
  const pose={...overview}, vector=new T.Vector3(), fingers=new Map();
  let active=false,frame=0,last=0,seconds=0,dirty=true,firstVisit=true,tween=null,returnPose=null;
  // Lower the fill cost after sustained slow frames; the DOM labels stay at native resolution.
  let slowFrames=0;
  function adaptResolution(elapsed){
    if(!moving||elapsed<=0)return;
    slowFrames=elapsed>83?slowFrames+1:Math.max(0,slowFrames-2);
    const ratio=renderer.getPixelRatio();
    if(slowFrames<12||ratio<=.8)return;
    slowFrames=0;
    renderer.setPixelRatio(Math.max(.8,ratio-.25));
    weather.setDensity(.72);
  }
  const minZoom=.82,maxZoom=2.05;
  function cameraAndSigns(){
    const w=world.clientWidth,h=world.clientHeight;
    if(!w||!h)return;
    const units=Math.max(20.2/w,14.6/h)/pose.zoom;
    Object.assign(camera,{left:-w*units/2,right:w*units/2,top:h*units/2,bottom:-h*units/2});
    const ring=28*Math.cos(pose.pitch);
    camera.position.set(pose.x+ring*Math.sin(pose.angle),pose.y+28*Math.sin(pose.pitch),pose.z+ring*Math.cos(pose.angle));
    camera.lookAt(pose.x,pose.y,pose.z);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const heading=world.querySelector('.atlas-title').getBoundingClientRect(),menu=world.querySelector('.menu').getBoundingClientRect();
    const panel=document.querySelector('#weather-options');
    const panelRect=panel.hidden?null:panel.getBoundingClientRect();
    const used=[];
    for(const [key,entry] of Object.entries(markers)){
      vector.set(...model.anchors[key]).project(camera);
      const x=(vector.x+1)*w/2,y=(1-vector.y)*h/2,width=entry.button.offsetWidth,half=width/2;
      let best=null;
      for(const dy of [-23,-69,23,-115,69,115,161,-161])for(const dx of [0,-38,38,-82,82]){
        const px=Math.max(half+5,Math.min(w-half-5,x+dx));
        const top=Math.max(24,px-half<heading.right?heading.bottom+24:0,px+half>menu.left?menu.bottom+24:0, panelRect&&px+half>panelRect.left?panelRect.bottom+24:0);
        const py=Math.max(top,Math.min(h-76,y+dy));
        const overlap=used.some(b=>Math.abs(px-b.x)<(width+b.w)/2+4 && Math.abs(py-b.y)<44);
        const cost=(overlap?3000:0)+Math.hypot(px-x,py-(y-23));
        if(!best||cost<best.cost)best={x:px,y:py,w:width,cost};
        if(cost<.1)break;
      }
      used.push(best);
      entry.button.style.transform=`translate(${best.x}px,${best.y}px) translate(-50%,-50%)`;
      entry.line.style.width=Math.hypot(best.x-x,best.y-y)+'px';
      entry.line.style.transform=`translate(${x}px,${y}px) rotate(${Math.atan2(best.y-y,best.x-x)}rad)`;
    }
    minus.disabled=pose.zoom<=minZoom;plus.disabled=pose.zoom>=maxZoom;dirty=true;
  }
  function resize(){
    if(!active||!world.clientWidth)return;
    renderer.setSize(world.clientWidth,world.clientHeight,false);cameraAndSigns();
  }
  new ResizeObserver(resize).observe(world);
  document.querySelector('#weather-options').addEventListener('weatherlayout',()=>{if(active)cameraAndSigns();});
  function clearSelection(){
    world.classList.remove('approaching');
    for(const {button} of Object.values(markers))button.classList.remove('selected');
  }
  function cancelTravel(){
    tween=null;returnPose=null;clearSelection();
  }
  function travel(to,duration,done){
    if(!moving){Object.assign(pose,to);cameraAndSigns();done?.();return;}
    tween={from:{...pose},to,duration,start:performance.now(),done};
  }
  function updateCamera(now){
    if(!tween)return;
    const {from,to,start,duration,done}=tween;
    const u=moving?Math.min(1,(now-start)/duration):1;
    const blend=u*u*(3-2*u);
    for(const key of Object.keys(to))pose[key]=from[key]+(to[key]-from[key])*blend;
    cameraAndSigns();
    if(u===1){tween=null;done?.();}
  }
  function draw(now){
    frame=0;
    if(!active||document.hidden)return;
    if(now-last>=32 || !last){
      if(last)adaptResolution(now-last);
      updateCamera(now);
      if(!active)return;

      if(moving && last)seconds+=Math.min(.09,(now-last)/1000);
      const weatherChanged=light(now,seconds);
      if(moving||dirty||weatherChanged||!last){
        sea.clock.value=seconds;model.animate(seconds);renderer.render(scene,camera);dirty=false;
      }
      last=now;
    }
    frame=requestAnimationFrame(draw);
  }
  function wake(){
    cancelAnimationFrame(frame);last=0;
    if(active&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange',wake);
  function orbit(dx,dy){
    pose.angle-=dx*.0075;pose.pitch=T.MathUtils.clamp(pose.pitch+dy*.0048,.25,1.12);cameraAndSigns();
  }
  function zoomTo(value){
    pose.zoom=T.MathUtils.clamp(value,minZoom,maxZoom);cameraAndSigns();
  }
  function separation(){
    const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||fingers.size>=2)return;
    cancelTravel();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',e=>{
    const p=fingers.get(e.pointerId);if(!p)return;
    const pinch=fingers.size===2,previous=pinch?separation():0;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(pinch){if(previous>5)zoomTo(pose.zoom*separation()/previous);}
    else orbit(dx,dy);
  });
  canvas.addEventListener('lostpointercapture',e=>{
    fingers.delete(e.pointerId);canvas.classList.toggle('dragging',fingers.size>0);
  });
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,12],ArrowDown:[0,-12]};
    if(keys[e.key]){e.preventDefault();cancelTravel();orbit(...keys[e.key]);}
  });
  minus.onclick=()=>{cancelTravel();zoomTo(pose.zoom-.18);};
  plus.onclick=()=>{cancelTravel();zoomTo(pose.zoom+.18);};
  reset.onclick=()=>{cancelTravel();travel({...overview,angle:pose.angle+Math.atan2(Math.sin(overview.angle-pose.angle),Math.cos(overview.angle-pose.angle))},430);};
  for(const [key,{button}] of Object.entries(markers)){
    button.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      e.preventDefault();
      if(returnPose)return;
      returnPose={...pose};button.classList.add('selected');world.classList.add('approaching');
      const [x,y,z]=model.anchors[key];
      travel({...pose,x:x*.86,y:Math.max(.4,y-.65),z:z*.86,zoom:Math.min(maxZoom,Math.max(1.66,pose.zoom+.25))},780,()=>{location.hash='place/'+key;});
    });
  }
  return {
    start(){
      active=true;resize();
      if(firstVisit){
        firstVisit=false;
        if(moving){Object.assign(pose,{zoom:.86,pitch:.64});cameraAndSigns();travel(overview,1100);}
      }
      wake();
    },
    stop(){
      active=false;fingers.clear();canvas.classList.remove('dragging');
      if(returnPose)Object.assign(pose,returnPose);
      cancelTravel();wake();
    }
  };
}

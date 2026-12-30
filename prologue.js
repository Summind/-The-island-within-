"use strict";

const voyageLines={
  wake:"你在海浪声中醒来。\n四周是一望无际的海，而你正乘着一艘小船，缓缓漂向远方。",
  explore:"船上没有行李，也没有关于目的地的指引。\n只有一张地图、一支铅笔，以及一封似乎在等待你的信。",
  map:"地图上什么也没有。\n或许，有些地方本就不需要提前被标记。",
  pencil:"一支看起来被使用过的铅笔。\n接下来的故事，或许可以由你自己书写。",
  envelope:"信封上没有寄件人的名字，也没有收件地址。\n但你隐约觉得，它是写给你的。",
  sight:"不知过了多久，海的尽头出现了一抹绿色。\n原来，这段没有航线的旅程，也有一个可以停靠的地方。",
  harbor:"小船靠岸了。\n欢迎你，旅人。"
};

// The map calls tick from its existing frame loop. No scene timers outlive a visit.
function createSeaPrologue(graphics, finish, audio){
  const $=id=>document.getElementById(id);
  const panel=$('prologue'),next=$('voyage-next'),back=$('put-back'),letter=$('voyage-letter');
  const title=$('voyage-title'),pins=$('object-pins'),lines=$('voyage-lines'),world=$('world');
  const labels=[...pins.querySelectorAll('button')];
  const T=THREE,vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
  const props=graphics?buildVoyageProps(graphics.scene):null;
  const cam=new T.PerspectiveCamera(48,1,.018,180);
  const fog=new T.Fog('#d7e7df',7,20),ray=new T.Raycaster();
  const eye=vec(),target=vec(),startEye=vec(),startTarget=vec(),boatStart=vec(),point=vec(),origin=vec();
  const desiredEye=vec(),desiredTarget=vec(),offset=vec(),projected=vec();
  const savedFog=graphics?.scene.fog;
  let stage='',elapsed=0,ambient=0,selected='',running=false,less=false,read=false,shown=false;
  let staticFrame='';
  if(props)props.root.visible=false;
  function command(text){
    if(next.textContent!==text)next.textContent=text;
    next.hidden=!text;
  }
  function updateText(){
    lines.textContent=voyageLines[selected||stage]||'';
    if(stage==='harbor'&&!shown)lines.textContent='';
    pins.hidden=stage!=='explore'||!!selected;
    back.hidden=stage!=='explore'||!selected;
    command(({wake:'看看四周',explore:selected==='envelope'?'拆开信件':'',sight:'驶向港口',harbor:shown?'登岛':'靠近码头',letter:!read?'阅读来信':'',reveal:''})[stage]||'');
  }
  function setStage(name){
    const closing=stage==='letter'&&name==='sight'&&read&&!less;
    if(graphics)graphics.island.visible=['sight','harbor','reveal'].includes(name);
    audio.stage(name);
    stage=name;elapsed=0;shown=false;selected='';read=false;
    startEye.copy(eye);startTarget.copy(target);
    if(props)boatStart.copy(props.boat.position);
    panel.dataset.stage=name;letter.classList.toggle('closing',closing);letter.hidden=!closing;
    title.hidden=name!=='reveal';
    if(!title.hidden)title.style.opacity='0';
    if(name==='letter')audio.cue('paper');
    if(name==='explore')audio.cue('timber');
    updateText();
    if(name==='explore')labels[0].focus({preventScroll:true});
    else if(!next.hidden)next.focus({preventScroll:true});
    else panel.querySelector('h2').focus({preventScroll:true});
  }
  function choose(id){
    if(stage!=='explore')return;
    selected=id;
    if(id==='map'||id==='envelope')audio.cue('paper');
    updateText();
    (id==='envelope'?next:back).focus({preventScroll:true});
  }
  labels.forEach(b=>b.onclick=()=>choose(b.dataset.item));
  back.onclick=()=>{const old=selected;selected='';updateText();labels.find(x=>x.dataset.item===old)?.focus();};
  function showLetter(){
    read=true;letter.hidden=false;letter.scrollTop=0;updateText();letter.focus({preventScroll:true});
  }
  next.onclick=()=>{
    if(stage==='wake')setStage('explore');
    else if(stage==='explore'&&selected==='envelope')setStage('letter');
    else if(stage==='letter')showLetter();
    else if(stage==='sight')setStage('harbor');
    else if(stage==='harbor'){if(shown){if(islandTraveler.current)setStage('reveal');else finish();}else elapsed=Math.max(elapsed,8.65);}
  };
  $('look-ahead').onclick=()=>setStage('sight');
  $('voyage-skip').onclick=finish;
  function hit(event){
    if(!running||stage!=='explore'||selected||!props)return;
    ray.setFromCamera({x:2*event.clientX/world.clientWidth-1,y:1-2*event.clientY/world.clientHeight},cam);
    const hits=ray.intersectObjects(Object.values(props.items).map(i=>i.group),true);
    if(hits.length)for(const [key,{group}] of Object.entries(props.items)){
      let p=hits[0].object;while(p){if(p===group){choose(key);return;}p=p.parent;}
    }
  }
  $('ocean').addEventListener('click',hit);
  function start(reduced,reveal=false){
    running=true;less=reduced;ambient=0;staticFrame='';origin.set(-7.8,0,44);eye.copy(origin).add(vec(3.3,1.65,5.5));
    target.copy(origin).add(vec(0,.18,0));
    if(props){
      props.root.visible=true;props.boat.position.copy(origin);
      graphics.scene.fog=fog;
      for(const item of Object.values(props.items)){item.group.position.copy(item.rest);item.group.scale.setScalar(1);item.lift=0;}
      props.flap.rotation.x=0;props.paper.position.set(0,0,0);props.paper.scale.setScalar(1);
    }
    panel.hidden=false;
    if(reveal){
      eye.set(-3.18,1.47,5.96);target.set(-3.76,1.36,2.54);
      if(props)props.boat.position.set(-3.65,.035,7.31);
    }
    setStage(reveal?'reveal':'wake');
  }
  function stop(){
    running=false;panel.hidden=true;letter.hidden=true;title.hidden=true;
    if(props){graphics.island.visible=true;props.root.visible=false;graphics.scene.fog=savedFog;graphics.sea.voyage.value=0;}
  }
  function adjustItems(dt){
    for(const [key,item] of Object.entries(props.items)){
      const lifted=selected===key||stage==='letter'&&key==='envelope';
      const mix=less?1:1-Math.exp(-dt*4);
      item.lift=T.MathUtils.lerp(item.lift,lifted?1:0,mix);
      const u=item.lift;
      item.group.position.copy(item.rest);
      item.group.position.x*=1-u;
      item.group.position.y+=.24*u;
      item.group.position.z=T.MathUtils.lerp(item.rest.z,-.11,u);
      item.group.rotation.set(.26*u,item.yaw*(1-u),0);
      item.group.scale.setScalar(1+.52*u);
    }
    const fold=props.items.map.lift;
    props.folds.forEach((p,i)=>{p.rotation.z=(i-1)*.30*(1-fold);p.position.y=Math.abs(i-1)*.014*(1-fold);});
    const opening=stage==='letter'?(less||read?3:elapsed):0;
    props.flap.rotation.x=2.75*ease((opening-.22)/.85);
    props.paper.position.set(0,.007+.07*ease((opening-1)/.9),-.20*ease((opening-1)/1.1));
    props.paper.scale.z=1+.62*ease((opening-1.7)/.7);
  }
  function tick(dt,reduced){
    less=reduced;elapsed+=dt;if(!less)ambient+=dt;
    const timed=(duration)=>less?1:ease(elapsed/duration);
    if(stage==='letter'&&!read&&(elapsed>=2.8||less))showLetter();
    if(stage==='sight'&&elapsed>.55){letter.hidden=true;letter.classList.remove('closing');}
    if(stage==='sight'&&elapsed>11)setStage('harbor');
    if(stage==='harbor'&&!shown&&(elapsed>9||less)){shown=true;updateText();audio.cue('dock');next.focus({preventScroll:true});}
    if(stage==='reveal'){
      const t=less?elapsed*3:elapsed;
      panel.style.setProperty('--handoff',String(.78*ease((t-7.5)/.8)));
      title.style.opacity=String(ease((t-3.5)/1.1)*(1-ease((t-7)/1.1)));
      title.querySelector('p').style.opacity=String(ease((t-3.9)/1.2));
      title.querySelector('small').style.opacity=String(ease((t-4.3)/1.2));
      if(t>8.3){finish();return;}
    }
    if(!props)return;
    const {boat,sky}=props,w=world.clientWidth,h=world.clientHeight;
    if(!w||!h)return;
    // Keep the reading and navigation clock alive without repainting a still scene.
    const still=less?[stage,selected,read,w,h].join('/'):null;
    if(still&&still===staticFrame)return;
    staticFrame=still;
    const aspect=w/h,wide=Math.max(1.17,1.15/aspect);
    let near=7,far=20,blend=1,projection=0;
    if(stage==='sight'||stage==='harbor'){
      const docking=stage==='harbor',u=timed(docking?9:11);
      boat.position.lerpVectors(boatStart,point.set(docking?-3.65:-5.1,0,docking?7.31:22),u);
      boat.position.x+=.30*Math.sin(Math.PI*u);
    }
    boat.position.y=.035+.018*Math.sin(ambient*.66);
    boat.rotation.set(.007*Math.sin(ambient*.49),0,.014*Math.sin(ambient*.53));
    desiredEye.copy(boat.position);desiredTarget.copy(boat.position);
    if(stage==='wake'){
      desiredEye.add(offset.set(.02,.77,.71));desiredTarget.add(offset.set(0,.37,-1.75));
      blend=timed(7.5);
    }else if(stage==='explore'||stage==='letter'){
      desiredTarget.add(offset.set(0,.28,-.095));
      desiredEye.copy(desiredTarget).add(offset.set(.012,.90,.63).multiplyScalar(wide));
      blend=timed(1.6);
    }else if(stage==='sight'){
      desiredEye.add(offset.set(0,.69,.57));desiredTarget.set(-1.7,1.66,1.7);
      near=7+6*timed(6);far=20+40*timed(9);blend=timed(3.3);
    }else if(stage==='harbor'){
      desiredEye.add(offset.set(0,.70,.60));desiredTarget.set(-3.76,1.36,2.54);
      near=13;far=60;blend=timed(2.8);
      const step=less?1:ease((elapsed-7.5)/1.5);
      desiredEye.lerp(point.set(-3.18,1.47,5.96),step);
    }else{
      near=13+17*timed(6);far=60;
      desiredEye.copy(graphics.overviewCamera.position);
      desiredTarget.set(0,2.78,0);
      blend=timed(6.5);projection=blend;
    }
    eye.lerpVectors(startEye,desiredEye,blend);target.lerpVectors(startTarget,desiredTarget,blend);
    const harborFov=Math.max(55,T.MathUtils.radToDeg(2*Math.atan(.51/aspect)));
    cam.aspect=aspect;cam.fov=stage==='harbor'?48+(harborFov-48)*timed(7):stage==='reveal'?harborFov+(48-harborFov)*blend:48;cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    // Both projections agree at the focus distance; the final frame is the map projection.
    if(projection>0){
      const p=cam.projectionMatrix.elements,o=graphics.overviewCamera.projectionMatrix.elements;
      const distance=eye.distanceTo(target);
      for(let i=0;i<16;i++)p[i]=T.MathUtils.lerp(p[i]/distance,o[i],projection);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    }
    fog.near=near;fog.far=far;
    graphics.sea.voyage.value=1-projection;
    sky.visible=projection<.999;sky.position.copy(eye);sky.material.uniforms.clock.value=ambient;
    sky.material.uniforms.fade.value=1-projection;
    adjustItems(dt);
    if(!pins.hidden){
      boat.updateMatrixWorld(true);
      labels.forEach(button=>{
        const group=props.items[button.dataset.item].group;
        group.getWorldPosition(projected).project(cam);
        button.style.left=(projected.x+1)*w*.5+'px';
        button.style.top=(1-projected.y)*h*.5+4+'px';
      });
    }
    graphics.renderer.render(graphics.scene,cam);
  }
  return {start,stop,tick};
}

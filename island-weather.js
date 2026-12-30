"use strict";

// Both water surfaces use the same expanding rings in world coordinates.
const islandRainRings = `
float rainRing(vec2 p,float t){
  vec2 cell=floor(p);
  float seed=fract(sin(dot(cell,vec2(21.17,97.13)))*1568.343);
  vec2 centre=.28+.44*vec2(seed,fract(seed*19.31));
  float age=fract(t*.91+seed*7.);
  float d=length(fract(p)-centre);
  float band=abs(d-(.025+age*.32));
  return (1.-smoothstep(.011,.038,band))*(1.-age)*smoothstep(.0,.10,age);
}`;

function weatherSurfaces(scene, uniforms) {
  const seen=new Set();
  scene.traverse(object=>{
    const material=object.material;
    if(!material?.isMeshStandardMaterial||material.transparent||seen.has(material))return;
    seen.add(material);
    const water=material.userData.river===true;
    const original=material.onBeforeCompile.bind(material);
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+(water?'/rain-rings':'/snow-wet');
    material.onBeforeCompile=shader=>{
      original(shader);
      Object.assign(shader.uniforms,uniforms);
      const varying='varying vec3 wxPosition; varying float wxUp;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 wxP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wxP=instanceMatrix*wxP;
        #endif
        wxPosition=(modelMatrix*wxP).xyz;
        wxUp=inverseTransformDirection(normalize(transformedNormal),viewMatrix).y;`);
      shader.fragmentShader=varying+'uniform float wxRain,wxSnow,wxTime;\n'+(water?islandRainRings+'\n':'')+shader.fragmentShader;
      if(water){
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(wxRain>.001){diffuseColor.rgb+=vec3(.13,.19,.20)*wxRain*abs(wxUp)*rainRing(wxPosition.xz*2.9,wxTime);}
          diffuseColor.rgb*=1.-.16*wxRain;`);
      }else{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(wxRain+wxSnow>.001){
            float mottling=sin(wxPosition.x*6.+wxPosition.z*3.)*.08+sin(wxPosition.z*9.-wxPosition.y*3.)*.045;
            float facing=smoothstep(.21,.85,wxUp+mottling);
            float coast=smoothstep(.10,.76,wxPosition.y);
            float cover=facing*mix(.27,.94,coast)*wxSnow;
            float luma=dot(diffuseColor.rgb,vec3(.22,.68,.10));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(luma),wxSnow*.23);
            diffuseColor.rgb*=1.-wxRain*(.09+.13*facing);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.90,.92)*(1.+mottling*.2),cover);
          }`).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,max(.42,roughnessFactor*.63),wxRain*smoothstep(-.05,.9,wxUp));`);
      }
    };
    material.needsUpdate=true;
  });
}

function precipitation(scene, snow, count, uniforms, renderer) {
  const T=THREE, positions=[], tips=[];
  for(let i=0;i<count;i++){
    const start=[Math.random()*34-17,Math.random()*13,Math.random()*32-16];
    positions.push(...start);tips.push(0);
    if(!snow){positions.push(...start);tips.push(1);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("tip",new T.Float32BufferAttribute(tips,1));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock:uniforms.wxTime,amount:snow?uniforms.wxSnow:uniforms.wxRain,pixelRatio:{value:renderer.getPixelRatio()}},
    vertexShader:`attribute float tip;uniform float clock,pixelRatio;varying float strength;
      void main(){
        float seed=fract(sin(position.x*4.32+position.z)*734.2);
        vec3 p=position;
        ${snow?`p.y=mod(p.y-clock*(.38+seed*.34),13.);
          p.x+=.42*sin(clock*.64+seed*29.)+.24*sin(p.y*.9);
          p.z+=.34*cos(clock*.45+seed*18.);`:`p.y=mod(p.y-clock*(4.3+seed*1.7),13.);
          float drift=.105+.032*sin(clock*.38);
          p.x+=(13.-p.y)*drift-tip*.027;p.y+=tip*(.14+.09*seed);`}
        vec4 mv=modelViewMatrix*vec4(p,1.);
        strength=(.53+.47*seed)*smoothstep(.04,.65,p.y)*(1.-smoothstep(10.,13.,p.y));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=pixelRatio*clamp((3.5+2.3*seed)*projectionMatrix[1][1]*8.*clamp(30./max(12.,-mv.z),.7,1.8),1.4,6.5);
      }`,
    fragmentShader:`uniform float amount;varying float strength;
      void main(){float alpha=amount*strength*${snow?'.88*(1.-smoothstep(.24,.50,length(gl_PointCoord-.5)))':'.46'};
        gl_FragColor=vec4(${snow?'vec3(.92,.97,1.)':'vec3(.77,.88,.91)'},alpha);
      }`
  });
  const object=snow?new T.Points(geometry,material):new T.LineSegments(geometry,material);
  object.frustumCulled=false;object.visible=false;object.renderOrder=4;scene.add(object);
  return object;
}

function makeMist(scene,small){
  const T=THREE, size=96, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/(size-1)*2-1,v=y/(size-1)*2-1,i=(y*size+x)*4;
    const envelope=Math.max(0,1-u*u-v*v);
    const curl=.74+.13*Math.sin(6*u+2*v)+.11*Math.cos(7*v-3*u);
    pixels[i]=pixels[i+1]=pixels[i+2]=255;pixels[i+3]=Math.round(255*envelope**2*curl);
  }
  const map=new T.DataTexture(pixels,size,size);map.needsUpdate=true;map.magFilter=map.minFilter=T.LinearFilter;
  const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:true});
  const spots=[[-4.7,2,-.2,5,1.7],[3.6,3.7,-3.0,6,1.9],[.4,1.2,1.6,6,1.4],[-5.2,.7,4.1,6,1.4],[5.8,1,3.2,7,1.5],[-1.4,1.2,-4.3,7,2],[2.1,2,-1,4,1.2]];
  const layers=spots.slice(0,small?5:spots.length).map(([x,y,z,w,h])=>{
    const sprite=new T.Sprite(material);sprite.scale.set(w,h,1);sprite.visible=false;scene.add(sprite);
    return {sprite,x,y,z};
  });
  return function update(weight,time,color){
    material.color.copy(color);material.opacity=weight*.43;
    layers.forEach(({sprite,x,y,z},i)=>{
      sprite.visible=weight>.001;
      if(sprite.visible)sprite.position.set(x+.77*Math.sin(time*.095+i),y+.11*Math.sin(time*.16+i),z+.25*Math.cos(time*.13+i));
    });
  };
}

function createIslandWeather(scene,model,sea,sky,sun,renderer,themes) {
  const T=THREE;
  const weights=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();
  const vectors={clear:[0,0,0],rain:[1,0,0],mist:[0,1,0],snow:[0,0,1]};
  const uniforms={wxRain:{value:0},wxSnow:{value:0},wxTime:{value:0}};
  weatherSurfaces(scene,uniforms);
  const small=matchMedia('(max-width:720px), (pointer:coarse)').matches;
  const rain=precipitation(scene,false,small?620:1250,uniforms,renderer);
  const snow=precipitation(scene,true,small?480:960,uniforms,renderer);
  const mist=makeMist(scene,small);
  const palette=values=>values.map(value=>new T.Color(value));
  const skies=palette(['#98b6bc','#b7c9ca','#c6dbe9']);
  const oceans=palette(['#487b90','#789ea7','#6d9bb7']);
  const shallows=palette(['#81aeb1','#a2bfc0','#a2cbd6']);
  const tint=new T.Color(),base=new T.Color();
  const fog=new T.Fog(0,30,60);scene.fog=fog;
  let since=-Infinity,previousMode="",needsLight=true;
  weights.fromArray(vectors[islandWeather.current]);to.copy(weights);from.copy(weights);
  function interpolate(now){
    const u=Math.min(1,Math.max(0,(now-since)/2500));
    weights.lerpVectors(from,to,u*u*(3-2*u));
    return u<1;
  }
  islandWeather.subscribe(id=>{
    const now=performance.now();interpolate(now);from.copy(weights);to.fromArray(vectors[id]);since=now;needsLight=true;
  });
  function blend(output,original,variants,nightScale){
    const clear=1-weights.x-weights.y-weights.z;
    output.copy(base.set(original)).multiplyScalar(Math.max(0,clear));
    for(let i=0;i<3;i++)output.add(tint.copy(variants[i]).multiplyScalar(weights.getComponent(i)*nightScale));
  }
  let lastCinematic=false;
  function update(now,time,mode,cinematic=false){
    const changing=interpolate(now);
    if(cinematic)weights.set(0,0,0);
    const refresh=needsLight||changing||mode!==previousMode||cinematic!==lastCinematic;
    lastCinematic=cinematic;
    needsLight=changing;previousMode=mode;
    const wet=weights.x,haze=weights.y,winter=weights.z,night=mode==='night';
    uniforms.wxTime.value=time;
    if(refresh){
      const [background,water,gold,fill,key]=themes[mode],scale=night?.37:mode==='sunset'?.85:1;
      blend(fog.color,background,skies,scale);renderer.setClearColor(fog.color);
      blend(sea.deep.value,water,oceans,scale);
      blend(sea.shoal.value,night?'#699cb3':mode==='sunset'?'#95c9c4':'#90d2d1',shallows,scale);
      fog.near=30-5*wet-14*haze-3*winter;fog.far=60-9*wet-22*haze-7*winter;
      sea.mist.value=haze;sea.mistColor.value.copy(fog.color);
      sea.rain.value=wet;uniforms.wxRain.value=wet;uniforms.wxSnow.value=winter;
      sky.color.set(night?'#b4c8ef':'#f5f6eb').lerp(tint.set('#c8dce8'),.44*wet+.35*haze+.41*winter);
      sky.groundColor.set(night?'#7686aa':'#bcc9ba');
      sun.color.set(gold).lerp(tint.set('#d6e6ec'),.52*wet+.36*haze+.39*winter);
      sun.intensity=key*(1-.56*wet-.72*haze-.22*winter);
      sky.intensity=fill*(1+.14*wet+.21*haze+.08*winter);
      model.setWindowLight(night?1:.66*wet+.46*haze+.92*winter);
      rain.visible=wet>.001;snow.visible=winter>.001;
    }
    mist(haze,time,fog.color);
    return refresh;
  }
  function setDensity(ratio){
    for(const object of [rain,snow]){
      const count=object.geometry.attributes.position.count;
      object.geometry.setDrawRange(0,2*Math.floor(count*ratio/2));
      object.material.uniforms.pixelRatio.value=renderer.getPixelRatio();
    }
  }
  return {update,setDensity};
}

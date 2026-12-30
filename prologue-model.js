"use strict";

// The close-up boat has an open interior. Its painted strakes echo the harbor dinghy.
function buildVoyageProps(scene) {
  const T=THREE, root=new T.Group(), boat=new T.Group();
  root.add(boat);scene.add(root);
  const surfaces=new Map();
  function mesh(parent,geometry,color,x=0,y=0,z=0){
    if(!surfaces.has(color))surfaces.set(color,islandSurface(color));
    const part=new T.Mesh(geometry,surfaces.get(color));
    part.position.set(x,y,z);parent.add(part);return part;
  }
  function plank(parent,color,w,h,d,x,y,z){
    return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  function strip(parent,points,indices,color){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();
    return mesh(parent,g,color);
  }
  function hullPoint(t,side,level){
    const curve=Math.max(.001,Math.sin(Math.PI*t));
    return [side*(.22+.39*level)*Math.pow(curve,.72),-.11+level*.46+.13*Math.pow(1-curve,2),1.3-2.6*t];
  }
  const hullColors=['#a05646','#c36d53','#e2b586','#eee2c3'];
  for(const side of [-1,1]){
    const levels=[0,.34,.68,.91,1];
    levels.slice(0,-1).forEach((level,row)=>{
      const points=[],indices=[];
      for(let i=0;i<=32;i++){
        points.push(...hullPoint(i/32,side,level),...hullPoint(i/32,side,levels[row+1]));
        if(i){const j=i*2;indices.push(j-2,j-1,j,j-1,j+1,j);}
      }
      strip(boat,points,indices,hullColors[row]);
    });
    const rail=new T.CatmullRomCurve3(Array.from({length:33},(_,i)=>new T.Vector3(...hullPoint(i/32,side,1))));
    mesh(boat,new T.TubeGeometry(rail,36,.023,7,false),'#c79665');
  }
  // Close the keel below the removable floorboards and cap both ends of the hull.
  const bottom=[],bottomIndex=[];
  for(let i=0;i<=32;i++){
    bottom.push(...hullPoint(i/32,-1,0),...hullPoint(i/32,1,0));
    if(i){const j=i*2;bottomIndex.push(j-2,j,j-1,j-1,j,j+1);}
  }
  strip(boat,bottom,bottomIndex,'#90684c');
  for(const end of [-1,1]){
    const stem=mesh(boat,new T.CylinderGeometry(.031,.019,.51,8),'#b8895b',0,.23,end*1.29);
    stem.rotation.x=end*.035;
  }
  for(let i=0;i<21;i++){
    const t=(i+.5)/21,wide=1.80*Math.min(hullPoint(i/21,1,.42)[0],hullPoint((i+1)/21,1,.42)[0]);
    plank(boat,['#b98c62','#c3996b','#bb9165'][i%3],wide,.048,.119,0,.102,1.3-2.6*t);
  }
  // Curved timber grain is shared by the seats and floor planks.
  for(const tint of ['#b98c62','#c3996b','#bb9165']){
    const wood=surfaces.get(tint),original=wood.onBeforeCompile;
    wood.onBeforeCompile=shader=>{
      original(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float grainLine=sin(390.*grainPoint.z+2.*sin(7.*grainPoint.x+grainPoint.z*19.));
        diffuseColor.rgb*=.966+.038*grainLine;`);
    };
    wood.customProgramCacheKey=()=>'voyage-wood';
  }
  for(const z of [-.77,.72])plank(boat,'#a67a54',.77,.058,.145,0,.272,z);
  // A pale work board gives all three small objects a legible backdrop.
  for(let i=0;i<4;i++)plank(boat,i%2?'#d5b38a':'#dabb93',.9,.045,.14,0,.247,-.28+i*.145);

  const items={};
  function item(id,x,z,yaw){
    const group=new T.Group();group.position.set(x,.285,z);group.rotation.y=yaw;boat.add(group);
    items[id]={group,rest:group.position.clone(),yaw};return group;
  }
  const map=item('map',-.235,-.18,-.19);
  const folds=[];
  for(let i=0;i<3;i++){
    const fold=new T.Group();fold.position.x=(i-1)*.107;map.add(fold);folds.push(fold);
    plank(fold,['#eceddf','#e0e6d8','#f3f0df'][i],.11,.007,.255,0,0,0);
  }
  const pencil=item('pencil',-.055,.145,-.10);
  function pencilPiece(geometry,color,x){
    const part=mesh(pencil,geometry,color,x,.013,0);part.rotation.z=-Math.PI/2;
  }
  pencilPiece(new T.CylinderGeometry(.014,.014,.254,6),'#d5a345',0);
  pencilPiece(new T.CylinderGeometry(.004,.014,.042,6),'#ddb995',.148);
  pencilPiece(new T.ConeGeometry(.004,.014,6),'#39464a',.176);
  pencilPiece(new T.CylinderGeometry(.015,.015,.029,8),'#859d99',-.14);
  pencilPiece(new T.CylinderGeometry(.013,.013,.026,8),'#ca8d7e',-.167);

  const envelope=item('envelope',.235,-.10,.12);
  plank(envelope,'#eae1cb',.32,.013,.215,0,0,0);
  const paper=new T.Group();envelope.add(paper);
  plank(paper,'#f9f7eb',.29,.004,.196,0,0,0);
  const triangle=(parent,p,color)=>strip(parent,p,[0,1,2],color);
  triangle(envelope,[-.16,.011,-.106,-.16,.011,.106,.045,.011,.085],'#eee9d9');
  triangle(envelope,[.16,.012,-.106,.16,.012,.106,-.045,.012,.085],'#e2dbc7');
  triangle(envelope,[-.16,.014,.107,.16,.014,.107,0,.014,-.017],'#f5eddd');
  const flap=new T.Group();flap.position.set(0,.018,-.107);envelope.add(flap);
  triangle(flap,[-.16,0,0,.16,0,0,0,0,.145],'#f5f0de');
  mesh(flap,new T.CylinderGeometry(.022,.023,.004,12),'#b9745c',0,.003,.111);
  const seal=mesh(flap,new T.TorusGeometry(.013,.0015,4,16),'#d89977',0,.0055,.111);
  seal.rotation.x=Math.PI/2;

  // Sky gradients and broad banks of clouds are drawn once per pixel, with no particle system.
  const sky=new T.Mesh(new T.SphereGeometry(95,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},fade:{value:1}},
    vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 direction;uniform float clock,fade;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
      void main(){vec3 d=normalize(direction);float h=max(0.,d.y);
      vec3 col=mix(vec3(.70,.85,.83),vec3(.21,.53,.70), smoothstep(0.,.56,h));
      vec2 uv=d.xz/max(.06,h+.065)*1.8+vec2(clock*.008,0.);
      float n=noise(uv)*.60+noise(uv*2.26)*.27+noise(uv*4.1)*.13;
      float cloud=smoothstep(.49,.69,n)*smoothstep(.015,.14,h)*(1.-smoothstep(.28,.72,h));
      col=mix(col,vec3(.92,.94,.88),cloud*.82);
      float sun=max(0.,dot(d,normalize(vec3(-.43,.23,-1.))));
      col+=vec3(.25,.18,.095)*pow(sun,45.)+vec3(.55,.43,.24)*smoothstep(.9986,.9994,sun);
      gl_FragColor=vec4(mix(vec3(.57,.75,.70),col,fade),1.);
      #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-5;root.add(sky);
  return {root,boat,items,folds,flap,paper,sky};
}

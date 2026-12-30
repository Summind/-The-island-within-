"use strict";

function islandSurface(color,finish='paper'){
  const material=new THREE.MeshStandardMaterial({color,roughness:.97,side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPoint=position;');
    const shingles=finish==='tile'?`
      float row=floor(grainPoint.z*8.);
      vec2 cell=fract(vec2((grainPoint.x+grainPoint.y*.41)*8.+mod(row,2.)*.5,grainPoint.z*8.));
      diffuseColor.rgb*= .92+.08*smoothstep(.035,.11,min(cell.x,cell.y));
    `:'';
    shader.fragmentShader='varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grain=fract(sin(dot(floor(grainPoint*125.),vec3(16.91,47.12,71.3)))*14273.37);
      diffuseColor.rgb *= .966 + .068 * grain;
      ${shingles}`);
  };
  material.customProgramCacheKey=()=>finish;
  return material;
}

function forestGeometries(){
  const T=THREE;
  // Soft scalloped conifer skirts, with staggered whorls.
  const twig=new T.LatheGeometry([[.04,-.48],[.66,-.39],[.92,-.31],[.91,-.25],[.51,.03],[.22,.27],[.006,.53]].map(([x,y])=>new T.Vector2(x,y)),13);
  const coords=twig.attributes.position;
  for(let i=0;i<coords.count;i++){
    const a=Math.atan2(coords.getX(i),coords.getZ(i)),r=1+.08*Math.sin(5*a)+.05*Math.cos(3*a);
    coords.setXYZ(i,coords.getX(i)*r,coords.getY(i)+.028*Math.sin(4*a),coords.getZ(i)*r);
  }
  twig.computeVertexNormals();
  const verts=[];
  for(let arm=0;arm<5;arm++){
    const a=arm*2.40;
    const point=(u,d)=>[Math.cos(a)*u-Math.sin(a)*d,.8*Math.sin(u*2.0)+.1*u,Math.sin(a)*u+Math.cos(a)*d];
    for(let j=1;j<=8;j++)for(const side of [-1,1]){
      const u=j*.1,leaf=side*.19*Math.sin(u*3.1);
      verts.push(...point(u,0),...point(u+.10,leaf),...point(u+.14,leaf*.72));
    }
  }
  const fern=new T.BufferGeometry();fern.setAttribute('position',new T.Float32BufferAttribute(verts,3));fern.computeVertexNormals();
  const crown=new T.IcosahedronGeometry(1,3);
  const points=crown.attributes.position,tones=[];
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const folds=Math.sin(4.4*x+2.9*z)*Math.cos(4.2*y-2.1*z)+.45*Math.cos(6.8*z+1.2*x);
    const r=1+.112*folds;
    points.setXYZ(i,x*r+.045*y,y*r,z*r);
    const value=.88+.065*y+.042*folds;
    tones.push(value,value+.018,value-.012);
  }
  crown.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  return {pine:twig,fern,crown};
}

function makeIslandSea(scene,model){
  const T=THREE, size=192, field=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const d=model.shoreDistance((x/(size-1)-.5)*26,(y/(size-1)-.5)*26);
    const i=(y*size+x)*4;field[i]=Math.round(255*T.MathUtils.clamp((d+4)/6,0,1));field[i+3]=255;
  }
  const depth=new T.DataTexture(field,size,size);depth.magFilter=depth.minFilter=T.LinearFilter;depth.needsUpdate=true;
  const uniforms={voyage:{value:0},field:{value:depth},deep:{value:new T.Color()},shoal:{value:new T.Color()},clock:{value:0},rain:{value:0},mist:{value:0},mistColor:{value:new T.Color()}};
  const surface=new T.ShaderMaterial({uniforms,
    vertexShader:'varying float seaDepth; varying vec2 seaPos; void main(){vec4 p=modelMatrix*vec4(position,1.); seaPos=p.xz;seaDepth=-(viewMatrix*p).z;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`${islandRainRings}
uniform float voyage,rain,mist; uniform vec3 mistColor; varying float seaDepth; uniform sampler2D field; uniform vec3 deep,shoal; uniform float clock; varying vec2 seaPos;
      void main(){vec2 uv=seaPos/26.+.5;float dist=texture2D(field,clamp(uv,0.,1.)).r*6.-4.;
      float shallow=smoothstep(-3.7,.22,dist);
      float tide=sin(clock*.49)*.082;
      float wave=sin(seaPos.x*3.2+sin(seaPos.y*2.1-clock*.24)*1.6+seaPos.y*4.-clock*.59);
      vec3 col=mix(deep,shoal,shallow*.88+.05*sin(seaPos.y*.31));
      col+=.010*smoothstep(.94,1.,wave);
      float foam=(1.-smoothstep(.025,.11,abs(dist+.20+tide)))*shallow;
      col=mix(col,shoal*1.18,foam*.54);
      if(rain>.001)col+=rain*.18*rainRing(seaPos*2.9,clock)*vec3(.68,.85,.91);
      col=mix(col,mistColor,mist*smoothstep(17.,43.,seaDepth)*.88);
      if(voyage>.001){
        vec2 drift=seaPos*vec2(1.8,4.8);
        float swell=sin(drift.y+sin(drift.x*.64+clock*.23)*1.8-clock*.76);
        float ripple=sin(drift.x*2.6+drift.y*1.7-clock*.92);
        float streak=smoothstep(.79,.99,swell*.68+ripple*.32);
        float glow=exp(-abs(seaPos.x-cameraPosition.x+.36*seaDepth)*.25);
        col+=voyage*(.022*swell+streak*(.055+.27*glow))*vec3(.80,.93,.89);
        col=mix(col,vec3(.70,.85,.83),voyage*smoothstep(12.,67.,seaDepth)*.96);
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`});
  const sea=new T.Mesh(new T.PlaneGeometry(210,210),surface);sea.rotation.x=-Math.PI/2;scene.add(sea);
  return uniforms;
}

"use strict";

const islandTraveler=(()=>{
  const key="island.traveler.v1";
  const shared={hat:"pompom-red",shoes:"lace-boots-brown",accessories:[]};
  const looks={
    a:{label:"旅人 A",face:"traveler-a",hair:"white-short",top:"ochre-coat-knit",bottom:"navy-cuffed",dress:null,socks:null,bag:"brown-daypack"},
    b:{label:"旅人 B",face:"traveler-b",hair:"white-low-bun",top:"cream-knit",bottom:null,dress:"brick-pinafore",socks:"cream-socks",bag:"blanket-daypack"}
  };
  const listeners=new Set();
  const copy=value=>JSON.parse(JSON.stringify(value));
  const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("zh",{granularity:"grapheme"}):null;
  function validName(input){
    const name=typeof input==="string"?input.trim():"";
    if(!name||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name))return "";
    const length=segmenter?[...segmenter.segment(name)].length:Array.from(name).length;
    return length<=12?name:"";
  }
  function defaults(base){const {label,...slots}=looks[base];return copy({...shared,...slots});}
  function normalize(data){
    if(!data?.created||!Object.hasOwn(looks,data.baseId)||!validName(data.nickname))return null;
    return {version:1,created:true,baseId:data.baseId,nickname:data.nickname.trim(),appearance:{...defaults(data.baseId),...data.appearance}};
  }
  let profile=null;
  try{profile=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
  const assets=Object.fromEntries(Object.keys(looks).map(id=>[id,Object.freeze({
    full:'assets/travelers/'+id+'-full.webp',avatar:'assets/travelers/'+id+'-avatar.webp',label:looks[id].label
  })]));
  return Object.freeze({assets:Object.freeze(assets),validName,get current(){return copy(profile);},
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    save(baseId,nickname){
      const next=normalize({created:true,baseId,nickname,appearance:profile?.baseId===baseId?profile.appearance:undefined});
      if(!next)return false;
      profile=next;
      try{localStorage.setItem(key,JSON.stringify(profile));}catch{}
      for(const fn of listeners)fn(copy(profile));return true;
    }
  });
})();

function travelerInterface(onWelcomeDone,music){
  const $=id=>document.getElementById(id);
  const dialog=$('traveler-dialog'),form=$('traveler-form'),name=$('traveler-name'),submit=$('traveler-submit');
  let base='',editing=false,welcomeTimer=0;
  function badge(){
    const profile=islandTraveler.current;if(!profile)return;
    $('traveler-avatar').src=islandTraveler.assets[profile.baseId].avatar;
    $('traveler-greeting').textContent=profile.nickname;
  }
  badge();islandTraveler.subscribe(badge);
  function refresh(){
    for(const b of form.querySelectorAll('[data-base]'))b.setAttribute('aria-pressed',String(b.dataset.base===base));
    const nick=islandTraveler.validName(name.value);
    $('name-error').textContent=name.value&&!nick?'请填写 1—12 个可见字符。':'';
    submit.disabled=!base||!nick;
    submit.textContent=editing?'保存形象':base&&nick?'出发吧，'+nick+'！':'开启我的旅程';
  }
  function close(){clearTimeout(welcomeTimer);if(dialog.open)dialog.close();}
  function open(edit){
    close();editing=edit;const profile=edit?islandTraveler.current:null;
    base=profile?.baseId||'';name.value=profile?.nickname||'';
    dialog.classList.toggle('editing',edit);$('traveler-title').textContent=edit?'我的旅人':'旅人的身份';
    $('traveler-intro').hidden=edit;$('traveler-cancel').hidden=!edit;
    form.hidden=false;$('traveler-welcome').hidden=true;refresh();dialog.showModal();dialog.scrollTop=0;
    $('traveler-title').focus({preventScroll:true});
  }
  form.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{if(base!==b.dataset.base) music.cue(base?"switch":"select");base=b.dataset.base;refresh();});
  name.oninput=refresh;
  $('traveler-random').onclick=()=>{
    const options=['小海盐','拾光','山间风','眠眠','小岛来客','白云','阿木','海边的猫'].filter(n=>n!==name.value);
    music.cue("random");
    name.value=options[Math.floor(Math.random()*options.length)];refresh();
  };
  form.onsubmit=e=>{
    e.preventDefault();if(!islandTraveler.save(base,name.value))return;
    if(editing){close();return;}
    music.cue("confirm");music.scene("welcome");
    form.hidden=true;$('traveler-welcome').hidden=false;
    $('welcome-avatar').src=islandTraveler.assets[base].avatar;
    $('welcome-name').textContent='很高兴遇见你，'+islandTraveler.current.nickname+'。';
    welcomeTimer=setTimeout(onWelcomeDone,2200);
  };
  dialog.oncancel=e=>{if(!editing)e.preventDefault();};
  $('traveler-cancel').onclick=close;$('traveler-badge').onclick=()=>open(true);
  return {open,close};
}

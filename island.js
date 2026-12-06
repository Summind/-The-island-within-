"use strict";

const areas = {
  harbor: {
    name: "初见港口",
    description: "从小船上下来，码头旁有一间行李寄存处。你可以留下几样东西，或带着它们继续走。",
    alt: "树荫下的行李寄存处，门前是泊着小船的码头。",
    position: "center 57%",
    accent: "#9c6743",
  },
  forest: {
    name: "回忆森林",
    description: "树洞、旧木屋和石头旁藏着记忆碎片。把有共鸣的那几片带走，拼成一张属于自己的明信片。",
    alt: "森林里的大树上悬着照片，旅人坐在树下，远处有一座木屋。",
    position: "center 53%",
    accent: "#687443",
  },
  bridge: {
    name: "关系之桥",
    description: "河上有几座小岛。你可以调整它们的距离，建一座桥，乘船往来，也可以留出一点空间。",
    alt: "几座小岛分布在河上，有的由桥相连，岸边停着小船。",
    position: "center 50%",
    accent: "#51768a",
  },
  shore: {
    name: "情绪海岸",
    description: "海浪带来颜色各异的海玻璃。摆成你喜欢的样子，再决定把作品留在沙滩上，还是让潮水带走。",
    alt: "红帽旅人在沙滩上摆放各色海玻璃，浪花涌向岸边。",
    position: "center 74%",
    accent: "#507e78",
  },
  lighthouse: {
    name: "未来灯塔",
    description: "在夜空里寻找对你有意义的星星，把它们连成自己的星座。灯塔的光可以留到你准备好的时候。",
    alt: "夜空下的灯塔立在山坡上，旅人面前有一箱发光的星星。",
    position: "center 38%",
    accent: "#655b81",
  },
  post: {
    name: "岛屿邮局",
    description: "桌上摆着旅途中留下的东西。挑几样做一张明信片，为岛屿取个名字，也可以再多待一会儿。",
    alt: "窗前的邮局里摆着记忆碎片、海玻璃和星星，旅人正在做明信片。",
    position: "center 57%",
    accent: "#a36b42",
  },
};

const entrance=document.querySelector("#entrance");
const map=document.querySelector("#map");
const world=document.querySelector("#world");
const place=document.querySelector("#place");
const score=document.querySelector("#score");
const musicSwitch=document.querySelector("#music-switch");
const markers={};
let view, lastPlace, musicWanted=true;
score.volume=.40;
const unlockAmbience=createIslandAmbience(score);

function updateMusicButton(){
  musicSwitch.textContent=score.paused?"开启音乐":"关闭音乐";
  musicSwitch.setAttribute("aria-pressed",String(!score.paused));
}
function playMusic(gesture=false){
  if(musicWanted&&!document.hidden){
    if(gesture)unlockAmbience();
    score.play().catch(updateMusicButton);
  }
}
score.addEventListener("play",updateMusicButton);
score.addEventListener("pause",updateMusicButton);
document.querySelector(".start-link").addEventListener("click",()=>playMusic(true));
musicSwitch.onclick=()=>{
  musicWanted=score.paused;
  if(musicWanted)playMusic(true);else score.pause();
};
for(const [key,area] of Object.entries(areas)){
  const button=document.createElement("a");
  button.href="#place/"+key;button.className="marker";button.dataset.area=key;
  const label=document.createElement("span");label.textContent=area.name;button.append(label);
  const line=document.createElement("i");line.className="leader";line.setAttribute("aria-hidden","true");
  const pins=document.querySelector("#pins");pins.prepend(line);pins.append(button);
  markers[key]={button,line};
}
function navigate(focus){
  const route=location.hash;
  const placeKey=route.startsWith("#place/")?route.slice(7):"";
  const area=Object.hasOwn(areas,placeKey)?areas[placeKey]:null;
  const atMap=route==="#map";
  entrance.hidden=Boolean(atMap||area);map.hidden=!entrance.hidden;
  world.hidden=!atMap;place.hidden=!area;
  if(atMap){
    if(!view)view=createIslandView(world,markers);
    view.start();playMusic();
  }else{
    view?.stop();score.pause();
    if(!area)score.currentTime=0;
  }
  if(area){
    const image=document.querySelector("#area-image");
    image.src="assets/"+placeKey+".webp";image.alt=area.alt;
    document.querySelector("#area-title").textContent=area.name;
    document.querySelector("#area-description").textContent=area.description;
    lastPlace=placeKey;
  }
  if(focus){
    const target=area?document.querySelector("#area-title"):atMap?(markers[lastPlace]?.button||document.querySelector("#map-title")):document.querySelector(".start-link");
    target.focus({preventScroll:true});window.scrollTo(0,0);
  }
  if(!entrance.hidden)lastPlace=null;
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)score.pause();else if(location.hash==="#map")playMusic();
});
window.addEventListener("hashchange",()=>navigate(true));
navigate(false);

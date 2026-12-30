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
const music=createSceneMusic();
const markers={};
let view,lastPlace,completed=false,wasVoyage=false,finishing=false;
const completionKey="island.prologue.completed.v1";
try{completed=localStorage.getItem(completionKey)==="yes";}catch{}
const begin=document.querySelector("#begin"),replay=document.querySelector("#replay");
function coverLinks(){
  begin.textContent=(completed||islandTraveler.current)?"返回岛屿":"开始旅程";
  begin.href=(completed||islandTraveler.current)?"#map":"#prologue";replay.hidden=!completed&&!islandTraveler.current;
}
coverLinks();
const identity=travelerInterface(()=>location.replace("#reveal"),music);
function finishVoyage(){
  if(finishing||!["#prologue","#reveal"].includes(location.hash))return;
  finishing=true;completed=true;coverLinks();
  try{localStorage.setItem(completionKey,"yes");}catch{}
  location.replace(islandTraveler.current?"#map":"#identity");
}
let departure=0;
for(const link of [begin,replay])link.addEventListener("click",e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(link.hash==="#prologue"&&entrance.animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    e.preventDefault();
    if(departure)return;
    departure=entrance.animate([{opacity:1},{opacity:0}],{duration:400,easing:"ease-in"});
    departure.finished.then(()=>{if(!entrance.hidden)location.hash="prologue";departure=0;},()=>{departure=0;});
  }
});
for(const [key,area] of Object.entries(areas)){
  const button=document.createElement("button");
  button.type="button";button.className="marker";button.dataset.area=key;
  const label=document.createElement("span");label.textContent=area.name;button.append(label);
  const line=document.createElement("i");line.className="leader";line.setAttribute("aria-hidden","true");
  const pins=document.querySelector("#pins");pins.prepend(line);pins.append(button);
  markers[key]={button,line};
}
const previews=attachLandmarkPreview(world,markers,areas);
function navigate(focus){
  previews.close();
  const route=location.hash;
  const placeKey=route.startsWith("#place/")?route.slice(7):"";
  const area=Object.hasOwn(areas,placeKey)?areas[placeKey]:null;
  const atMap=route==="#map";
  const reveal=route==="#reveal",creating=route==="#identity";
  if((atMap||area||reveal)&&!islandTraveler.current){location.replace("#identity");return;}
  if(creating&&islandTraveler.current){location.replace("#map");return;}
  identity.close();
  const voyage=route==="#prologue"||reveal,fromVoyage=wasVoyage&&atMap;
  view?.stop();
  entrance.hidden=Boolean(atMap||area||voyage);map.hidden=!entrance.hidden;
  world.hidden=!(atMap||voyage);place.hidden=!area;
  world.classList.toggle("sailing",voyage);
  world.classList.toggle("map-reveal",fromVoyage);
  const canvas=document.querySelector("#ocean");canvas.tabIndex=voyage?-1:0;
  music.scene(creating?"identity":reveal?"reveal":voyage?"prologue":atMap?"map":area?"place":"cover");
  if(atMap||voyage){
    if(!view)view=createIslandView(world,markers,finishVoyage,music,previews);
    view.start(voyage,fromVoyage,reveal);
  }
  if(area){
    const image=document.querySelector("#area-image");
    image.src="assets/"+placeKey+".webp";image.alt=area.alt;
    document.querySelector("#area-title").textContent=area.name;
    document.querySelector("#area-description").textContent=area.description;
    lastPlace=placeKey;
  }
  wasVoyage=voyage;finishing=false;
  if(creating){identity.open(false);return;}
  if(focus&&!voyage){
    const target=area?document.querySelector("#area-title"):atMap?(markers[lastPlace]?.button||document.querySelector("#map-title")):document.querySelector(".start-link");
    target.focus({preventScroll:true});window.scrollTo(0,0);
  }
  if(!entrance.hidden)lastPlace=null;
}
window.addEventListener("hashchange",()=>navigate(true));
navigate(false);

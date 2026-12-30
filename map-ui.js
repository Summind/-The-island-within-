"use strict";

(() => {
  const settings=document.querySelector("#settings-toggle");
  const help=document.querySelector("#help-toggle");
  const world=document.querySelector("#world");
  const panels=[settings,help];
  let hintTimer,seen=false;
  try {seen=localStorage.getItem("island.map.help.seen")==="yes";} catch {}
  function show(button,open) {
    const panel=document.getElementById(button.getAttribute("aria-controls"));
    panel.hidden=!open;
    button.setAttribute("aria-expanded",String(open));
    if(button===help) clearTimeout(hintTimer);
  }
  for(const button of panels) {
    button.onclick=()=>show(button,button.getAttribute("aria-expanded")==="false");
  }
  function dismissOutside(event) {
    for(const button of panels) {
      const panel=document.getElementById(button.getAttribute("aria-controls"));
      if(!panel.hidden && !button.contains(event.target) && !panel.contains(event.target)) show(button,false);
    }
  }
  document.addEventListener("click",dismissOutside);
  world.querySelector("canvas").addEventListener("pointerdown",dismissOutside);
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    for(const button of panels) if(button.getAttribute("aria-expanded")==="true"){
      show(button,false);button.focus();break;
    }
  });
  function enter(){
    for(const button of panels)show(button,false);
    if(location.hash!=="#map" || !islandTraveler.current || seen)return;
    seen=true;
    try {localStorage.setItem("island.map.help.seen","yes");} catch {}
    show(help,true);
    hintTimer=setTimeout(()=>show(help,false),4500);
  }
  function weather(id){world.dataset.weather=id;}
  islandWeather.subscribe(weather);weather(islandWeather.current);
  window.addEventListener("hashchange",enter);enter();
})();

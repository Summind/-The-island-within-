"use strict";

// One quiet noise bed, split into surf, running water, rain and wind bands.
function createIslandAmbience(score) {
  let context, master, suspendTimer;
  const levels = [];
  const mixes = {
    clear: [.065,.018,0,0], rain: [.045,.03,.19,.045],
    mist: [.023,.085,0,.063], snow: [.02,.012,0,.12]
  };
  function mix(id) {
    if (!context) return;
    levels.forEach((gain,i)=>gain.gain.setTargetAtTime(mixes[id][i],context.currentTime,.55));
  }
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context=new Audio();
      master=context.createGain();master.gain.value=0;master.connect(context.destination);
      const buffer=context.createBuffer(1,context.sampleRate*5,context.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const source=context.createBufferSource();source.buffer=buffer;source.loop=true;
      const bands=[[450,.34,.43],[1900,.64,.70],[3600,.48,.17],[760,.54,.31]];
      for(const [frequency,q,depth] of bands){
        const filter=context.createBiquadFilter();filter.type="bandpass";
        filter.frequency.value=frequency;filter.Q.value=q;
        const gain=context.createGain();gain.gain.value=0;levels.push(gain);
        const swell=context.createGain();swell.gain.value=1-depth;
        const lfo=context.createOscillator(),amount=context.createGain();
        lfo.frequency.value=.09+levels.length*.021;amount.gain.value=depth*.62;
        lfo.connect(amount).connect(swell.gain);lfo.start();
        source.connect(filter).connect(gain).connect(swell).connect(master);
      }
      // Tiny clustered taps give the rain a granular patter beneath the broad noise band.
      const patter=context.createBuffer(1,context.sampleRate*7,context.sampleRate);
      const drops=patter.getChannelData(0);
      for(let i=0;i<760;i++){
        const start=Math.floor(Math.random()*drops.length),length=Math.ceil(context.sampleRate*(.008+.026*Math.random()));
        const pitch=580+1100*Math.random(),gain=.1+Math.random()*.22;
        for(let n=0;n<length;n++){
          const u=n/length;
          drops[(start+n)%drops.length]+=gain*Math.sin(n/context.sampleRate*pitch*2*Math.PI)*Math.min(1,u*14)*Math.exp(-6*u);
        }
      }
      const droplets=context.createBufferSource();droplets.buffer=patter;droplets.loop=true;
      droplets.connect(levels[2]);droplets.start();
      source.start();mix(islandWeather.current);
    }
    if(context.state==="suspended")context.resume().catch(()=>{});
  }
  function sync(){
    if(!context)return;
    const audible=!score.paused&&!score.muted&&!document.hidden&&location.hash==="#map";
    clearTimeout(suspendTimer);
    if(audible && context.state==='suspended')context.resume().catch(()=>{});
    if(!audible)suspendTimer=setTimeout(()=>{
      if(score.paused||score.muted||document.hidden||location.hash!=="#map")context.suspend().catch(()=>{});
    },190);
    master.gain.setTargetAtTime(audible?score.volume:0,context.currentTime,audible?.18:.025);
  }
  islandWeather.subscribe(mix);
  for(const e of ["playing","play","pause","volumechange"])score.addEventListener(e,sync);
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("hashchange",sync);
  return unlock;
}

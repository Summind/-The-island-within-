"use strict";

function createIslandAmbience(context,destination,effects) {
  let noiseBuffer, scene="cover";
  const master=context.createGain();master.gain.value=0;master.connect(destination);
  const levels = [];
  const mixes = {
    voyage: [.19,.035,0,.065], clear: [.065,.018,0,0], rain: [.045,.03,.19,.045],
    mist: [.023,.085,0,.063], snow: [.02,.012,0,.12]
  };
  const buffer=context.createBuffer(1,context.sampleRate*5,context.sampleRate);
  noiseBuffer=buffer;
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
  source.start();
  function mix(next) {
    scene=next;
    const voyage=scene==="prologue"||scene==="reveal",identity=scene==="identity";
    const level=voyage?.48:identity?.23:scene==="map"?.4:0;
    const bands=mixes[voyage||identity?"voyage":islandWeather.current];
    levels.forEach((gain,i)=>gain.gain.setTargetAtTime(bands[i],context.currentTime,.55));
    master.gain.setTargetAtTime(level,context.currentTime,.6);
  }
  islandWeather.subscribe(()=>mix(scene));
  function cue(kind){
    const paper=kind==="paper",t=context.currentTime,duration=paper?.34:.49;
    const source=paper?context.createBufferSource():context.createOscillator();
    const filter=context.createBiquadFilter(),gain=context.createGain();
    if(paper){source.buffer=noiseBuffer;filter.type="bandpass";filter.frequency.setValueAtTime(2100,t);filter.frequency.exponentialRampToValueAtTime(1050,t+duration);}
    else{source.type="sine";source.frequency.setValueAtTime(155,t);source.frequency.exponentialRampToValueAtTime(87,t+duration);filter.frequency.value=750;}
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(paper?.095:kind==="timber"?.055:.14,t+.055);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(filter).connect(gain).connect(effects);source.start();source.stop(t+duration);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  }
  return {mix,cue};
}

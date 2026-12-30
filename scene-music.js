"use strict";

// One transport per score. Scene changes adjust the mix without rebuilding audio.
function createSceneMusic() {
  const tracks = Object.fromEntries(["island", "traveler"].map(id => {
    const media = document.querySelector('[data-score="' + id + '"]');
    return [id, {media, buffer:null, loading:null, source:null, native:false,
      from:0, target:0, since:0, seconds:0, offset:0, started:0}];
  }));
  const controls = [...document.querySelectorAll("[data-sound-toggle]")];
  let context, master, ambience, effects, gesture=false, wanted=true;
  let scene="cover", stage="wake", request=0, timer=0, sleepTimer=0, lastCue=-Infinity, cueVoices=[];
  try { wanted=localStorage.getItem("island.sound.v1")!=="off"; } catch {}
  function audible() { return wanted && gesture && !document.hidden && context?.state==="running"; }
  function active() { return !["cover","place"].includes(scene); }
  function buttons() {
    const on=Boolean(audible() && active());
    for (const button of controls) {
      if (button.dataset.soundToggle) button.textContent=(on?"关闭":"开启")+button.dataset.soundToggle;
      button.setAttribute("aria-pressed",String(on));
    }
  }
  function unlock() {
    if (!wanted || document.hidden) return;
    gesture=true;
    if (!context) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) { buttons();return; }
      context=new Audio();
      master=context.createGain();master.gain.value=0;master.connect(context.destination);
      effects=context.createGain();effects.gain.value=.4;effects.connect(master);
      ambience=createIslandAmbience(context,master,effects);
      for (const track of Object.values(tracks)) {
        track.gain=context.createGain();track.gain.gain.value=0;track.gain.connect(master);
        track.native=location.protocol==="file:";
      }
      context.onstatechange=()=>{buttons();if (context.state==="running") sync();};
    }
    if (context.state!=="running") context.resume().then(sync).catch(buttons);
    else sync();
  }
  function value(track,now) {
    const fraction=track.seconds?Math.min(1,Math.max(0,(now-track.since)/track.seconds)):1;
    return track.from+(track.target-track.from)*fraction;
  }
  function fade(track,target,seconds) {
    if (target===track.target) return;
    const now=context.currentTime;
    track.from=value(track,now);track.target=target;track.since=now;track.seconds=seconds;
    const gain=track.gain.gain;
    gain.cancelScheduledValues(now);gain.setValueAtTime(track.from,now);
    gain.linearRampToValueAtTime(target,now+seconds);
    watch();
  }
  function stop(track) {
    if (track.source) {
      track.offset=(context.currentTime-track.started+track.offset)%track.buffer.duration;
      track.source.stop();track.source.disconnect();track.source=null;
    }
    if (!track.media.paused) track.media.pause();
  }
  // The mixer clock only runs during envelopes. Buffer playback itself is sample-clocked.
  function watch() {
    if (timer) return;
    timer=setInterval(()=>{
      let fading=false;
      for (const track of Object.values(tracks)) {
        const gain=value(track,context.currentTime);
        if (track.native) track.media.volume=audible()?gain:0;
        if (context.currentTime<track.since+track.seconds) fading=true;
        else if (!track.target) stop(track);
      }
      if (!fading) {clearInterval(timer);timer=0;}
    },35);
  }
  async function ready(track) {
    if (!track.native && !track.buffer) {
      if (!track.loading) track.loading=fetch(track.media.src)
        .then(response=>{if (!response.ok) throw Error(response.status);return response.arrayBuffer();})
        .then(bytes=>context.decodeAudioData(bytes))
        .then(buffer=>{track.buffer=buffer;})
        .catch(()=>{track.native=true;});
      await track.loading;
    }
  }
  async function sync() {
    if (!context) return;
    const version=++request;
    const playing=Boolean(audible()&&active());
    buttons();
    clearTimeout(sleepTimer);
    master.gain.setTargetAtTime(playing?1:0,context.currentTime,playing?.12:.08);
    ambience.mix(scene);
    if (!playing) {
      for (const track of Object.values(tracks)) {
        if (document.hidden || context.state!=="running") {
          stop(track);
          track.from=track.target=track.seconds=0;
          track.gain.gain.cancelScheduledValues(context.currentTime);
          track.gain.gain.setValueAtTime(0,context.currentTime);
        } else fade(track,0,.35);
      }
      if (!document.hidden && context.state==="running") sleepTimer=setTimeout(()=>{
        if (request!==version) return;
        for (const track of Object.values(tracks)) stop(track);
        context.suspend().catch(()=>{});
      },550);
      return;
    }
    const identity=scene==="identity", chosen=identity?tracks.traveler:tracks.island;
    await ready(chosen);
    if (version!==request) return;
    if (chosen.native) {
      if (chosen.media.paused) {
        chosen.media.volume=value(chosen,context.currentTime);
        try {await chosen.media.play();} catch {if (version===request){gesture=false;sync();}return;}
        if (version!==request) return;
      }
    } else if (!chosen.source) {
      const source=context.createBufferSource();
      source.buffer=chosen.buffer;source.loop=true;source.connect(chosen.gain);
      chosen.started=context.currentTime;source.start(0,chosen.offset);chosen.source=source;
    }
    const reveal=scene==="reveal" || (scene==="prologue" && stage==="reveal");
    const voyageLevel={sight:.19,harbor:.105};
    let level=voyageLevel[stage]??.12;
    if (identity) level=.30;
    if (scene==="welcome") level=.19;
    if (scene==="map" || reveal) level=.40;
    const docking=scene==="prologue" && stage==="harbor";
    fade(chosen,level,docking?6:reveal?5:4);
    fade(identity?tracks.island:tracks.traveler,0,4);
  }
  for (const button of controls) button.addEventListener("click",()=>{
    wanted=!audible();
    try {localStorage.setItem("island.sound.v1",wanted?"on":"off");} catch {}
    if (wanted) unlock();else sync();
  });
  // Includes keyboard activation and direct visits to a bookmarked map.
  document.addEventListener("click",event=>{
    if (!event.isTrusted || event.target.closest("[data-sound-toggle]")) return;
    if ((!gesture || context?.state!=="running") && (active() || event.target.closest("#begin,#replay"))) unlock();
  },true);
  document.addEventListener("visibilitychange",()=>{
    if (!context) return;
    if (document.hidden) {sync();context.suspend().catch(()=>{});}
    else if (gesture && wanted && active()) unlock();
  });
  function cue(kind) {
    if (!audible() || !active()) return;
    const notes={select:[62],switch:[69],random:[66,71],confirm:[62,66,69]};
    if (!notes[kind]) {ambience.cue(kind);return;}
    const now=context.currentTime;
    if (kind!=="confirm" && now-lastCue<.13) return;
    lastCue=now;
    for (const {voice,gain} of cueVoices) {
      gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.012);
      voice.stop(now+.045);
    }
    cueVoices=[];
    notes[kind].forEach((pitch,i)=>{
      const t=now+i*.095,voice=context.createOscillator(),gain=context.createGain();
      voice.type="sine";voice.frequency.value=440*2**((pitch-69)/12);
      gain.gain.value=0;gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(.047,t+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.42);
      voice.connect(gain).connect(effects);voice.start(t);voice.stop(t+.44);
      const entry={voice,gain};cueVoices.push(entry);
      voice.onended=()=>{voice.disconnect();gain.disconnect();cueVoices=cueVoices.filter(n=>n!==entry);};
    });
  }
  buttons();
  return {
    scene(id) {
      scene=id;stage="wake";
      if (gesture && wanted && !document.hidden && active() && context?.state==="suspended") unlock();
      else sync();
    },
    stage(id) {stage=id;sync();},
    cue
  };
}

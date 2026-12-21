'use strict';
const foot=document.querySelector('.stage-foot');
foot.insertAdjacentHTML('afterbegin',`<div class="weather">
<button id="climate" aria-expanded="false" aria-controls="modes"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6"><circle cx="12" cy="12" r="5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></svg><span>Daylight</span></button>
<div id="modes" hidden><strong>Mountain light</strong><button>Sunrise</button><button>Daylight</button><button>Sunset</button><button>Monsoon</button><button id="ambience" aria-pressed="false">Nature sound · Off</button></div></div>`);
const panel=$('#modes'), trigger=$('#climate');
function toggle(open){panel.hidden=!open;trigger.setAttribute('aria-expanded',open)}
trigger.onclick=()=>toggle(panel.hidden);
document.addEventListener('click',e=>{if(!e.target.closest('.weather'))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);trigger.focus()}});
let audio,wind,rain,birds;
function sounds(){
  audio=new AudioContext();
  const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function layer(hz,rate,depth){
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=hz;gain.gain.value=0;
    const wave=audio.createOscillator(),strength=audio.createGain();
    wave.frequency.value=rate;strength.gain.value=depth;wave.connect(strength).connect(filter.frequency);wave.start();
    src.connect(filter).connect(gain).connect(audio.destination);src.start();return gain.gain;
  }
  wind=layer(310,.12,130);rain=layer(3400,.22,430);
}
function mix(){
  if(!audio)return;
  clearInterval(birds);
  const wet=stage.dataset.sky==='Monsoon';
  wind.setTargetAtTime(wet?.19:.12,audio.currentTime,.35);
  rain.setTargetAtTime(wet?.055:0,audio.currentTime,.35);
  if(!wet)birds=setInterval(()=>{
    if(audio.state!=='running')return;
    const hz=1800+Math.random()*700;
    for(let i=0;i<2;i++){
      const t=audio.currentTime+i*.21,osc=audio.createOscillator(),g=audio.createGain();
      osc.frequency.setValueAtTime(hz+i*200,t);osc.frequency.exponentialRampToValueAtTime(hz*1.45,t+.09);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.011,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.15);
      osc.connect(g).connect(audio.destination);osc.start(t);osc.stop(t+.16)
    }
  },5700)
}
const sound=$('#ambience');
let on=false;
sound.onclick=async()=>{
  try{
    if(!audio)sounds();
    if(on)await audio.suspend();else await audio.resume();
    on=!on;mix();sound.setAttribute('aria-pressed',on);sound.textContent='Nature sound · '+(on?'On':'Off');
  }catch{sound.textContent='Sound unavailable'}
};
document.addEventListener('visibilitychange',()=>{if(on)document.hidden?audio.suspend():audio.resume()});
const skies=panel.querySelectorAll('button:not(#ambience)');
function sky(value){
  stage.dataset.sky=value;trigger.querySelector('span').textContent=value;
  skies.forEach(b=>b.setAttribute('aria-pressed',b.textContent===value));
  mix();
}
skies.forEach(b=>b.onclick=()=>{sky(b.textContent);toggle(false);trigger.focus()});
sky('Daylight');
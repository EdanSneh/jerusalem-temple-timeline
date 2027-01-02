// Original, non-musical procedural footfalls. A short impulse and decaying
// synthetic stone-room reflections are generated locally, not sampled from
// recordings or amplified through the user's microphone.
export const insideCistern=(p)=>p.x>-524.7&&p.x<-515.5&&p.z>-122.3&&p.z<-103.8&&p.y<24.5&&p.y>16.0;
export function createCisternEcho({active=()=>true}={}){
 let ctx,convolver,direct,wet,noise,last,distance=0;
 function unlock(){
  if(typeof window==='undefined')return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  if(!ctx){
   try{
    ctx=new Audio();
    const sampleRate=ctx.sampleRate,make=(seconds,channels=1)=>ctx.createBuffer(channels,Math.ceil(sampleRate*seconds),sampleRate);
    noise=make(.095);let seed=15529;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1;
    const hit=noise.getChannelData(0);
    for(let i=0;i<hit.length;i++){const t=i/sampleRate;hit[i]=rand()*Math.exp(-t*57)*.54+Math.sin(t*2*Math.PI*106)*Math.exp(-t*40)*.22;}
    const impulse=make(2.8,2);
    for(let ch=0;ch<2;ch++){
     const data=impulse.getChannelData(ch);
     for(let i=0;i<data.length;i++){const t=i/sampleRate;
      // Quiet diffuse approximately 2.5-second synthetic decay, with
      // distinct early reflections from the roughly 18 x 9 m chamber.
      if(t>.045)data[i]=rand()*.0019*Math.exp(-t*2.25);
     }
     for(const [delay,gain]of [[.053,.49],[.106,.32],[.159,.22],[.222,.16],[.318,.09]]){
      const i=Math.round((delay+ch*.005)*sampleRate);data[i]+=gain;
     }
    }
    convolver=ctx.createConvolver();convolver.buffer=impulse;convolver.normalize=false;
    direct=ctx.createGain();direct.gain.value=.095;wet=ctx.createGain();wet.gain.value=.10;
    direct.connect(ctx.destination);convolver.connect(wet);wet.connect(ctx.destination);
   }catch{ctx=null;return;}
  }
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
 }
 function update(p,grounded){
  if(!active()||!insideCistern(p)||!grounded){last=null;distance=0;return;}
  if(last){const step=Math.hypot(p.x-last.x,p.z-last.z);distance+=Math.min(step,.35);}
  last={x:p.x,z:p.z};
  if(distance<.88||!ctx||ctx.state!=='running')return;
  distance%=.88;const src=ctx.createBufferSource();src.buffer=noise;
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1260;src.connect(filter);filter.connect(direct);filter.connect(convolver);src.start();
 }
 function stop(){last=null;distance=0;}
 return {unlock,update,stop};
}

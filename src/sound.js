// The seven short, edited cues are embedded at build time, so first playback
// never waits for another network round trip or asks for microphone access.
const recordings=__RECORDINGS__
const levels={blue:.72,red:1.06,purple:1.32,kai:.95,dub:1.38,blast:1.08,slice:.68}
const bank=new Map()
let bus
export function loadSounds(ctx){
 if(!ctx||bus)return
 bus=ctx.createDynamicsCompressor()
 bus.threshold.value=-10;bus.knee.value=9;bus.ratio.value=4;bus.attack.value=.004;bus.release.value=.14
 bus.connect(ctx.destination)
 for(const [key,data] of Object.entries(recordings)){
  const bytes=Uint8Array.from(atob(data),v=>v.charCodeAt(0))
  bank.set(key,ctx.decodeAudioData(bytes.buffer).catch(()=>null))
 }
}
export function cue(ctx,nodes,key,delay=0,rate=1,volume=1){
 if(!ctx||!bank.has(key))return
 const node=ctx.createBufferSource(),gain=ctx.createGain()
 nodes.add(node)
 node.onended=()=>nodes.delete(node)
 const start=ctx.currentTime+delay
 bank.get(key).then(buffer=>{
  if(!nodes.has(node)||!buffer){nodes.delete(node);return}
  node.buffer=buffer;node.playbackRate.value=rate
  gain.gain.value=levels[key]*volume
  node.connect(gain).connect(bus)
  node.start(Math.max(start,ctx.currentTime))
 })
}

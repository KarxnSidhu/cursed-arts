const $=s=>document.querySelector(s), canvas=$('canvas'),c=canvas.getContext('2d'),vid=$('video'),dialog=$('dialog'),home=$('#home')
const art=new Image();art.src='hand.webp'
const PI=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f,len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const pos=(x=0,y=0)=>({x,y}), move=(p,q,f)=>{p.x=mix(p.x,q.x,f);p.y=mix(p.y,q.y,f)}
const mid=(a,b)=>pos((a.x+b.x)/2,(a.y+b.y)/2)
const library=[
 ['Blue','Junten','Raise your index finger. Close your fist to pull the scene inward.','#77bcff','術式順転 ・ 蒼'],
 ['Red','Hanten','Hold a V with your index and middle fingers. Close your fist to send out a shockwave.','#ff7b78','術式反転 ・ 赫'],
 ['Hollow Purple','Murasaki','Charge Blue, then spread a V to add Red. Join the two fingertips. Aim the violet core and close your fist.','#d09aff','虚式 ・ 茈'],
 ['Dismantle','Kai','Start with two fingers together. When the red line appears, swipe sideways to cut the scene.','#ff9c80','解'],
 ['Disintegration','Holy magic','Raise your index and little fingers. When both seals lock, make a fist.','#ffdc91','霊子崩壊']
]
const holdTime=[.46,.48,.32,.53,.55]
const storage='veltrix-chants-1'
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
let dub=read('dub','ja'),reduced=read('reduced',matchMedia('(prefers-reduced-motion: reduce)').matches),enabled=read('audio',true)
let w,h,r,artX,artY,artW,artH,anchors,mode='home',stage='ready',now=0,since=0,started=0,preview=2,orbs=[pos(),pos()],core=pos(),power=0,held=0,angle,span,trail=[],playback,birth=[],soundNodes=new Set()
let audio,stream,tracker,mirror=false,run=0,loading=false,hand,lastSeen=0,lastGood=0,lastFrame=0,frameTime=-1,current=-1,stable=0,gate=-1,fist=0,opened=0,sweep,blocked=0,exitTimer,lastDraw=-1,fromGuide=false,swipeTrace=[],waitForRelease=false
const layer=document.createElement('canvas'),fx=layer.getContext('2d')
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight
 const d=Math.min(2,devicePixelRatio,Math.sqrt(2100000/w/h))
 canvas.width=layer.width=Math.round(w*d);canvas.height=layer.height=Math.round(h*d)
 for(const ctx of [c,fx])ctx.setTransform(d,0,0,d,0,0)
 const phone=matchMedia('(max-aspect-ratio:9/10),(max-width:610px) and (orientation:portrait)').matches
 artW=phone&&mode==='preview'?Math.min(w*2.53,1.39*h):phone?Math.max(w*1.67,Math.min(2.1*w,1.11*h)):Math.max(w,h*1.54)
 artH=artW*941/1672
 artX=phone?w*.5-.696*artW:Math.min(0,w*.704-.696*artW)
 artY=phone?h*(mode==='preview'?.257:.212)-.194*artH:Math.max(h*.262-artH*.26,h-artH)
 r=.028*artW
 anchors=[pos(artX+.564*artW,artY+.197*artH),pos(artX+.833*artW,artY+.19*artH)]
 if(mode==='live'||mode==='practice')reset()
 if(mode==='preview'){started=now;reset()}
 lastDraw=-1
}
addEventListener('resize',resize);resize()
function background(ctx){
 ctx.fillStyle='#070d1b';ctx.fillRect(0,0,w,h)
 if(mode==='live'&&vid.readyState>=2){
  const sw=vid.videoWidth,sh=vid.videoHeight,s=Math.max(w/sw,h/sh)
  ctx.save();if(mirror){ctx.translate(w,0);ctx.scale(-1,1)}
  ctx.drawImage(vid,(w-sw*s)/2,(h-sh*s)/2,sw*s,sh*s);ctx.restore();return
 }
 if((mode==='practice'||mode==='preview'&&preview===4)&&city.naturalWidth){
  const scale=Math.max(w/city.naturalWidth,h/city.naturalHeight)
  const aw=city.naturalWidth*scale,ah=city.naturalHeight*scale
  ctx.drawImage(city,(w-aw)/2,(h-ah)/2,aw,ah);return
 }
 if(mode==='live'||!art.naturalWidth)return
 ctx.drawImage(art,artX,artY,artW,artH)
 if(artY>0){
  const g=ctx.createLinearGradient(0,artY-1,0,artY+.11*artH)
  g.addColorStop(0,'#070d1b');g.addColorStop(1,'#070d1b00');ctx.fillStyle=g;ctx.fillRect(0,artY-1,w,.12*artH)
 }
 if(artY+artH<h){
  const g=ctx.createLinearGradient(0,artY+.76*artH,0,artY+artH)
  g.addColorStop(0,'#070d1b00');g.addColorStop(1,'#070d1b');ctx.fillStyle=g;ctx.fillRect(0,artY+.76*artH,w,.25*artH)
 }
}
function enableAudio(){
 if(!window.AudioContext)return
 try{
  audio??=new AudioContext({latencyHint:'interactive'})
  audio.resume().catch(()=>{})
  loadSounds(audio)
 }catch{audio=null}
}
function tone(f,to,duration,vol=.13,delay=0,type='sine'){
 if(!enabled||!audio)return
 const n=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+duration)
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+.04);g.gain.exponentialRampToValueAtTime(.0001,n+duration)
 o.connect(g).connect(audio.destination);o.start(n);o.stop(n+duration+.02)
 soundNodes.add(o);o.onended=()=>soundNodes.delete(o)
}
function updateSound(){
 $('#sound').setAttribute('aria-pressed',enabled);$('#sound').ariaLabel=enabled?'Mute sound':'Enable sound'
 $('#volume').setAttribute('aria-label',enabled?'Mute sound':'Enable sound')
 for(const id of ['#wave','#arenaWave'])$(id).setAttribute('d',enabled?'M15 8q4 4 0 8m3-11q7 7 0 14':'m16 10 5 5m0-5-5 5')
}
$('#sound').onclick=()=>{enableAudio();enabled=!enabled;save('audio',enabled);updateSound();tone(440,880,.32,.055)}
updateSound()
function show(id,title){
 for(const section of document.querySelectorAll('dialog section'))section.hidden=section.id!==id
 $('h2').textContent=title
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function closeDialog(){if(dialog.open)dialog.close()}
$('#close').onclick=()=>finish()
dialog.oncancel=()=>finish()
dialog.onclick=e=>{
 const rect=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))$('#close').click()
}
// CONTROLS
$('#entries').innerHTML=library.map(([name,word,description,color],i)=>'<div class="entry" style="--t:'+color+'">'+handBadge(i)+'<div><div class="row"><div><strong>'+name+'</strong><em>'+word+'</em></div><button data-clip="'+i+'" aria-label="Preview '+name+'">Preview</button></div><p>'+description+'</p></div></div>').join('')
for(const b of document.querySelectorAll('[data-clip]'))b.onclick=()=>demo(+b.dataset.clip,true)
$('#guide').onclick=()=>show('lesson','Technique guide')
$('#settings').onclick=()=>{$('#forget').hidden=!read(storage,[]).length;show('options','Settings')}
$('#forget').onclick=()=>{save(storage,[]);$('#forget').hidden=true}
$('#dub').value=dub;$('#dub').onchange=e=>{dub=e.target.value;save('dub',dub)}
$('#intensity').value=reduced?'low':'full';$('#intensity').onchange=e=>{reduced=e.target.value==='low';save('reduced',reduced)}
$('#facing').value=read('facing','environment');$('#facing').onchange=e=>save('facing',e.target.value)
$('#camera').onclick=$('.start').onclick=$('#retry').onclick=()=>start()
$('#demo').onclick=()=>demo(4)
function stopMedia(){
 run++;loading=false;tracking=false
 stream?.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;hand=null;frameTime=-1
}
function fail(message){
 finish();$('#retry').hidden=false;$('#message').textContent=message;show('notice','Camera paused')
}
async function start(flip=false){
 stopMedia();enableAudio();closeDialog()
 if(!flip)expand()
 touch=true;arena.hidden=true
 const token=run
 loading=true;show('notice','Getting ready');$('#message').textContent='Waiting for camera access…'
 $('#retry').hidden=true
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('unsupported')
  const front=flip?!mirror:$('#facing').value==='user'
  const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:front?'user':'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}})
  if(token!==run){media.getTracks().forEach(t=>t.stop());return}
  stream=media;vid.srcObject=stream;await vid.play()
  if(token!==run)return
  const facing=stream.getVideoTracks()[0].getSettings().facingMode
  mirror=facing?facing==='user':front||!matchMedia('(pointer:coarse)').matches
  if(flip){$('#facing').value=mirror?'user':'environment';save('facing',$('#facing').value)}
  for(const track of stream.getTracks())track.onended=()=>{if(token===run)fail('Camera disconnected. Reconnect and try again.')}
  loading=false
  if(flip){closeDialog();resize();reset()}else beginMode('live')
  toolsUI()
 }catch(e){
  if(token!==run)return
  fail(e.name==='NotAllowedError'?'Camera blocked. Open the page in Chrome and allow camera access in site settings.':stream?'Could not start video. Please retry.':'Could not open the camera. Close other camera apps and try again.')
 }finally{if(token===run||!loading)$('#retry').hidden=false}
}
function stopSounds(){
 for(const n of soundNodes){try{n.stop()}catch{}}
 soundNodes.clear()
}
function reset(){
 if(held&&mode==='live'&&!touch)choose(selected)
 draw=null;lock=false;arena.setAttribute('data-busy',false);arena.setAttribute('data-active',false)
 stage='ready';held=0;waitForRelease=false;gate=current=-1;stable=opened=fist=0;sweep=null;swipeTrace=[];stopSounds();trail=[];playback=null
 orbs=anchors.map(o=>({...o}));power=r;birth=[now,now];since=now
}
function beginMode(next){
 closeDialog();home.hidden=true;mode=next;resize();reset();started=now;lastSeen=now
 history.pushState({cast:true},'')
}
function demo(k,guide=false){
 stopMedia();enableAudio();fromGuide=guide;preview=k;beginMode('preview')
}
function finish(back=false){
 const old=mode;stopMedia();clearTimeout(exitTimer)
 stopSounds()
 arena.hidden=true;clearView=false;shrink()
 if(old==='home'){closeDialog();return}
 mode='home';resize();reset();home.hidden=false;lastDraw=-1

 if(!back&&history.state?.cast)history.back()
 if(old==='preview'&&fromGuide)$('#guide').click()
}
addEventListener('popstate',()=>{if(mode!=='home')finish(true)})
addEventListener('pagehide',()=>finish())
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode!=='home'||stream||loading))finish()})
addEventListener('keydown',e=>{if(e.key==='Escape'&&mode!=='home')finish()})
function cast(k){
 if(stage!=='ready')return
 const next=advance(held,k)
 if(next===held)return
 held=next;since=now;gate=current=-1;blocked=now+.13
 arena.setAttribute('data-active',true)
 if(mode==='live'&&!touch)$('#hint').textContent=['Blue · Make a fist or spread a V to add Red.',held===3?'Join fingertips to fuse into Purple.':'Red · Make a fist to release.','Hollow Purple · Wait for violet, then make a fist.','Dismantle · Swipe sideways.','Disintegration · Wait for the seals, then make a fist.'][k]
 if(k===4){
  core=hand&&mode==='live'&&!touch?{...hand.blue}:draw?.point??pos(w*.5,h*.44)
  tone(338,1460,1.61,.045);tone(96,248,1.54,.071);tone(1720,815,1.36,.021,.23)
  return
 }
 if(enabled&&audio)cue(audio,soundNodes,['blue','red',dub==='en'?'dub':'purple','kai'][k])
 if(mode==='live'&&!reduced)navigator.vibrate?.(k===2?[18,65,26]:14)
 if(k<2){
  birth[k]=now
  tone(k?155:440,k?660:154,.51,.043,.13);tone(k?310:880,k?1320:308,.43,.019,.2)
 }else if(k===2){
  core=mid(...orbs);span=len(...orbs)/2;angle=Math.atan2(orbs[0].y-orbs[1].y,orbs[0].x-orbs[1].x)
  stage='merge';tone(100,790,1.28,.052,.42);tone(140,730,1.1,.031,.53,'triangle')
 }else{
  sweep=mid(...orbs);swipeTrace=[{...sweep,time:now}];tone(1900,300,.34,.032,.33)
 }
}
function fire(k,direction=1){
 stage='fire';since=now;gate=-1;arena.setAttribute('data-busy',true)
 const frame=document.createElement('canvas');frame.width=canvas.width;frame.height=canvas.height
 const ctx=frame.getContext('2d');ctx.scale(frame.width/w,frame.height/h);background(ctx)
 if(k===4){
  playback=dissolve(w,h,core,frame,reduced)
  if(enabled&&audio){
   soundBlast(audio,.62,soundNodes)
   tone(450,2000,.6,.068);tone(160,34,2.4,.16,.62);tone(1940,730,2.5,.027,.65)
  }
  if(mode==='live'&&!reduced)navigator.vibrate?.([15,590,100])
  return
 }
 playback=detonate(w,h,core,power,frame,k,reduced,direction)
 if(enabled&&audio){
  const beat=[.4,.28,.67,.19][k]
  if(k===2||k===3)cue(audio,soundNodes,k===2?'blast':'slice',Math.max(0,beat-(k===2?.012:.105)))
  else soundBlast(audio,beat,soundNodes)
  tone(k===0?520:105,k===0?62:820,beat,.077,0,'triangle')
  tone(k===3?680:175,31,1.38,.17,beat,'triangle')
  tone(90,33,2.1,.18,beat);tone(1850,720,1.52,.025,beat+.1)
 }
 if(mode==='live'&&!reduced)navigator.vibrate?.([12,[400,280,670,190][k],k===2?95:48])
}
function detect(){
 if(!tracker||vid.readyState<2||now-lastFrame<.047||frameTime===vid.currentTime)return
 lastFrame=now;frameTime=vid.currentTime
 let lm
 try{lm=tracker.detectForVideo(vid,performance.now()).landmarks[0]}catch{touch=true;reset();hand=null;toolsUI();$('#hint').textContent='Hand tracking stopped. Tap to cast.';return}
 const nextHand=lm?decode(lm,w,h,vid.videoWidth,vid.videoHeight,mirror):null
 if(!nextHand||nextHand.visible===false){
  if(now-lastSeen>.115){gate=current=-1;swipeTrace=[]}
  fist=opened=0
  if(now-lastSeen>.22){hand=null;waitForRelease=false}
  if(now-lastSeen>.65&&held)reset()
  return
 }
 hand=nextHand;lastSeen=now
 if(hand.open){opened||=now;if(now-opened>.21){reset();return}}else opened=0
 const s=sign(hand,held===3)
 // A completed cut cannot arm another while the same two fingers stay joined.
 if(waitForRelease){
  if(s===3)return
  waitForRelease=false
 }
 if(s<0&&!hand.other&&hand.index&&hand.middle&&[1,2,3].includes(current)&&now-lastGood<.12)return
 if(s>=0)lastGood=now
 if(s!==current){stable=Math.max(now,blocked);current=s}
 gate=stage==='ready'&&now>blocked&&advance(held,s)!==held?s:-1
 if(gate>=0&&now-stable>=holdTime[gate])cast(gate)
 if(stage==='merge')return
 if(held===8&&s===3){
  const p=mid(hand.blue,hand.red)
  swipeTrace=swipeTrace.filter(o=>now-o.time<.37)
  const dx=swipeTrace.length?p.x-swipeTrace[0].x:0
  const dy=swipeTrace.length?p.y-swipeTrace[0].y:0
  swipeTrace.push({...p,time:now})
  const threshold=clamp(hand.scale*.81,w*.105,w*.19)
  if(now-since>.16&&Math.abs(dx)>threshold&&Math.abs(dx)>Math.abs(dy)*1.25){
   core=p;fire(3,Math.sign(dx));return
  }
 }else swipeTrace=[]
 if(([1,2,4].includes(held)||held===16&&lock)&&hand.fist&&now-since>.14){
  fist||=now
  if(now-fist>.155)fire(held===16?4:held===4?2:held-1)
 }else fist=0
}
function lens(p,i,r,t){
 if((mode!=='live'&&mode!=='practice')||reduced)return
 const {x,y}=p
 for(let j=5;j>1;j--){
  const s=1+(i===0?-.24:.21)*(1-j/6)**2*(1+.12*Math.sin(t*5))
  const reach=r*j*.54
  c.save();c.beginPath();c.arc(x,y,reach,0,PI*2);c.clip()
  c.drawImage(layer,x-x*s,y-y*s,w*s,h*s);c.restore()
 }
}
function orb(p,i,size,t,alpha=1){
 if(size<.5)return
 const {x,y}=p
 lens(p,i,size,t)
 ball(c,x,y,size*(1+.035*Math.sin(t*4+i)),i,t,alpha)
 if(reduced)return
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 const tick=Math.floor(t*13)
 for(let j=0;j<4;j++){
  const rot=t*(i===1?-1:1)*.72+j*1.57
  c.beginPath()
  for(let a=0;a<=16;a++){
   const u=a/16,q=rot+.42*u+.059*Math.sin(136*a+j*3+tick*75)
   const d=size*(1+u*(.65+.44*Math.sin(t*3+j))+.061*Math.cos(a*38+tick))
   c.lineTo(Math.cos(q)*d,Math.sin(q)*d)
  }
  c.globalAlpha=alpha*(.5+.3*Math.sin(j*54+tick))
  c.strokeStyle=['#3eafff','#ff513b','#eb77ff'][i];c.lineWidth=size*.055;c.stroke()
  c.strokeStyle='#fff';c.lineWidth=size*.019;c.stroke()
 }
 c.restore()
}
function scene(t,dt){
 const live=mode!=='preview',elapsed=now-started
 if(live&&touch){
  if(!draw){if(!clearView)focusMark();return}
  touchStep(dt)
  if(stage==='fire')return
 }else if(!live){
  if(preview===2){
   if(!held&&elapsed>.08)cast(0)
   if(held===1&&elapsed>1.06)cast(1)
   if(held===3&&elapsed>2.12)cast(2)
  }else if(!held&&elapsed>.15)cast(preview)
  if(preview===4&&elapsed>2.55){fire(4);return}
  if(preview!==2&&preview!==4&&elapsed>1.75){
   core=preview===3?pos(w*.5,h*.47):{...orbs[preview]};fire(preview);return
  }
 }else if(hand){
  power=clamp(hand.scale*.225,12,Math.min(w,h)*.094)
  if(hand.index)move(orbs[0],hand.blue,1-Math.exp(-dt*43))
  if(hand.middle)move(orbs[1],hand.red,1-Math.exp(-dt*43))
 }
 const age=now-since
 if(held===16){
  if(live&&!touch&&hand?.index)move(core,hand.blue,1-Math.exp(-dt*23))
  const charge=clamp(age/1.45)
  if(charge===1&&!lock){lock=true;tone(1500,990,.65,.049)}
  seal(c,w,h,core,Math.min(w,h)*.38,t,charge,reduced);return
 }
 if(stage==='ready'){
  if(held===8){
   const p=mid(...orbs)
   c.save();c.translate(p.x,p.y);c.scale(1,.07);wake(c,0,0,power*4,1,1);c.restore()
   wake(c,p.x,p.y,power*.57,1,1)
   return
  }
  if(live&&gate>=0&&now>blocked){
   if(gate===4){seal(c,w,h,orbs[0],Math.min(w,h)*.38,t,0,reduced);return}
   const p=gate>=2?mid(...orbs):orbs[gate]
   const progress=clamp((now-stable)/holdTime[gate])
   wake(c,p.x,p.y,power*(.21+progress*.77),gate===3?1:gate,progress)
   if(!reduced){
    c.save();c.translate(p.x,p.y);c.globalCompositeOperation='lighter'
    c.strokeStyle=library[gate][3];c.globalAlpha=progress*.89;c.lineWidth=1.6
    for(let i=0;i<3;i++){
     const a=i*2.094+t*5
     c.beginPath();c.arc(0,0,power*(1.32-progress),a,a+progress*1.76);c.stroke()
    }
    c.restore()
   }
  }
  for(const [i,o] of orbs.entries()){
   if(!(held&(1<<i)))continue
   const q=clamp((now-birth[i])/.32)
   orb(o,i,power*(1-(1-q)**3+.17*Math.sin(q*PI)),t)
   core={...o}
  }
 }else if(stage==='merge'){
  const f=clamp(age/(dub==='en'?1.8:1.51)),spin=angle+(f*.36+f*f*.64)*PI*(reduced?.48:4.65)
  const d=span*(1-f)**2+power*1.33*Math.sin(f*PI)
  if(live&&hand?.index&&hand.middle)move(core,mid(...orbs),1-Math.exp(-dt*22))
  if(!live)move(core,pos(w*.5,h*.424),1-Math.exp(-dt*4))
  trail=trail.filter(v=>now-v[3]<.19)
  for(const [a,b,k,stamp] of trail)wake(c,a,b,power,k,1-(now-stamp)/.19)
  for(let i=0;i<2;i++){
   const a=core.x+Math.cos(spin)*d*(i?-1:1),b=core.y+Math.sin(spin)*d*(i?-1:1)
   orb(pos(a,b),i,power*(1-f*.4),t)
   if(!reduced)trail.push([a,b,i,now])
  }
  if(f===1){stage='purple';since=now;tone(135,38,1.45,.138,.2);tone(900,260,1,.029,.34)}
 }else if(stage==='purple'){
  if(live&&hand?.index)move(core,hand.middle?mid(...orbs):hand.blue,1-Math.exp(-dt*25))
  const {x,y}=core,pr=power*1.38
  if(!reduced){
   for(let j=0;j<2;j++){
    if(age<j*.64)continue
    const f=(age/1.28+j*.5)%1
    pulse(c,x,y,pr*(1+3.4*f),t,(1-f)**.8)
   }
   burst(c,x,y,pr,age*1.8)
  }
  orb(core,2,pr,t)
  if(!live&&age>1.63)fire(2)
 }
}
// Preview-only typography leaves the live camera completely clear.
function caption(){
 const k=held===16?4:stage==='merge'||stage==='purple'?2:held===8?3:held===1?0:1
 if(!held)return
 const age=now-(k===2?started+2.12:since)
 const name=library[k][0].toUpperCase(),t=clamp(age/.22),dim=Math.min(w,h)
 c.save()
 const g=c.createLinearGradient(0,h*.57,0,h)
 g.addColorStop(0,'#02051000');g.addColorStop(1,'#03050bef');c.fillStyle=g;c.fillRect(0,h*.57,w,h*.43)
 c.translate(w*.5,h*.865+(reduced?0:12*(1-t)));c.globalAlpha=1-(1-t)**2
 c.textAlign='center';c.font='bold '+clamp(dim*.044,15,22)+'px serif'
 c.fillStyle=library[k][3];c.fillText(library[k][4],0,-dim*.155)
 c.transform(1,0,-.10,1,0,0);c.fillStyle='#fffdf7'
 c.font=dim*.131+'px Anton, Impact, sans-serif';c.fillText(name,0,0,w*.88)
 c.restore()
}
function loop(ms){
 requestAnimationFrame(loop)
 if(document.hidden)return
 if(mode==='home'&&lastDraw>0&&ms-lastDraw<(reduced?130:32))return
 const dt=clamp(ms/1000-now,0,.065);now=ms/1000;lastDraw=ms
 const t=now*(reduced?.18:1)
 if(mode==='live'&&!touch&&stage!=='fire'){
  if(now-lastFrame>.27){gate=current=-1;fist=opened=0;swipeTrace=[]}
  detect()
  if(now-lastSeen>.3){gate=current=-1;fist=opened=0}
  if(now-lastSeen>.75&&held){reset();hand=null}
 }
 if((mode==='live'||mode==='practice')&&stage!=='fire'&&held&&held!==16&&!reduced){background(fx);c.drawImage(layer,0,0,w,h)}
 else if(stage!=='fire')background(c)
 if(mode==='home'){
  if(!art.naturalWidth)return
  for(const [i,p] of anchors.entries())orb(p,i,r,t)
  return
 }
 if(stage==='fire'){
  const age=now-since,end=held===16?3.9:held===4?3.32:2.55
  if(reduced||age>end-.54){
   background(c)
   if(reduced)fx.drawImage(canvas,0,0,w,h)
   playback(fx,age)
   c.save();c.globalAlpha=clamp((end-age)/.54);c.drawImage(layer,0,0,w,h);c.restore()
  }else playback(c,age)
  if(age>=end){if(mode==='preview')finish();else{const cut=held===8;reset();waitForRelease=cut;lastSeen=now;hand=null;blocked=now+.3}}
 }else{scene(t,dt);if(mode==='preview'&&stage!=='fire')caption()}
}
requestAnimationFrame(loop)

const arena=$('#arena'), city=new Image()
city.src='city.webp'
let selected=read('technique',4),touch=false,draw=null,tracking=false,lock=false
if(!library[selected])selected=4
const icons=[
 '<circle cx="24" cy="24" r="6" fill="#aceaff"/><path d="M6 21Q12 5 28 10T40 34Q38 18 27 14T6 21ZM42 27Q36 43 20 38T8 14Q10 30 21 34T42 27Z" fill="currentColor"/>',
 '<circle cx="24" cy="24" r="7" fill="#ffab91"/><path d="M24 1L27 14 37 8 33 18 47 22 33 26 40 39 28 33 24 47 20 33 8 39 15 27 1 23 15 19 9 8 20 15Z"/>',
 '<circle cx="24" cy="24" r="8" fill="#ddaeff"/><ellipse cx="24" cy="24" rx="22" ry="9" transform="rotate(35 24 24)"/><ellipse cx="24" cy="24" rx="22" ry="9" transform="rotate(-35 24 24)"/>',
 '<path fill="currentColor" d="M3 36L27 6 22 19 44 9 18 38 26 23Z"/><path d="M3 23L45 20M16 45L36 24"/>',
 '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="13"/><path fill="#ffefc6" d="M24 1L27 20 44 24 27 28 24 47 21 28 4 24 21 20Z"/><path d="M12 12L36 36M36 12L12 36"/>'
]
const handBadge=i=>i===4?'<svg viewBox="0 0 48 56" aria-hidden="true"><path d="M10 30L6 9Q8 4 11 8L16 25Q18 20 23 25Q26 21 29 25L36 13Q41 10 41 16L36 35Q35 43 30 47V52M10 30Q5 34 12 44L16 48V52M10 30H24Q29 34 23 37H16Q21 39 20 43M23 25V30M29 25V32M18 14H29M24 8V19"/></svg>':handIcon(i)
function choose(i){
 selected=i;save('technique',i)
 arena.style.setProperty('--accent',library[i][3])
 $('#goText').textContent='Cast '+library[i][0]
 for(const b of document.querySelectorAll('[data-tech]'))b.setAttribute('aria-pressed',+b.dataset.tech===i)
 $('#hint').textContent=tracking?'Loading hand tracking…':touch?'Tap a target or hold and drag to aim.':library[selected][0]+' · '+library[selected][2]
}
function toolsUI(){
 arena.hidden=false
 arena.setAttribute('data-signs',!touch)
 $('#stageName').textContent=mode==='practice'?'Practice':'Camera'
 $('#flip').hidden=$('#swap').hidden=mode==='practice'
 $('#swap').disabled=tracking
 $('#go').hidden=!touch
 $('#swapText').textContent=touch?'Hand signs':'Touch mode'
 $('#rack').innerHTML=['Blue','Red','Purple','Dismantle','Holy'].map((name,i)=>'<button data-tech="'+i+'" aria-label="'+library[i][0]+'" style="--t:'+library[i][3]+'"><span class="glyph">'+(touch?'<svg aria-hidden="true" viewBox="0 0 48 48">'+icons[i]+'</svg>':handBadge(i))+'</span>'+name+'</button>').join('')
 for(const b of document.querySelectorAll('[data-tech]'))b.onclick=()=>choose(+b.dataset.tech)
 choose(selected);fullIcon()
}
let clearView=false
function fullIcon(){
 const on=!!document.fullscreenElement
 arena.setAttribute('data-clear',clearView)
 $('#fullscreen').setAttribute('aria-label',clearView?'Show controls':on?'Leave fullscreen':'Enter fullscreen')
 $('#corners').setAttribute('d',on||clearView?'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6')
}
function expand(){
 if(!document.fullscreenElement&&document.fullscreenEnabled!==false)try{document.documentElement.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{})}catch{}
}
function shrink(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
document.addEventListener('fullscreenchange',fullIcon)
$('#fullscreen').onclick=async()=>{
 if(clearView){clearView=false;fullIcon();return}
 if(document.fullscreenElement){shrink();return}
 try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'})}catch{}
 if(!document.fullscreenElement&&!arena.hidden){clearView=true;fullIcon()}
}
$('#exit').onclick=()=>finish()
$('#volume').onclick=()=>$('#sound').onclick()
$('#go').onclick=()=>beginTouch(pos(w/2,h*.42),null)
$('#practice').onclick=$('#instead').onclick=()=>{
 stopMedia();enableAudio();touch=true;closeDialog();expand();beginMode('practice');toolsUI()
}
$('#flip').onclick=()=>{if(!loading&&stage!=='fire')start(true)}
$('#swap').onclick=async()=>{
 if(tracking||draw||stage==='fire')return
 if(!touch){touch=true;reset();hand=null;toolsUI();return}
 enableAudio();tracking=true;toolsUI()
 const token=run
 try{
  const detector=await prepare()
  if(mode!=='live'||token!==run)return
  tracking=false
  if(!draw&&stage!=='fire'){tracker=detector;touch=false;reset();hand=null;frameTime=-1;lastSeen=now;blocked=now+.25}
  toolsUI()
 }catch{
  if(token===run){tracking=false;toolsUI();$('#hint').textContent='Tracking unavailable. Tap to cast or retry Hand signs.'}
 }
}
function locate(e){
 const b=canvas.getBoundingClientRect()
 return pos(clamp((e.clientX-b.left)*w/b.width,.025*w,.975*w),clamp((e.clientY-b.top)*h/b.height,.07*h,.93*h))
}
function beginTouch(point,id){
 if(!touch||draw||stage==='fire'||(mode!=='live'&&mode!=='practice'))return
 enableAudio();reset()
 const k=selected
 draw={point,id,originX:point.x,start:now,k,released:id===null}
 arena.setAttribute('data-busy',true)
 power=clamp(Math.min(w,h)*.073,19,58)
 core={...point};orbs=[{...point},{...point}]
 cast(k===2?0:k)
}
canvas.onpointerdown=e=>{
 if(mode==='preview'){finish();return}
 if(e.button!==0||e.isPrimary===false||mode==='home'||draw||stage==='fire'||!touch)return
 canvas.setPointerCapture(e.pointerId);beginTouch(locate(e),e.pointerId)
}
canvas.onpointermove=e=>{if(draw?.id===e.pointerId&&!draw.released)draw.point=locate(e)}
canvas.onpointerup=e=>{if(draw?.id===e.pointerId){draw.point=locate(e);draw.released=true}}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(draw?.id===e.pointerId&&!draw.released&&stage!=='fire')reset()}
canvas.oncontextmenu=e=>e.preventDefault()
function touchStep(dt){
 const {point,k,originX,released,start}=draw
 const age=now-start,d=Math.min(w,h)
 if(k===2){
  const half=Math.min(d*.21,w*.35,Math.max(22,point.x-6),Math.max(22,w-point.x-6))
  orbs=[pos(point.x-half,point.y),pos(point.x+half,point.y)]
  if(held===1&&age>.7)cast(1)
  if(held===3&&age>1.26)cast(2)
  if(stage==='merge'||stage==='purple')move(core,point,1-Math.exp(-dt*26))
  if(released&&stage==='purple'&&now-since>.52)fire(2)
 }else{
  orbs=[point,point];core=point
  if(released&&age>[.7,.62,0,.56,1.82][k])fire(k,point.x<originX?-1:1)
 }
}
function focusMark(){
 c.save();c.translate(w*.5,h*.42)
 c.globalAlpha=.85;c.shadowColor='#000';c.shadowBlur=3;c.strokeStyle='#fff';c.lineWidth=1.7
 for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,13,.26,1.31);c.stroke();c.rotate(PI/2)}
 c.fillStyle=library[selected][3];c.beginPath();c.arc(0,0,2.7,0,2*PI);c.fill()
 c.restore()
}

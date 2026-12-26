let tracker,previous
export async function prepare(){
 previous=null
 if(!tracker){
  const {FilesetResolver,HandLandmarker}=await import('./vision/vision_bundle.js')
  const files=await FilesetResolver.forVisionTasks('./vision/wasm')
  tracker=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vision/hand.task'},runningMode:'VIDEO',numHands:1,minTrackingConfidence:.48,minHandDetectionConfidence:.52,minHandPresenceConfidence:.55})
 }
 return tracker
}
export function decode(points,width,height,vw,vh,mirror){
 // Account for the centered cover crop, including the front-camera flip.
 const s=Math.max(width/vw,height/vh),sx=vw*s,sy=vh*s
 const p=points.map(({x,y,z=0})=>({
  x:width/2+(mirror?-1:1)*(x-.5)*sx,
  y:height/2+(y-.5)*sy,
  z:z*sx*.72 // relative depth is noisier than the image-plane coordinates
 }))
 const dist=(i,j)=>Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y,p[i].z-p[j].z)
 const planar=(i,j)=>Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)
 const size=Math.max(dist(5,17),.72*dist(0,9),1)
 // Allow the wrist to drop out of view, but never arm or release from
 // a cropped fingertip or a tiny, collapsed cluster of landmarks.
 const margin=Math.min(6,size*.035)
 const inside=i=>p[i].x>=margin&&p[i].x<=width-margin&&p[i].y>=margin&&p[i].y<=height-margin
 const visible=size>Math.max(13,Math.min(width,height)*.045)&&[5,8,9,12,13,16,17,20].every(inside)
 const time=performance.now(),dt=previous?time-previous.time:Infinity
 const continuous=visible&&previous&&dt>=3&&dt<190&&previous.width===width&&previous.height===height&&previous.mirror===mirror&&
  Math.hypot(p[9].x-previous.palm.x,p[9].y-previous.palm.y)<size*1.45
 // Adaptive filtering damps small tremors but lets a deliberate swipe pass through.
 function smooth(value,old,speed){
  const alpha=1-Math.exp(-dt*(.012+.09*Math.min(1,speed)))
  return old+(value-old)*alpha
 }
 const scale=continuous?smooth(size,previous.scale,Math.abs(size-previous.scale)/(size*.29)):size
 function finger(i){
  // Check the entire chain so a straight finger tilted toward the camera
  // is not classified as curled just because its 2D tip moved toward us.
  const length=dist(i,i-1)+dist(i-1,i-2)+dist(i-2,i-3)
  const span=dist(i,i-3)
  const straight=span/Math.max(length,.001)
  const reach=(dist(i,0)-dist(i-2,0))/size
  const threshold=(continuous&&previous.raised[i]) ? .065 : .105
  const raised=straight>.80&&span>size*(i===20 ? .33 : .40)&&reach>threshold
  const folded=length>size*.16&&(straight<.73||reach<-.025)&&reach<.11
  return {raised,folded}
 }
 const fingers=[8,12,16,20].map(finger)
 const [index,middle,ring,pinky]=fingers.map(f=>visible&&f.raised)
 const raised={8:index,12:middle,16:ring,20:pinky}
 function tip(i,key){
  // Extend from the last two joints rather than extrapolating one noisy bone.
  const k=Math.min(.31,size*.155/Math.max(.01,planar(i,i-2)))
  const x=p[i].x+k*(p[i].x-p[i-2].x),y=p[i].y+k*(p[i].y-p[i-2].y)
  if(!continuous||!raised[i]||!previous.raised[i])return {x,y}
  const old=previous[key],speed=Math.hypot(x-old.x,y-old.y)/(size*.20)
  return {x:smooth(x,old.x,speed),y:smooth(y,old.y,speed)}
 }
 const blue=tip(8,'blue'),red=tip(12,'red')
 const raw=planar(8,12)/size
 const gap=continuous&&index&&middle&&previous.raised[8]&&previous.raised[12]?
  smooth(raw,previous.gap,Math.abs(raw-previous.gap)/.20):raw
 previous=visible?{time,width,height,mirror,palm:p[9],raised,scale,gap,blue,red}:null
 return {visible,halo:index&&pinky&&!middle&&!ring,open:index&&middle&&ring&&pinky,other:ring||pinky,index,middle,
  fist:visible&&!index&&!middle&&!ring&&!pinky&&fingers.filter(f=>f.folded).length>=3,
  gap,blue,red,scale}
}

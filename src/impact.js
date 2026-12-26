import {ball,burst} from './effects.js'
const {PI,hypot,cos,sin,random,atan2}=Math
const tau=2*PI, sat=v=>Math.min(1,Math.max(0,v)), smooth=v=>sat(v)**2*(3-2*sat(v))
// Intersect each cell with the half-planes between nearby fracture sites.
function fracture(w,h,x,y,reach){
 const pieces=[],sites=[],size=Math.sqrt(w*h/(Math.min(w,h)<600?74:125))
 for(let i=0;i<w;i+=size)for(let j=0;j<h;j+=size)sites.push([i+random()*size,j+random()*size])
 for(const [a,b] of sites){
  let poly=[[0,0],[w,0],[w,h],[0,h]]
  for(const [u,v] of sites){
   const dx=u-a,dy=v-b,d2=dx*dx+dy*dy
   if(!d2||d2>16*size*size)continue
   const cut=[],side=([i,j])=>(i-a)*dx+(j-b)*dy-d2/2
   for(let k=0;k<poly.length;k++){
    const p=poly[k],q=poly[(k+1)%poly.length],s=side(p),t=side(q)
    if(s<=0)cut.push(p)
    if((s>0)!==(t>0))cut.push([p[0]+(q[0]-p[0])*s/(s-t),p[1]+(q[1]-p[1])*s/(s-t)])
   }
   poly=cut
  }
  if(poly.length<3)continue
  const path=new Path2D()
  let l=w,r=0,top=h,bot=0
  for(const [u,v] of poly){
   path.lineTo(u-a,v-b);l=Math.min(u,l);r=Math.max(u,r);top=Math.min(top,v);bot=Math.max(bot,v)
  }
  path.closePath()
  const angle=atan2(b-y,a-x)+(random()-.5)*.55
  pieces.push({a,b,path,poly,l,top,width:r-l,height:bot-top,angle,delay:.73*hypot(a-x,b-y)/reach,
   spin:(random()-.5)*8,tilt:(random()+.5)*4,speed:.3+random()*.65,z:random()})
 }
 return pieces.sort((a,b)=>a.z-b.z)
}
function glow(c,x,y,r,color,alpha){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=sat(alpha)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#fff5ff');g.addColorStop(.2,color);g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function slash(c,x,y,rot,length,width,color){
 c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.moveTo(-length*.12,0)
 c.lineTo(0,-width);c.lineTo(length,0);c.lineTo(0,width*.4);c.fillStyle=color;c.fill();c.restore()
}
function drawPieces(c,frame,parts,t,w,h,reach){
 const sx=frame.width/w,sy=frame.height/h
 // Render the unbroken surface in one blit instead of sampling every cell.
 if(t<.84){
  c.save();c.beginPath()
  let intact=false
  for(const {poly,delay} of parts){
   if(delay<=t)continue
   intact=true
   c.moveTo(...poly[0])
   for(let j=1;j<poly.length;j++)c.lineTo(...poly[j])
   c.closePath()
  }
  if(intact){c.clip();c.drawImage(frame,0,0,w,h)}
  c.restore()
 }
 for(const s of parts){
  const {a,b,path,l,top,width,height,angle,delay,spin,speed,tilt,z}=s
  const life=t-delay
  if(life>.81||life<-.16)continue
  const u=sat(life/.81),travel=reach*speed*u*(1.5-.5*u),scale=1.009/(1-u*z*.79)
  const px=a+cos(angle)*travel*scale,py=b+sin(angle)*travel*scale+h*(.68*u*u-.2*u)
  const bound=(width+height)*scale
  if(px<-bound||py<-bound||px>w+bound||py>h+bound)continue
  c.save();c.translate(px,py)
  c.rotate(u*spin);c.scale(scale,scale*cos(tilt*u))
  c.globalAlpha*=1-smooth((u-.32)/.68)
  // Until a shard breaks free, draw only the illuminated edges.
  if(life>=0){
   if(cos(tilt*u)<0){
    c.fillStyle='#0c0518';c.fill(path)
   }else{
    c.save();c.clip(path)
    c.drawImage(frame,l*sx,top*sy,width*sx,height*sy,l-a,top-b,width,height)
    c.fillStyle='#34104e55';c.fill(path)
    c.restore()
   }
  }
  const hot=sat((life+.16)*9)*(1-u)**2
  if(hot>0){
   c.globalAlpha*=hot;c.strokeStyle='#a134ff';c.lineWidth=3.8;c.stroke(path)
   c.strokeStyle='#fff2ff';c.lineWidth=1.3;c.stroke(path)
  }
  c.restore()
 }
}
export function soundBlast(audio,delayTime=.67,nodes){
 const start=audio.currentTime
 const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*3.6),audio.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
 for(const [delay,duration,from,to,peak] of [[0,.52,270,2800,.12],[delayTime,3.5,2600,64,.51],[delayTime+.20,2.2,420,94,.52],[delayTime+.43,1.25,7200,190,.11]]){
  const node=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),t=start+delay
  node.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+duration)
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(peak,t+(delay?.018:.48));gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  node.connect(filter).connect(gain).connect(audio.destination);node.start(t);node.stop(t+duration);nodes.add(node);node.onended=()=>nodes.delete(node)
 }
}
export function detonate(w,h,origin,power,frame,k,reduced,direction=1){
 const unit=Math.min(w,h),x=Math.max(.05*w,Math.min(w*.95,origin.x)),y=Math.max(.08*h,Math.min(h*.92,origin.y))
 const reach=hypot(Math.max(x,w-x),Math.max(y,h-y))
 const color=['#066fff','#ff1930','#aa38ff','#ff1c19'][k],dark=['#010825','#260310','#0c0420','#200209'][k]
 const pieces=!reduced&&k===2?fracture(w,h,x,y,reach):[]
 const dust=Array.from({length:128},()=>[random(),random(),random(),random()])
 const beat=[.4,.28,.67,.19][k]
 // Only the live image is sampled for fragments and displacement.
 const draw=(c,s=1)=>c.drawImage(frame,x-x*s,y-y*s,w*s,h*s)
 function warp(c,r,amount){
  if(Math.abs(amount)<.009)return
  for(let i=7;i>=2;i--){
   const q=i/8
   c.save();c.beginPath();c.arc(x,y,r*q,0,tau);c.clip()
   draw(c,1+amount*(1-q*q)**2);c.restore()
  }
 }
 function rays(c,t,r,alpha){
  c.save();c.globalCompositeOperation='lighter'
  for(const [a,b,s,j] of dust){
   const ang=tau*a,l=r*(.68+j*.48)
   c.globalAlpha=sat(alpha*(.6+j*.8))
   slash(c,x+cos(ang)*l,y+sin(ang)*l,ang,(k===0?-1:1)*reach*b*b*.27,unit*.005*s,s>.56?'#fff3eb':color)
  }
  c.restore()
 }
 // An ink stroke has a pointed tip, a broken edge and a thicker centre.
 function arc(c,r,start,span,thick,col,seed){
  c.beginPath()
  const n=20
  for(let i=0;i<=n*2;i++){
   const q=i<=n?i/n:2-i/n,p=start+q*span
   const d=r+thick*sin(PI*q)*((i<=n?1:-1)*(.76+.2*cos(p*17+seed))+.31*sin(p*47+seed))
   c.lineTo(d*cos(p),d*sin(p))
  }
  c.fillStyle=col;c.fill()
 }
 function pull(c,t,f){
  c.save();c.translate(x,y);c.globalAlpha=f
  // Infall accelerates and trails tighten as camera fragments approach the core.
  for(let i=0;i<32;i++){
   const [a,b,s,j]=dust[i],q=(j+t*(.57+.33*s))%1,rot=a*tau+q*q*3.1
   const dist=unit*(.045+.71*(1-q)**1.55),size=unit*(.007+.036*b*b)*(1-q*.62)
   const px=x+cos(a*tau)*unit*.44,py=y+sin(a*tau)*unit*.44
   if(px<0||px>w-size||py<0||py>h-size)continue
   c.save();c.translate(cos(rot)*dist,sin(rot)*dist);c.rotate(rot+q*1.5)
   c.globalAlpha=f*sin(q*PI)
   if(size>=unit*.017)c.drawImage(frame,px/w*frame.width,py/h*frame.height,size*frame.width/w,size*frame.height/h,-size,-size*.4,size*(1+q),size*.69)
   else{c.fillStyle='#073999';c.fillRect(-size,-size*.4,size*(1+q),size*.69)}
   c.fillStyle='#a4f5ff';c.fillRect(-size,-size*.4,size*(1+q),.75)
   c.restore()
  }
  c.globalCompositeOperation='lighter'
  for(let i=0;i<21;i++){
   const [a,b,s,j]=dust[i],q=(j+t*.89)%1
   c.globalAlpha=f*sin(PI*q)
   arc(c,unit*(.11+.39*(1-q)**2),a*tau+t*2+q*3.6,.35+b*1.93,unit*(.001+s*.006),i%3?'#008aff':'#a4ffff',i)
  }
  c.restore()
  const radius=unit*(.035+.103*f)
  ball(c,x,y,radius,0,t*1.75,sat(2-t))
  // A single horizontal glint marks the moment of maximum compression.
  const peak=Math.exp(-35*(t-.98)**2)
  if(peak>.006){
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=peak*.91
   for(const a of [0,PI])slash(c,x,y,a,unit*.83,unit*.005,'#befaff')
   c.restore()
  }
 }
 function recoil(c,t){
  const u=sat(t/1.95)
  c.save();c.translate(x,y)
  // White-hot leading edge followed by cooling, rotating cinders.
  for(const [a,b,s,j] of dust){
   const q=t-.85*j*j
   if(q<0)continue
   const theta=a*tau,travel=unit*(.08+(.14+s*s*1.41)*(1-Math.exp(-q*2)))
   const px=cos(theta)*travel,py=sin(theta)*travel+unit*(q*q*.37-q*.29)
   if(px+x<-40||px+x>w+40||py+y<-40||py+y>h+40)continue
   c.globalAlpha=sat((1-u)*2.5)*(.45+.55*b)
   const size=unit*(.005+.019*j**3)
   if(j>.64)slash(c,px,py,theta+q*b*7,size*2.3,size,'#25010c')
   slash(c,px,py,theta+q*b*7,size*(1.55+12*Math.exp(-q*6)),size*.47,j>.64?'#ff4823':'#ffd679')
  }
  c.globalCompositeOperation='lighter'
  for(let i=0;i<3;i++){
   const z=(t-i*.28)/.92
   if(z<0||z>1)continue
   c.save();c.rotate(.28-i*.23);c.scale(1,.47+i*.13)
   const r=reach*(.02+1.25*(1-(1-z)**2))
   for(let j=0;j<12;j++){
    const [a,b,s]=dust[i*12+j]
    c.globalAlpha=(1-z)**2
    arc(c,r*(.92+a*.13),tau*b+t,.35+.93*s,unit*(j%3?.006:.018),j%3?'#ff483c':'#fff8da',j)
   }
   c.restore()
  }
  c.restore()
  const heat=Math.exp(-1.72*t)
  if(t<1.85){
   glow(c,x,y,unit*(.41+t*.18),color,heat)
   c.save();c.translate(x,y);c.scale(1,.09)
   glow(c,0,0,unit*.62,color,heat*1.82);c.restore()
  }
 }
 function voidCore(c,t){
  c.fillStyle=dark;c.fillRect(0,0,w,h)
  c.save();c.globalAlpha=.18;draw(c,1.24+t*.085);c.restore()
  const r=unit*(.075+.28*Math.exp(-t*1.5)+.014*sin(t*7))
  const g=c.createRadialGradient(x,y,0,x,y,r*3.25)
  g.addColorStop(0,'#040011');g.addColorStop(.28,'#0f0023');g.addColorStop(.31,'#ffdeff')
  g.addColorStop(.34,'#bd52ff');g.addColorStop(.42,'#6e07dfcc');g.addColorStop(1,'#46159a00')
  c.fillStyle=g;c.fillRect(x-r*3.25,y-r*3.25,r*6.5,r*6.5)
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
  for(let j=0;j<32;j++){
   const [a,b,s,d]=dust[j],q=(d+t*.46)%1
   c.globalAlpha=(1-q)**2
   arc(c,r*(1+.13*s)+reach*q*q,tau*a+q*1.7+t*(j%2?.81:-.92),.32+b*1.46,unit*(.002+.012*s),j%3?'#ac32ff':'#fff2ff',j+t*4)
  }
  c.restore()
 }
 function cleave(c,t){
  if(t<0){
   draw(c);c.fillStyle='rgba(16,0,0,'+sat((t+beat)*3)+')';c.fillRect(0,0,w,h)
   const f=sat((t+beat)/beat),tip=w*(1-(1-f)**2)
   // Reverse only the cutting light. Keep the camera image unmirrored.
   c.save()
   if(direction<0){c.translate(w,0);c.scale(-1,1)}
   slash(c,0,y,0,tip,unit*.012,'#ff160e')
   slash(c,0,y,0,tip,unit*.004,'#fff9df')
   glow(c,tip,y,unit*.21,'#fc2410',1);c.restore()
   return
  }
  // Freeze the silhouette before gravity takes over.
  const u=smooth((t-.38)/1.24)
  const seam=c.createLinearGradient(0,y-h*.21,0,y+h*.21)
  seam.addColorStop(0,dark);seam.addColorStop(.42,'#ad060c');seam.addColorStop(.5,'#ff4927')
  seam.addColorStop(.58,'#ad060c');seam.addColorStop(1,dark)
  c.fillStyle=seam;c.fillRect(0,0,w,h)
  for(let j=0;j<2;j++){
   c.save()
   c.translate(direction*(j?1:-1)*w*.095*u,(j?1:-1)*h*.095*u)
   c.translate(x,y);c.rotate(direction*(j?-.04:.1)*u);c.translate(-x,-y)
   c.beginPath();c.rect(-w*.3,j?y:-h,w*1.6,j?h:h+y);c.clip()
   draw(c,1+u*.35)
   if(t<.48){
    c.globalAlpha=1-smooth((t-.27)/.21)
    c.globalCompositeOperation='multiply';c.fillStyle='#ff0e04';c.fillRect(0,0,w,h)
    c.globalCompositeOperation='overlay';c.fillStyle='#ff0717';c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-over';c.globalAlpha=1
   }
   // Fractures radiate away from both faces of the cut.
   const dir=j?1:-1
   c.globalAlpha=sat((t-.27)*6)
   for(let i=0;i<25;i++){
    const [a,b,d,e]=dust[i+j*25],size=unit*(.015+.11*b*b)
    const p=a*w,dx=size*(d-.5),dy=dir*size
    c.beginPath();c.moveTo(p,y);c.lineTo(p+dx*.81,y+dy*.36)
    c.lineTo(p+dx*.19,y+dy*.49);c.lineTo(p+dx*1.22,y+dy)
    c.strokeStyle='#270002';c.lineWidth=.9+e*1.9;c.stroke()
    c.strokeStyle='#fc6326';c.lineWidth=.5+e*.55;c.stroke()
   }
   c.globalAlpha=1
   const edge=c.createLinearGradient(0,y,0,y+dir*(unit*.09))
   edge.addColorStop(0,'#ff390bbb');edge.addColorStop(1,'#ff000000')
   c.fillStyle=edge;c.fillRect(-w,y,3*w,dir*unit*.09)
   c.strokeStyle='#ff160e';c.lineWidth=unit*.014;c.beginPath();c.moveTo(-w,y);c.lineTo(w*2,y);c.stroke()
   c.strokeStyle='#ffefe7';c.lineWidth=unit*.004;c.stroke()
   c.restore()
  }
  c.save();c.globalCompositeOperation='lighter'
  if(t>.34&&t<.84){
   if(direction<0){c.translate(w,0);c.scale(-1,1)}
   const f=(t-.34)*2
   c.globalAlpha=sin(PI*f)
   slash(c,w*f,y,0,w*.72,unit*.007,'#ff5e11')
   slash(c,w*f,y,PI,w*.85,unit*.004,'#fff9cb')
  }
  for(const [a,b,d,j] of dust){
   const q=t-.28-b*.59;if(q<0)continue
   c.globalAlpha=sat(1-q/1.6)
   slash(c,a*w+(j-.5)*u*w*.3,y+unit*((d-.5)*q*1.4+.29*q*q),d*3+q,unit*b*.035,1.4,j>.6?'#ffcf99':color)
  }
  c.restore()
 }
 function render(c,age){
  const t=age-beat
  c.save()
  if(reduced){
   const f=Math.sin(PI*sat(age/2))
   glow(c,x,y,unit*.55,color,.42*f)
   if(k===3)slash(c,0,y,0,w*1.2,unit*.005,color)
   else ball(c,x,y,power*(1+f),k,age,f)
   c.restore();return
  }
  if(t>0){
   const shake=unit*.017*Math.exp(-4.1*t)
   c.translate(shake*sin(115*t),shake*cos(91*t))
  }
  if(k===3){cleave(c,t);c.restore();return}
  if(t<0){
   const f=sat(age/beat)
   draw(c);c.fillStyle='rgba(3,3,17,'+f*f*.62+')';c.fillRect(0,0,w,h)
   rays(c,t,reach*(1-f),f)
   if(k===2&&t>-.1){
    c.fillStyle='#080311';c.fillRect(0,0,w,h)
    slash(c,x,y,0,w,unit*.008,'white');slash(c,x,y,PI,w,unit*.008,'white')
    glow(c,x,y,unit*.16,color,1)
   }else ball(c,x,y,power*(1+.28*sin(f*PI)-f*.77),k,age*2)
   c.restore();return
  }
  const v=sat(t/.95),rad=reach*(.025+v*1.3)
  if(k===2){
   voidCore(c,t)
   drawPieces(c,frame,pieces,t,w,h,reach)
   if(t<1)burst(c,x,y,reach*.19,t)
  }else{
   if(k===0){
    draw(c)
    const f=sin(PI*sat(t/1.95))
    warp(c,unit*(.18+f*.51),-.48*f);pull(c,t,f)
   }else{
    draw(c,1+.19*Math.exp(-t*3.9))
    warp(c,rad*1.15,.94*(1-v)**2);recoil(c,t)
   }
  }
  if(t<.95){
   rays(c,t,k===0?reach*(1-v):rad,1-v)
   c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
   const size=k===0?reach*(1.05-v):rad
   const wave=c.createRadialGradient(0,0,size*.65,0,0,size*1.18)
   wave.addColorStop(0,color+'00');wave.addColorStop(.51,color);wave.addColorStop(.65,'#fffaff');wave.addColorStop(.7,color);wave.addColorStop(1,color+'00')
   c.globalAlpha=k===0?.68*sin(PI*v):(1-v)**1.5;c.fillStyle=wave;c.fillRect(-x,-y,w,h);c.restore()
   glow(c,x,y,reach*1.2,color,(1-v)**3)
  }
  if(k===2){
   for(const [a,b,s,j] of dust){
    const d=reach*((j+t*.48)%1)**2,rot=tau*a
    slash(c,x+cos(rot)*d,y+sin(rot)*d,rot,4+14*b,2*s,s>.5?'#e2abff':color)
   }
  }
  c.restore()
 }
 return render
}

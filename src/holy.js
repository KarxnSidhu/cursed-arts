// Etch two transparent plates once, then tilt and turn them independently.
const {PI,cos,sin,min,max,exp,abs}=Math, tau=2*PI
const sat=v=>min(1,max(v,0)),ease=v=>sat(v)**2*(3-2*sat(v))
const ivory='#fffce4',amber='#ffd26e',ice='#acdcff'
let plates
function etch(inner){
 const plate=document.createElement('canvas')
 plate.width=plate.height=768
 const g=plate.getContext('2d')
 g.translate(384,384);g.lineJoin='round'
 function arc(r,w,col,a=0,b=tau){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(0,0,r,a,b);g.stroke()
 }
 function path(p,w=0,col=ivory){
  g.beginPath()
  for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  if(w){g.lineWidth=w;g.strokeStyle=col;g.stroke()}
  else{g.fillStyle=col;g.fill()}
 }
 if(!inner){
  arc(296,17,'#ffab433d');arc(296,5,ivory);arc(280,2.5,ice);arc(230,4,amber);arc(218,2.5,ivory)
  for(let i=0;i<12;i++){
   arc(310,3,ivory,.055,.47);arc(319,2,amber,.12,.40)
   for(let j=0;j<6;j++){
    if(j)path([241,0,j===3?273:258,0],j===3?6:3,j===3?ivory:amber)
    g.rotate(tau/72)
   }
   path([190,0,267,-15,286,-7,i%3?331:359,0,286,7,267,15,190,0],3)
   path([214,0,269,-7,282,0,269,7],0,amber)
   path([302,0,i%3?345:369,0],5)
  }
 }else{
  arc(197,3,ice);arc(77,4,ivory);arc(65,3,amber);arc(43,3,amber)
  for(let i=0;i<8;i++){
   path([78,-22,186,0,78,22,78,-22],4)
   path([88,0,134,-7,171,0,134,7],0,amber)
   path([17,0,52,-4,76,0,52,4])
   g.rotate(PI/8)
   path([96,0,130,-14,148,0,130,14,96,0],3,ice)
   path([156,0,201,0],4,amber)
   g.rotate(PI/8)
  }
 }
 return plate
}
function ring(c,x,y,r,angle,alpha,tilt){
 if(r<1||alpha<=0)return
 plates??=[etch(false),etch(true)]
 c.save();c.translate(x,y);c.scale(r/384,r*tilt/384)
 c.globalAlpha=sat(alpha);c.rotate(angle);c.drawImage(plates[0],-384,-384)
 c.rotate(-2.4*angle);c.drawImage(plates[1],-384,-384);c.restore()
}
function glow(c,x,y,w,h,col,a){
 if(a<.004||w<1||h<1)return
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=sat(a)
 const l=c.createRadialGradient(0,0,0,0,0,1)
 l.addColorStop(0,ivory);l.addColorStop(.24,col);l.addColorStop(1,col+'00')
 c.fillStyle=l;c.fillRect(-1,-1,2,2);c.restore()
}
function star(c,x,y,s){
 c.beginPath()
 c.moveTo(x,y-s);c.lineTo(x+s*.13,y-s*.11);c.lineTo(x+s*.72,y)
 c.lineTo(x+s*.13,y+s*.11);c.lineTo(x,y+s);c.lineTo(x-s*.13,y+s*.11)
 c.lineTo(x-s*.72,y);c.lineTo(x-s*.13,y-s*.11);c.fill()
}
export function seal(c,w,h,target,r,t,charge,reduced){
 const q=sat(charge),x=target.x,y=target.y
 const rad=r*(.41+.59*ease(q)),height=min(h*.26,rad*.84)*ease(q*1.6),a=reduced?.08*t:.71*t
 c.save()
 c.fillStyle='rgba(10,9,43,'+(.31*q)+')';c.fillRect(0,0,w,h)
 c.globalCompositeOperation='lighter'
 glow(c,x,y,rad*1.53,rad*1.72,'#6240d2',q*.27)
 for(let j of [-1,1]){
  const cy=y+j*height
  glow(c,x,cy,rad*1.26,rad*.32,'#f5ac49',.34*q)
  ring(c,x,cy,rad,j*a,.64+.36*q,.35)
  if(!reduced)ring(c,x,cy+j*rad*.13,rad*.8,-a*j,.42*q,.36)
 }
 c.strokeStyle=ivory
 for(let i=0;i<8;i++){
  const b=i*PI/4+a
  c.globalAlpha=.23*q
  c.lineWidth=1;c.beginPath();c.moveTo(x+rad*.77*cos(b),y-height+rad*.27*sin(b))
  c.lineTo(x+rad*.77*cos(b),y+height+rad*.27*sin(b));c.stroke()
 }
 c.fillStyle=amber
 for(let i=0;i<(reduced?8:54);i++){
  const u=(i*.619+a*.48)%1
  c.globalAlpha=q*sin(PI*u)
  const px=x+rad*.84*cos(a+i*2.37),py=y+height*(1.4-2.8*u)
  if(i%5)c.fillRect(px,py,1.7,rad*.056)
  else star(c,px,py,rad*.052)
 }
 c.globalAlpha=1
 glow(c,x,y,rad*.42,rad*.45,amber,.54+.41*q)
 glow(c,x,y,rad*1.32,rad*.045,ivory,ease((q-.64)/.36))
 c.fillStyle=ivory;star(c,x,y,rad*(.1+.16*q))
 c.restore()
}
export function dissolve(w,h,target,frame,reduced){
 const u=min(w,h),x=max(.04*w,min(.96*w,target.x)),y=max(.07*h,min(.93*h,target.y))
 const reach=max(x,w-x),sx=frame.width/w,sy=frame.height/h
 const seeds=Array.from({length:reduced?35:188},()=>[Math.random(),Math.random(),Math.random(),Math.random()])
 return function render(c,age){
  const t=age-.62
  c.save()
  if(t<0||reduced){
   c.drawImage(frame,0,0,w,h)
   if(t<0)seal(c,w,h,{x,y},u*.38,age*1.8,1,reduced)
   c.globalCompositeOperation='lighter'
   const q=t<0?ease(age/.62):1-ease(t/2.8)
   glow(c,x,y,u*(reduced?.3:.07)*q,h*1.9,amber,reduced?.35:q)
   if(reduced&&t>=0){
    ring(c,x,y,u*.38,t*.14,q*.75,.6)
    c.fillStyle=amber;c.globalAlpha=q*.8
    for(const [a,b,d] of seeds)star(c,x+(a-.5)*u*.45,h*((1+b-t*.18)%1),2+5*d)
   }
   c.restore();return
  }
  // The front travels outwards. Draw the unaffected sides in two blits.
  const radius=reach*(.017+1.02*ease(t/1.15))
  c.fillStyle='#0b0924';c.fillRect(0,0,w,h)
  for(const dir of [-1,1]){
   const edge=x+dir*radius,len=dir===1?w-edge:edge
   if(len<=0)continue
   const left=dir===1?edge:0
   c.drawImage(frame,left*sx,0,len*sx,frame.height,left,0,len,h)
  }
  // Lift image fragments from the moving boundary, preserving their texture.
  for(const [a,b,d,j] of seeds){
   const px=a*w,py=b*h,life=(radius-abs(px-x))/reach+(t>1.15?t-1.15:0)
   if(life<=0||life>1)continue
   const sz=u*(.012+d*.073),side=sz*(1-life)
   c.save();c.globalAlpha=(1-life)**1.3
   c.translate(px+(x-px)*life*.53+sin(j*155+life*4)*u*.17*life,py-h*life*(.37+b))
   c.rotate((j-.5)*life*7)
   const left=min(w-sz,max(0,px-sz*.5)),top=min(h-sz,max(0,py-sz*.5))
   c.drawImage(frame,left*sx,top*sy,sz*sx,sz*sy,-side*.5,-side*.5,side,side*(1+life))
   c.fillStyle=amber;c.fillRect(-side*.5,-side*.5,side,1.5)
   c.restore()
  }
  c.globalCompositeOperation='lighter'
  const beam=u*(.012+.45*ease(t/.3))*(1-ease((t-.55)/1.18))
  if(beam>0){
   const g=c.createLinearGradient(x-beam*1.65,0,x+beam*1.65,0)
   for(const [p,col] of [[0,'#7357ff00'],[.15,'#9891ff85'],[.25,amber],[.34,ivory],[.66,ivory],[.75,amber],[.85,'#9891ff85'],[1,'#7357ff00']])g.addColorStop(p,col)
   c.fillStyle=g;c.fillRect(x-beam*1.65,0,beam*3.3,h)
  }
  glow(c,x,y,w,h,ice,.54*exp(-4*t))
  glow(c,x,y,u,u,'#985eff',.54*exp(-t))
  glow(c,x,y,w,u*.055,ivory,exp(-2*t))
  for(let i=0;i<3;i++){
   const q=sat((t-i*.13)/.86)
   ring(c,x,y,u*(.06+1.47*(1-(1-q)**2)),i+t*.19,.83*(1-q)**2,.32+i*.13)
  }
  for(const [a,b,d,j] of seeds){
   const progress=(b+t*(.22+d*.35))%1
   const px=a*w+sin(j*95+t)*u*.03,py=h*(1-progress)
   c.globalAlpha=sat(1.3-t*.36)*sin(PI*progress)
   c.fillStyle=j<.26?ice:amber
   if(d>.64)star(c,px,py,u*(.004+j*.012))
   else c.fillRect(px,py,1.3,u*(.007+.27*exp(-t*2.5)*j))
  }
  c.restore()
 }
}

const {PI,sin,cos,random,pow}=Math, tau=PI*2
const palettes=[['#1239f5','#008aff','#67faff'],['#f20124','#ff2636','#ffab77'],['#6d09ff','#c126ff','#ffbcff']]
const tex=(size,paint)=>{
 const el=document.createElement('canvas');el.width=el.height=size
 const ctx=el.getContext('2d');ctx.translate(size/2,size/2);paint(ctx);return el
}
function halo(c,x,y,r,colors){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [k,v] of colors)g.addColorStop(k,v)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function ring(c,r,color,w=1){
 c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function ribbon(c,r,start,arc,thickness,ripple,phase,color){
 const n=54;c.beginPath()
 for(let j=0;j<=2*n;j++){
  const u=j<=n?j/n:2-j/n,a=start+arc*u
  const b=r+(j<=n?1:-1)*sin(PI*u)*thickness*(.74+.26*sin(12*a+phase))+ripple*(sin(a*3+phase)*.5+cos(a*8+phase)*.26+sin(a*18+phase)*.14+sin(a*35)*.08+sin(a*86+phase)*.06)
  c.lineTo(cos(a)*b,sin(a)*b)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
// A bank of tapered brush strokes. The centerline and width share the
// same phase so long tails can stay thin when reduced to fingertip size.
function filament(c,a,start,end,bend,width,seed,color){
 c.beginPath()
 const n=32
 for(let j=0;j<=2*n;j++){
  const u=j<=n?j/n:2-j/n
  const f=sin(PI*u),r=start+(end-start)*u
  const noise=.45*sin(8*u+seed)+.12*cos(25*u+3*seed)+.035*sin(72*u+seed)
  const angle=a+bend*u*(2-u)+noise*f*.37
  const span=(j<=n?1:-1)*width*f*(1-u)*(.96+.14*sin(13*u+seed))
  c.lineTo(r*cos(angle)-span*sin(angle),r*sin(angle)+span*cos(angle))
 }
 c.closePath();c.fillStyle=color;c.fill()
}
function sprite([deep,mid,hot],kind){
 const blue=kind===0,red=kind===1
 const orb=tex(448,c=>{
  // Blue has a dense cobalt mantle, Red a burning white center,
  // Purple a dark interior surrounded by a hot, narrow disk.
  halo(c,0,0,215,blue?
   [[0,'#fff'],[.092,'#e0ffff'],[.17,hot],[.29,mid],[.46,'#021586'],[.57,'#153dff'],[.645,'#168aff'],[.676,deep+'bc'],[.82,mid+'11'],[1,deep+'00']]:
   red?[[0,'#fff'],[.1,'#fffdf4'],[.215,'#ffb387'],[.32,'#ff2d16'],[.48,'#b00021'],[.59,'#eb001c'],[.65,'#ff3122'],[.73,deep+'6e'],[1,deep+'00']]:
   [[0,'#0b0326'],[.295,'#170331'],[.36,'#7321bd'],[.414,'#ffd2ff'],[.46,'#d555ff'],[.54,'#5a0cb9'],[.65,mid],[.69,deep+'a5'],[1,deep+'00']])
  c.globalCompositeOperation='lighter'
  for(let i=0;i<63;i++){
   const angle=i*2.4
   c.globalAlpha=.09+random()*.32
   const r=blue?35:red?39:92
   filament(c,angle,r+random()*29,128+random()*35,blue?1.93:red?.34:1.08,2+random()*12,i,i%5?mid:hot)
  }
  c.globalAlpha=.83
  if(!blue&&!red){
   ring(c,89,'#fff7ff',3)
   for(let i=0;i<8;i++)ribbon(c,55+i*4,i*2.72,1.8,1.5,6,i,i%2?'#622aa6':'#392090')
  }
  for(let i=0;i<13;i++)ribbon(c,126+random()*19,i*2,.6+random()*2,1+random()*2,11,i,hot)
 })
 const corona=tex(576,c=>{
  c.globalCompositeOperation='lighter'
  for(let i=0;i<32;i++){
   const a=i*2.4,d=145+random()*105
   c.globalAlpha=.15+random()*.45
   const bend=blue?1.6:red?.15:1.1
   const color=kind===2?(i%2?'#4545ff':'#ff2192'):mid
   filament(c,a,119,d,bend,8+random()*16,i,color)
   c.globalAlpha+=.15
   filament(c,a,125,d+15,bend,2+random()*3,i,hot)
   if(i%2===0)ribbon(c,143+random()*54,a,.45+random()*1.5,1.4,19,i,mid)
  }
  for(let i=0;i<170;i++){
   const a=random()*tau,r=random()*120+133
   c.globalAlpha=random()*.94;c.fillStyle=random()>.4?hot:mid
   c.fillRect(r*cos(a),r*sin(a),random()*3.5,random()*4)
  }
 })
 const glow=tex(384,c=>halo(c,0,0,192,[[0,mid],[.19,deep+'ec'],[.33,deep+'76'],[.55,deep+'2f'],[1,deep+'00']]))
 const spec=tex(96,c=>halo(c,0,0,48,[[0,'white'],[.18,hot],[.45,mid+'63'],[1,deep+'00']]))
 return {orb,corona,glow,spec}
}
const sprites=palettes.map(sprite)
const dust=Array.from({length:220},()=>[random(),random(),random(),random()])
const draw=(c,img,r)=>c.drawImage(img,-r,-r,2*r,2*r)
export function motes(c,w,h,t){
 c.save();c.globalCompositeOperation='lighter'
 for(const [a,b,d,e] of dust){
  c.globalAlpha=(.5+.5*sin(t*(1+d)+e*40))*.75
  c.fillStyle=e>.4?'#fcd9fb':'#9db6ff'
  c.fillRect(a*w+sin(t*.4+b*80)*12,h-((b*h+t*(4+d*12))%h),.5+d*1.7,.6+d*2)
 }
 c.restore()
}
export function ball(c,x,y,r,k,t,alpha=1){
 const {orb,glow,corona,spec}=sprites[k],[deep,mid,hot]=palettes[k]
 const s=t*(k===1?-1:1)
 c.save();c.translate(x,y);c.globalAlpha=alpha
 c.globalCompositeOperation='lighter'
 draw(c,glow,(5+.17*sin(4*t))*r)
 c.save();c.rotate(s*.91);c.globalCompositeOperation='source-over';draw(c,orb,r*1.55);c.restore()
 // Counter-rotating plasma filaments and a moving ring of compressed air.
 c.save();c.rotate(s*1.26);draw(c,corona,r*2.03)
 c.rotate(-s*2.45);c.globalAlpha=alpha*.58;draw(c,corona,r*(2.1+.105*sin(s*3)));c.restore()
 const f=(t*(k===1?1.26:.85))%1
 if(k===1){
  c.globalAlpha=alpha*.59*(1-f)
  ring(c,r*(1+f*1.13),hot,r*.036*(1-f)+.35)
 }else if(k===2){
  for(let j=0;j<2;j++){
   c.save();c.rotate(s*.26+j*1.43);c.scale(1,.285)
   c.globalAlpha=alpha*.83
   ribbon(c,r*1.73,s+j*PI,4.3,r*.048,r*.13,s,j?'#789aff':'#ff76df')
   c.restore()
  }
 }
 // Directional trails accelerate into Blue and decay outward from Red.
 for(let i=0;i<43;i++){
  const [a,b,d,e]=dust[i],phase=(t*(.31+.51*e)+a)%1
  const q=k===0?1-phase:phase,ang=b*tau+(k===1?.13:1.54)*q+s*.28
  const dist=r*(.91+(k===0?Math.sqrt(q):q*(2-q))*(1.05+e*1.32))
  const u=cos(ang),v=sin(ang),px=u*dist,py=v*dist
  c.globalAlpha=alpha*sin(q*PI)
  if(i<17){
   const tail=r*(.07+.36*d)*(k===0?1:-1),twist=k===1?.08:.82
   const w=.25+.015*r*d
   c.fillStyle=i%3?hot:mid
   c.beginPath();c.moveTo(px+w*v,py-w*u);c.lineTo(px+(u-twist*v)*tail,py+(v+twist*u)*tail)
   c.lineTo(px-w*v,py+w*u);c.fill()
  }
  const size=(.032+d*.089)*r
  c.drawImage(spec,px-size,py-size,2*size,2*size)
 }
 c.globalAlpha=alpha*(.76+.09*sin(6*t))
 if(k===2)c.translate(0,-.625*r)
 c.save();c.scale(1,.036);draw(c,spec,(k===1?4.6:3.35)*r);c.restore()
 c.rotate(-.38);c.scale(.09,1);draw(c,spec,(k===2?.72:1.12)*r)
 c.restore()
}
export function pulse(c,x,y,r,t,strength=1){
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 c.globalAlpha=strength*.17;ring(c,r,'#c046ff',7);c.globalAlpha=strength*.68;ring(c,r,'#ffcfff',1.2)
 c.rotate(t*.39)
 for(let j=0;j<3;j++){
  c.beginPath()
  for(let i=j;i<150;i+=3){
   const [a,b,d,e]=dust[i],p=a*tau,l=r*(1+pow(d,5)*.21)
   const u=cos(p),v=sin(p)
   c.moveTo(u*r+(e-.5)*4,v*r+(b-.5)*4);c.lineTo(u*l,v*l)
  }
  c.globalAlpha=strength*(.35+.24*j)
  c.strokeStyle=['#875fff','#d991ff','#fffaff'][j];c.lineWidth=.7+j*.18;c.stroke()
 }
 c.restore()
}
export function burst(c,x,y,r,age){
 if(age>=1||age<0)return
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.globalAlpha=(1-age)**3
 draw(c,sprites[2].glow,r*9);draw(c,sprites[2].spec,r*6)
 c.globalAlpha=(1-age)**2
 for(let i=0;i<120;i++){
  const [a,b,d,e]=dust[i],p=tau*a,l=r*(.5+8*age*(.35+b))
  c.strokeStyle=e>.5?'#ffcfff':'#a274ff';c.lineWidth=d*2
  c.beginPath();c.moveTo(l*cos(p),l*sin(p));c.lineTo(l*cos(p)*(1+.3*b),l*sin(p)*(1+.3*b));c.stroke()
 }
 c.restore()
}
export function wake(c,x,y,r,k,f){
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.globalAlpha=.55*f
 draw(c,sprites[k].spec,r*1.7);draw(c,sprites[k].glow,r*1.2);c.restore()
}

// Front entrance in bus coordinates. The driver sits on the right.
const vestibule=new T.Group(),riders=new T.Group()
scene.add(vestibule,riders)
const fixture=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,vestibule)
fixture(0,.25,-3.6,2.55,.22,3,0x465459)
fixture(0,2.64,-3.6,2.55,.18,3,0xddd9c5)
fixture(-1.22,.37,-3.8,.1,.04,1.85,gold)
const leaves=[]
for(const side of [-1,1]){
 const post=-3.8+side*.96
 fixture(-1.22,1.45,post,.14,2.25,.16,steel)
 fixture(-1.18,1.4,post,.07,2.1,.06,gold)
 const panel=new T.Group();vestibule.add(panel);leaves.push(panel)
 for(const edge of [-1,1])box(0,1.4,edge*.43,.065,2.1,.065,steel,panel)
 box(0,.56,0,.07,.42,.9,steel,panel)
 box(.05,1.2,0,.055,.055,.9,gold,panel)
}
fixture(-.73,1,-2.88,.07,1.36,.07,gold)
fixture(-.73,1.33,-2.88,.3,.41,.19,0x163945)
fixture(-.73,1.36,-2.98,.23,.24,.03,0x56e1ca)
const heads=new T.SphereGeometry(1,12,8)
function person(i){
 const p=new T.Group();riders.add(p)
 const skin=[0xd1976a,0xf2bc8b,0xc18b6c,0xe9ad84,0xb47f60][i%5]
 const coat=[0xdb5542,0x11857d,0xffb342,0x44689b,0xb67798][i%5]
 const part=(...args)=>box(...args,p)
 function oval(x,y,z,w,h,d,color){
 const m=new T.Mesh(heads,materials[color]??=new T.MeshLambertMaterial({color}))
 m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m)
 }
 oval(0,1.59,0,.144,.178,.15,skin)
 oval(0,1.69,-.03,.15,.112,.156,0x29222a)
 oval(0,1.58,-.09,.15,.15,.082,0x29222a)
 for(const k of [-1,1])part(.055*k,1.6,.14,.022,.026,.015,0x242431)
 part(0,1.45,0,.14,.15,.14,skin)
 part(0,1.135,0,.4,.56,.235,coat)
 part(0,1.14,-.155,.32,.4,.14,steel)
 p.limbs=[]
 for(const k of [-1,1]){
 for(const arm of [false,true]){
 const joint=new T.Group();joint.position.set(k*(arm?.255:.107),arm?1.35:.89,0);p.add(joint)
 if(arm){
 box(0,-.17,0,.112,.36,.15,coat,joint);box(0,-.455,0,.094,.24,.11,skin,joint)
 }else{
 box(0,-.39,0,.17,.78,.19,steel,joint);box(0,-.81,.03,.17,.12,.26,0x222333,joint)
 }
 p.limbs.push([joint,arm?-k:k])
 }
 }
 p.scale.setScalar(.94+.035*(i%4))
 return p
}
// Door geometry and people share the cab's coordinate system.
// z=-3.8 at the front entrance, z=.85 at the centre exit.
const unit=t=>clamp(t,0,1)
const people=Array.from({length:star?17:10},(_,i)=>person(i))
const entry=new T.Group()
vestibule.add(entry)
for(const side of [-1,1]){
 const panel=new T.Group();entry.add(panel)
 for(const edge of [-1,1])box(0,1.4,edge*.43,.075,2.16,.065,steel,panel)
 box(0,.55,0,.07,.4,.91,steel,panel)
 box(.05,1.2,0,.055,.055,.9,gold,panel)
 const post=.85+side*.97
 fixture(-1.22,1.45,post,.12,2.28,.14,steel)
 fixture(-1.13,1.4,post,.065,2.13,.065,gold)
}
fixture(0,.25,2.1,2.55,.22,8.45,0x465459)
fixture(0,2.64,2.1,2.55,.18,8.45,0xddd9c5)
for(const [z,length] of [[-1.48,2.55],[4.03,4.2]]){
 fixture(-1.24,.72,z,.1,.8,length,0x197879)
 fixture(-1.24,2.42,z,.1,.28,length,steel)
 fixture(-1.19,1.25,z,.055,.055,length,gold)
}
fixture(1.22,.72,.7,.1,.8,10,0x187778)
for(let j=0;j<5;j++){
 const z=1.98+j*.85
 for(const k of [-1,1]){
 fixture(k*.84,.7,z,.62,.14,.59,0x286b96)
 fixture(k*.84,1.08,z+.27,.62,.83,.14,0x31638a)
 }
}
fixture(-1.21,.37,.85,.1,.045,1.9,gold)
const doors=[{id:'front',name:'Front',key:'F',panels:leaves,z:-3.8},{id:'middle',name:'Middle',key:'M',panels:entry.children,z:.85}]
const flows=star?[[3,0],[3,1],[2,2],[2,2],[2,2],[2,2],[3,3],[0,5]]:[[3,0],[3,1],[2,2],[2,2],[0,5]]
const span=(n)=>n?3.1+(n-1)*1.15:0
let look=-1,notice='',noticeTime=0
function resetDoors(){
 look=-1;noticeTime=0
 for(const d of doors)Object.assign(d,{open:false,fraction:0,time:0})
}
function atBay(){
 if(free||finished)return false
 const offset=stopOffset(stops[stop][0])
 return Math.abs(offset.forward)<6.2&&Math.abs(offset.side)<1.37&&Math.cos(offset.heading)>.98
}
function toggleDoor(i){
 if(menu.open||finished)return
 const d=doors[i]
 function warn(s){notice=s;noticeTime=1.7}
 if((!free&&!atBay())||Math.abs(v)>.15)return warn(free?'Brake before opening':'Stop in the yellow bay first')
 if(!free&&d.open&&d.time<span(flows[stop][i]))return warn('Wait for the doorway to clear')
 if(!d.open&&d.fraction>0)return
 v=0;noticeTime=0;view=1
 d.open=!d.open
 boarding=1
}
function focusMirror(i){
 if(menu.open||finished)return
 view=1;look=look===i?-1:i
}
doors.forEach((d,i)=>{
 $(d.id).onclick=()=>toggleDoor(i)
 $(d.id+'Mirror').onclick=()=>focusMirror(i)
})
function passengerService(dt){
 const demand=free?[0,0]:flows[stop]
 noticeTime-=dt
 let complete=true
 doors.forEach((d,i)=>{
  d.fraction=unit(d.fraction+(d.open?1:-1)*dt/1.05)
  const f=d.fraction*d.fraction*(3-2*d.fraction)
  d.panels.forEach((panel,j)=>panel.position.set(-1.22-.08*f,0,d.z+(j?1:-1)*(.46+f*.96)))
  const total=span(demand[i])
  if(d.fraction===1&&d.open)d.time=Math.min(total,d.time+dt)
  const busy=d.time<total
  if(busy||d.fraction>0||d.open)complete=false
  const btn=$(d.id)
  const status=d.open?(d.fraction<1?'Opening':busy?(i?'Exiting':'Boarding'):'Close'):d.fraction?'Closing':'Open'
  btn.lastElementChild.textContent=status
  btn.classList.toggle('lit',d.open)
  btn.setAttribute('aria-pressed',String(d.open))
  $(d.id+'Mirror').classList.toggle('lit',look===i)
 })
 const front=doors[0],exit=doors[1]
 const entered=flows.slice(0,stop).reduce((a,b)=>a+b[0],0)
 const departed=entered-passengers
 let count=passengers
 const origin=busPose()
 const facing=origin.a+angle
 vestibule.position.set(origin.x+Math.sin(facing),0,origin.z-Math.cos(facing))
 vestibule.rotation.y=-facing
 riders.position.copy(vestibule.position);riders.rotation.copy(vestibule.rotation)
 if(free){
  for(const p of people)p.visible=false
  if(complete)boarding=0
  return {count:0,complete:false,message:''}
 }
 const goal=stops[stop][0]
 const curb=star?stopPose(goal).curb-.55-stopOffset(goal).side:-14.15-x
 people.forEach((p,i)=>{
  const gettingOn=i>=entered&&i<entered+demand[0]
  const gettingOff=i>=departed&&i<departed+demand[1]
  p.visible=i>=departed&&i<entered+demand[0]
  if(!p.visible)return
  const slot=i%5,seat=[.67,.36,2.05+slot*.85]
  let pos=seat,face=Math.PI,stride=0
  if(gettingOn||gettingOff){
   const j=i-(gettingOn?entered:departed)
   const t=unit(((gettingOn?front:exit).time-j*1.15)/3.1)
   const spot=star?stopPoint(goal,stopPose(goal).curb-.85,3+j*.82):{x:-14.15,z:-goal-3-j*.82}
   const wait=vestibule.worldToLocal(new T.Vector3(spot.x,0,spot.z))
   const path=gettingOn?[
    [wait.x,0,wait.z],[curb,0,-3.8],[-1.52,.06,-3.8],[-.86,.36,-3.8],[-.14,.36,-3.7],
    [-.06,.36,-1.8],[.12,.36,seat[2]],seat
   ]:[seat,[.18,.36,seat[2]],[.09,.36,.85],[-.66,.36,.85],[-1.32,.22,.85],
      [curb,0,.85],[curb,0,2.75+j*.8],[curb,0,5+j*.8]]
   const u=t*(path.length-1),k=Math.min(path.length-2,Math.floor(u))
   const a=path[k],b=path[k+1]
   pos=a.map((q,n)=>q+(b[n]-q)*(u-k))
   if(t<1)face=Math.atan2(b[0]-a[0],b[2]-a[2])
   if(t>0&&t<1)stride=Math.sin(t*pi*10)*.46
   if(gettingOn&&t>=.5)count++
   if(gettingOff&&t>=.58)count--
  }
  p.position.set(...pos);p.rotation.y=face
  for(const [joint,sign] of p.limbs)joint.rotation.x=stride*sign
 })
 const pending=doors.filter((d,i)=>!d.open&&!d.fraction&&d.time<span(demand[i])).map(d=>d.name.toLowerCase())
 const active=doors.some((d,i)=>d.open&&d.time<span(demand[i]))
 const message=noticeTime>0?notice:pending.length?'Open '+pending.join(' + ')+' door'+(pending.length>1?'s':''):
 active?'Passengers moving':doors.some(d=>d.open)?'Clear • Close doors':'Doors closing'
 return {count,complete,message}
}
// Render mirrored views of the actual entrance and aisle, using the same WebGL context.
const mirrorCam=new T.PerspectiveCamera(78,1.6,.06,30)
let lastMirror=-1
function renderMirrors(t){
 if(view!==1||t-lastMirror<(boarding?50:105))return
 lastMirror=t
 const ratio=renderer.getPixelRatio(),w=Math.min(320,renderer.domElement.width),h=Math.floor(w/1.6)
 renderer.setScissorTest(true)
 renderer.setScissor(0,0,w/ratio,h/ratio)
 renderer.setViewport(0,0,w/ratio,h/ratio)
 for(const [i,d] of doors.entries()){
  const eye=new T.Vector3(.88,2.4,i?-1.1:-4.79)
  const target=new T.Vector3(-1.18,1.14,d.z)
  mirrorCam.position.copy(vestibule.localToWorld(eye))
  mirrorCam.lookAt(vestibule.localToWorld(target))
  renderer.render(scene,mirrorCam)
  const canvas=$(d.id+'Glass'),ctx=canvas.getContext('2d')
  ctx.setTransform(-1,0,0,1,canvas.width,0)
  ctx.drawImage(renderer.domElement,0,renderer.domElement.height-h,w,h,0,0,canvas.width,canvas.height)
 }
 renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
}

const dash=$('cab'),g=dash.getContext('2d')
let steer=0
function updateCab(dt,service){
 const driving=view===1,serving=driving&&look>=0
 const fov=serving?82:65
 if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 document.body.classList.toggle('driver',driving)
 document.body.classList.toggle('serving',serving)
 player.visible=!driving&&!serving
 vestibule.visible=driving
 dash.hidden=!driving||serving
 steer+=((pad.steer||Number(keys.has('d'))-Number(keys.has('a')))*1.5-steer)*Math.min(1,dt*7)
 if(!driving&&!serving)return
 const origin=serving?new T.Vector3(1.07,1.82,-4.39):new T.Vector3(.63,1.97,-4.24)
 const target=serving?new T.Vector3(-1.15,1.35,doors[look].z):new T.Vector3(.63,1.8,-19)
 for(const p of [origin,target])p.applyQuaternion(vestibule.quaternion).add(vestibule.position)
 cam.position.copy(origin);cam.lookAt(target)
 if(serving)return
 const w=innerWidth,h=innerHeight,res=Math.min(devicePixelRatio,1.6)
 if(dash.width!==Math.round(w*res)||dash.height!==Math.round(h*res)){
 dash.width=Math.round(w*res);dash.height=Math.round(h*res);g.setTransform(res,0,0,res,0,0)
 }
 g.clearRect(0,0,w,h)
 const rect=(x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,a,b,r);g.fill()}
 function line(x,y,a,b,c,l){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
 const black='#10161e',rim='#33404a',mint='#68e6d3'
 const touch=getComputedStyle(document.getElementById('touch')).display!=='none'
 const size=Math.min(w/800,h/540),cx=w*.54,top=touch?h-Math.min(105,h*.17):h-154*size
 rect(0,0,w,14,black);rect(0,12,w,5,rim)
 for(const k of [0,1]){
 line(k*w,0,k*w+(k?-1:1)*w*.042,top+40,black,w*.045)
 line(k*w,0,k*w+(k?-1:1)*w*.042,top+40,rim,w*.022)
 line((.12+k*.45)*w,top+5,(.22+k*.45)*w,top-12,black,5)
 line((.11+k*.45)*w,top-10,(.39+k*.45)*w,top-16,black,5)
 }
 rect(0,top,w,h-top,'#3c4953');rect(0,top+7,w,h-top,'#202933')
 if(touch)return
 g.save();g.translate(cx,top);g.scale(size,size)
 rect(-195,-12,390,132,black,32);rect(-185,-4,370,116,'#25323c',28)
 rect(-177,2,354,105,'#0b131a',24)
 function label(text,x,y,font,color='white'){
 g.fillStyle=color;g.font='bold '+font+'px Arial';g.textAlign='center';g.fillText(text,x,y)
 }
 for(const k of [-1,1]){
 g.save();g.translate(k*101,60)
 for(let j=0;j<=32;j++){
 const a=pi*(.78+j*1.44/32)
 const tick=(j%4?38:34)
 line(Math.cos(a)*tick,Math.sin(a)*tick,Math.cos(a)*43,Math.sin(a)*43,j>26?'#ff7949':mint,2)
 }
 const a=pi*(.78+1.44*Math.abs(v)/(k<0?23:32))
 line(0,0,Math.cos(a)*34,Math.sin(a)*34,'#ff9343',3)
 label(k<0?'KM/H':'RPM',0,24,10)
 g.restore()
 }
 label(Math.round(Math.abs(v)*3.6),0,39,33,mint)
 label((v<0?'R':v===0?'N':'D')+'   •   '+routeNumber,0,55,12)
 rect(-310,14,106,73,black,8);rect(-303,21,92,59,'#124448',4)
 label('ON BOARD',-257,39,11,mint);label(service.count,-257,68,26)
 for(let j=0;j<3;j++){
 rect(212+j*37,28,31,43,black,5)
 rect(215+j*37,31,25,33,(v<0?0:v===0?1:2)===j?'#167f76':rim,4)
 label(['R','N','D'][j],227+j*37,53,14)
 }
 g.translate(0,197);g.scale(.8,.8);g.rotate(steer)
 for(const [r,l,c] of [[149,25,'#070b10'],[149,18,'#28323a'],[149,11,'#171e26']]){
 g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(0,0,r,0,2*pi);g.stroke()
 }
 for(const k of [-1,1]){
 line(0,0,k*138,-55,black,37);line(0,-6,k*132,-58,rim,18)
 }
 rect(-64,-77,128,115,black,27);rect(-53,-71,106,90,rim,22);label('ENVIRO500',0,-54,13)
 g.restore()
}
restart()
if(new URLSearchParams(location.search).has('free')){
 placeAtStop(stops.at(-1)[0]);freeDrive()
}
requestAnimationFrame(frame)

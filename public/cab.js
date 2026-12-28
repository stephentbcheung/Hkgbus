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
const people=Array.from({length:7},(_,i)=>person(i))
const unit=t=>clamp(t,0,1)
function passengerService(){
 const off=[0,1,2,2,5][stop],on=[3,3,2,2,0][stop]
 const duration=3.1+(on+off-1)*.85
 const open=unit(Math.min(boarding,duration-boarding)/.55)
 leaves.forEach((p,i)=>p.position.set(-1.22,0,-3.8+(i?1:-1)*(.46+open*.84)))
 vestibule.position.set(x+Math.sin(angle),0,-y-Math.cos(angle));vestibule.rotation.y=-angle
 riders.position.copy(vestibule.position);riders.rotation.copy(vestibule.rotation)
 const kerb=-14.1-x
 let count=passengers
 people.forEach((p,i)=>{
 const leaving=i<off,step=(boarding-.55-i*.85)/1.85
 const t=unit(step),slot=i-off
 p.visible=i<on+off&&(leaving?step>0:step<1)
 if(!p.visible&&i>=on+off)return
 const waitingZ=y-stops[stop][0]-slot*.76-2
 const progress=leaving?1-t:t
 const z=leaving?-3.8-Math.max(0,t-.55)*3.4:waitingZ+(-3.8-waitingZ)*unit(t*2)
 const localX=kerb+(.15-kerb)*progress
 p.position.set(localX,.36*unit((localX+1.7)*2),z)
 p.rotation.y=leaving?-pi/2:pi/2
 if(step>=.62)count+=leaving?-1:1
 const stride=step>0&&step<1?Math.sin(t*pi*6)*.46:0
 for(const [joint,sign] of p.limbs)joint.rotation.x=stride*sign
 })
 const message=boarding<.55?'Doors opening':boarding>duration-.55?'Doors closing':boarding<.55+off*.85?'Getting off':'Boarding'
 return {duration,open,count,message:message+'   •   '+count+' on board'}
}
const dash=$('cab'),g=dash.getContext('2d')
let steer=0
function updateCab(dt,service){
 const driving=view===1,serving=boarding>0
 document.body.classList.toggle('driver',driving)
 document.body.classList.toggle('serving',serving)
 player.visible=!driving&&!serving
 vestibule.visible=serving
 dash.hidden=!driving||serving
 steer+=((Number(keys.has('d'))-Number(keys.has('a')))*1.5-steer)*Math.min(1,dt*7)
 if(!driving&&!serving)return
 const origin=serving?new T.Vector3(.96,1.63,-3.62):new T.Vector3(.63,1.97,-4.24)
 const target=serving?new T.Vector3(-1.35,1.32,-3.8):new T.Vector3(.63,1.8,-19)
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
 const size=Math.min(w/800,h/540),cx=w*.54,top=h-154*size-(touch?72:0)
 rect(0,0,w,14,black);rect(0,12,w,5,rim)
 for(const k of [0,1]){
 line(k*w,0,k*w+(k?-1:1)*w*.042,top+40,black,w*.045)
 line(k*w,0,k*w+(k?-1:1)*w*.042,top+40,rim,w*.022)
 line((.12+k*.45)*w,top+5,(.22+k*.45)*w,top-12,black,5)
 line((.11+k*.45)*w,top-10,(.39+k*.45)*w,top-16,black,5)
 }
 rect(0,top,w,h-top,'#3c4953');rect(0,top+7,w,h-top,'#202933')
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
 label((v<0?'R':v===0?'N':'D')+'   •   K8',0,55,12)
 rect(-310,14,106,73,black,8);rect(-303,21,92,59,'#124448',4)
 label('ON BOARD',-257,39,11,mint);label(passengers,-257,68,26)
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
restart();requestAnimationFrame(frame)




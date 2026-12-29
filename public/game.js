'use strict'
const ferryCollisions=texturedFerry?createFerryCollisions():null
const ferryFootprints=texturedFerry?createFerryFootprints():null
const ferrySceneModels=texturedFerry?(detailedFerry?[...ferryModels,...ferryDetailModels]:ferryModels):[]
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.12,490)
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true})
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight,false)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize=resize;resize()
scene.background=new T.Color(0xffe7cc)
scene.fog=new T.FogExp2(0xffe4cd,.0068)
scene.add(new T.HemisphereLight(0xfffaff,0xbbabbe,1.85))
const sun=new T.DirectionalLight(0xffdfaa,2.1)
sun.position.set(100,90,-45);scene.add(sun)
let seed=1923
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(rand()*a.length)],pi=Math.PI
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
const cube=new T.BoxGeometry(),dummy=new T.Object3D(),batch=[],materials={}
function box(x,y,z,w,h,d,color,parent){
 if(!parent){batch.push([x,y,z,w,h,d,color]);return}
 const obj=new T.Mesh(cube,materials[color]??=new T.MeshLambertMaterial({color}))
 obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
}
function bake(){
 const m=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),batch.length)
 batch.forEach(([x,y,z,w,h,d,col],i)=>{
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix()
 m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(col))})
 scene.add(m);batch.length=0
}
const xs=[-132,-3,61,119],ys=[-609,-534,-443,-307,-200,-105,4,107,173,308,420,533]
const xnames=['Shanghai St','Nathan Rd','Sai Yeung Choi','Tung Choi St']
const width=i=>i===1?10:5.3,depth=i=>i===6||i===8?8:5
// Build repeated window textures for the surveyed facade outlines.
const facades=['#d5c6b1','#aca8a6','#c28571','#84a4aa','#c6b89a','#d6cfbd','#98a8b3','#d7a191'].map((wall,i)=>{
 const map=paint(256,256,(g,w,h)=>{
 g.fillStyle=wall;g.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=32){
 g.fillStyle='#39384a44';g.fillRect(x,y,32,6)
 g.fillStyle=pick(['#405261','#647988','#374358','#ffd992','#798999','#41556a'])
 g.fillRect(x+2,y+10,29,i%3?38:50)
 g.fillStyle='#c3e3f34d';g.fillRect(x+3,y+12,26,12)
 g.fillStyle='#242638';g.fillRect(x+2,y+10,29,3)
 g.fillStyle=wall;g.fillRect(x+15,y+10,2,38)
 if(rand()<.32){g.fillStyle='#555767';g.fillRect(x+6,y+45,23,16);g.fillStyle='#e6e1cf';g.fillRect(x+5,y+43,22,13);g.fillStyle='#858684';g.fillRect(x+7,y+45,12,9)}
 }})
 map.wrapS=map.wrapT=T.RepeatWrapping
 return {map,pos:[],uv:[]}
})
if(!star){
for(const [height,ring] of blocks){
 const {map,pos,uv}=pick(facades)
 for(let i=0;i<ring.length;i++){
 const [x,y]=ring[i],[X,Y]=ring[(i+1)%ring.length]
 const u=Math.max(.125,Math.round(Math.hypot(X-x,Y-y)/1.8)/8),v=Math.round(height/3.1)/4
 pos.push(x,0,-y,X,0,-Y,X,height,-Y,x,0,-y,X,height,-Y,x,height,-y)
 uv.push(0,0,u,0,u,v,0,0,u,v,0,v)
 }
}
for(const {map,pos,uv} of facades){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({map,side:T.DoubleSide})))
}
}
const road=0x424452,white=0xf1eee0,gold=0xffbd29,steel=0x384252
const pier=star?makePierRoute(T):null
const survey=star?createSurveyMap(surveyData):null
const stopArrows=star?createStopArrows(surveyData):null
if(!star){
box(0,-.23,0,850,.4,1800,0xbcb4ad)
for(const [i,x] of xs.entries()){
 const w=width(i)
 box(x,-.06,38,w*2,.13,1160,road)
 for(const side of [-1,1]){
 for(let y=-610;y<535;y+=6){
 if(star&&i===1&&y<60)continue
 if(ys.some((v,j)=>Math.abs(v-y)<depth(j)+3))continue
 if(i===1)for(const k of [3.4,6.7])box(x+side*k,.021,-y,.13,.02,2.6,white)
 box(x+side*.16,.023,-y,.11,.02,6,white)
 for(const k of [.18,.48])box(x+side*(w-k),.025,-y,.13,.02,6,gold)
 box(x+side*(w+.18),.09,-y,.36,.24,6,0xddd6c9)
 }
 }
}
for(const [j,y] of ys.entries()){
 const d=depth(j)
 box(-6,-.05,-y,266,.13,2*d,road)
 for(let x=-132;x<120;x+=6){
 if(xs.some((v,i)=>Math.abs(v-x)<width(i)+3))continue
 box(x,.03,-y,3,.02,.14,white)
 for(const sign of [-1,1])box(x,.03,-y+sign*(d-.28),6,.02,.19,gold)
 }
 for(const [i,x] of xs.entries()){
 const w=width(i)
 for(const sign of [-1,1]){
 for(let k=-w+1;k<w;k+=1.05)box(x+k,.04,-y+sign*(d+2),.45,.02,3,gold)
 const xx=x+sign*(w+1),z=-y+sign*(d+1)
 box(xx,2,z,.14,4,.14,steel);box(xx,3.3,z,.48,1.4,.44,0x131a22)
 box(xx,3,z,.29,.29,.48,0x28ffad)
 }
 }
}
bake()
}
const shops=['龍城藥房','九龍冰室','旺角珠寶','港式茶餐廳','金華餅家','新星酒店','海鮮酒家','香港眼鏡','永安押','潮州粉麵','美都髮廊','彌敦電器']
const labels=shops.map((str,i)=>{
 const bg=['#d33132','#037a72','#253563','#ffbe35','#ac243d','#197794'][i%6],fg=i%6===3?'#8c151f':'#fff3c6'
 return [0,1].map(vertical=>{
 const map=paint(vertical?128:512,vertical?512:128,(g,w,h)=>{
 g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(6,6,w-12,h-12)
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold 86px sans-serif'
 if(vertical)[...str].forEach((c,j)=>g.fillText(c,64,(j+.5)*490/str.length+14))
 else g.fillText(str,256,68,465)
 })
 return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 })
})
const signs=[]
const plane=new T.PlaneGeometry()
function board(x,y,z,w,h,rot,mat,parent=scene){
 const m=new T.Mesh(plane,mat);m.scale.set(w,h,1);m.rotation.y=rot;m.position.set(x,y,z);parent.add(m)
}
if(star){
 createWaterfront()
 if(texturedFerry)addFerryModels(ferrySceneModels,ferryCollisions,ferryFootprints)
}
else{
for(const [i,x] of xs.entries())for(const side of [-1,1]){
 const w=width(i)
 for(let y=-623;y<560;y+=9){
 if(star&&i===1&&y<60)continue
 if(ys.some((v,j)=>Math.abs(v-y)<depth(j)+4))continue
 const xx=x+side*(w+2.6),z=-y,shop=pick(labels)
 box(xx+side*1.5,2.6,z,3,5.3,8.95,0x595665)
 box(xx,2,z,.14,3.6,8.6,0x283845)
 for(let k=-4;k<=4;k+=2){
 box(xx-side*.15,1.75,z+k,.23,3.5,.13,steel)
 box(xx-side*.09,2.8,z+k,.13,.23,1.8,0xffd28e)
 }
 box(xx-side*.5,3.5,z,1.4,.18,9,0xddd7c2)
 board(xx-side*.21,4.48,z,8.9,1.8,-side*pi/2,shop[0])
 if(rand()<.58){
 const h=6+rand()*6
 box(xx-side*.8,h,z,1.95,5.7,.28,steel)
 for(const d of [-1,1])board(xx-side*.8,h,z+d*.15,1.85,5.6,d===1?0:pi,shop[1])
 }
 if(rand()<.42){
 const px=x+side*(w+.65)
 box(px,3.4,z,.15,6.8,.15,steel);box(px-side,6.75,z,2.1,.15,.18,steel)
 box(px-side*2,6.65,z,.85,.16,.42,white)
 for(let k=-3;k<=3;k+=3)box(px,.54,z+k,.09,1.1,.09,steel)
 for(let k of [.45,.96])box(px,k,z,.08,.08,6,steel)
 }
 }
}
for(let j=star?7:1;j<ys.length;j+=3){
 const z=-ys[j]+14
 box(-14,3.85,z,.2,7.7,.2,steel);box(-10,7.7,z,8,.18,.2,steel)
 board(-9,7.7,z+.15,7,2.1,0,new T.MeshBasicMaterial({map:paint(512,160,g=>{
 g.fillStyle='#116352';g.fillRect(0,0,512,160);g.strokeStyle='white';g.lineWidth=5;g.strokeRect(5,5,502,150)
 g.fillStyle='white';g.font='bold 55px Arial';g.fillText('↑  太子   Prince Edward',24,67,460)
 g.font='42px Arial';g.fillText('    彌敦道   Nathan Road',28,128,450)
 })}))
}
bake()
}
function plate(str,bg,fg){
 return new T.MeshBasicMaterial({map:paint(256,64,g=>{
 g.fillStyle=bg;g.fillRect(0,0,256,64);g.fillStyle=fg;g.font='bold 57px Arial';g.textAlign='center';g.fillText(str,128,53,243)
 })})
}
function vehicle(color,bus=false){
 const group=new T.Group();scene.add(group)
 const part=(...args)=>box(...args,group)
 const dark=0x172334
 if(bus){
 part(0,2.15,0,2.45,4,10,color)
 for(let y of [1.8,3.45]){
 part(0,y,0,2.48,1,10.04,dark)
 for(let z=-4.7;z<5;z+=1.5)part(0,y,z,2.49,1,.09,steel)
 }
 board(0,2.7,5.04,1.9,.5,0,plate('1A   旺角','#111827','#ffb921'),group)
 }else{
 part(0,.67,0,1.86,.78,4.54,color)
 part(0,1.03,0,1.77,.18,4.28,color)
 part(0,1.32,.08,1.66,.62,2.52,dark)
 part(0,1.66,.08,1.69,.12,2.55,color)
 for(let z of [-1.14,.03,1.29])part(0,1.33,z,1.69,.59,.1,color)
 for(let i of [-1,1]){
 part(.95*i,1.16,-.96,.24,.14,.21,color)
 part(.63*i,.8,2.28,.49,.27,.07,0x731628)
 part(.63*i,.84,2.32,.43,.09,.03,0xff5542)
 part(.62*i,.82,-2.28,.52,.21,.04,white)
 }
 part(0,.44,2.28,1.86,.16,.12,steel);part(0,.97,2.29,1.72,.04,.03,white)
 }
 for(const i of [-1,1])for(const j of [-1,1]){
 const wheel=new T.Mesh(new T.CylinderGeometry(.36,.36,.27,16),materials.tyre??=new T.MeshLambertMaterial({color:0x141620}))
 wheel.rotation.z=pi/2;wheel.position.set(i*(bus?1.12:.85),.36,j*(bus?3.5:1.45));group.add(wheel)
 }
 const shadow=new T.Mesh(plane,new T.MeshBasicMaterial({transparent:true,opacity:.46,color:0x111625}))
 shadow.rotation.x=-pi/2;shadow.scale.set(bus?2.9:2.2,bus?10.7:4.95,1);shadow.position.y=.07;group.add(shadow)
 return group
}
const traffic=[]
for(let i=0;i<(star?0:15);i++){
 const bus=i%4===0,obj=vehicle(bus?0xf9b443:pick([white,steel,0x2d7890,0xdb5245]),bus)
 obj.position.set(i%2?2:5.2,0,517-i*76);obj.rotation.y=pi;traffic.push(obj)
}
const oncoming=star?makeSalisburyTraffic():null
// Original stylised body using the 12 m Hong Kong Enviro500 dimensions.
function makeDoubleDecker(){
 const body=new T.Group();scene.add(body)
 const red=0xd52235,glass=0x172933,trim=0x101c28,silver=0xd6d9d5
 const part=(...args)=>box(...args,body)
 function shell(y,h,color,w=2.55,d=12){
 const r=.16,a=w/2,b=d/2,path=new T.Shape()
 path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r)
 path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b)
 path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b)
 const m=new T.Mesh(new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:false,curveSegments:5}),new T.MeshLambertMaterial({color}))
 m.rotation.x=-pi/2;m.position.y=y;body.add(m)
 }
 shell(.22,.91,red);shell(1.13,1.22,glass);shell(2.35,.52,red)
 shell(2.87,1.24,glass);shell(4.11,.16,red);shell(4.27,.13,silver,2.25,11.5)
 const dest=plate(star?'1A  旺角  Mong Kok':'K8  太子  Prince Edward','#101618','#ffbd37')
 board(0,2.61,-6.015,2.23,.49,pi,dest,body)
 board(0,2.61,6.015,2.23,.49,0,dest,body)
 board(0,.51,6.015,.77,.2,0,plate('KL  0826','#ffd033','#141821'),body)
 board(0,.5,-6.015,.71,.19,pi,plate('KL  0826','#fffef4','#141821'),body)
 board(0,1.74,6.015,2.13,1.04,0,new T.MeshBasicMaterial({map:paint(512,250,g=>{
 g.fillStyle='#b11729';g.fillRect(0,0,512,250);g.textAlign='center';g.fillStyle='#fff2ce'
 g.font='bold 78px sans-serif';g.fillText('九 龍 城 巴',256,99)
 g.font='bold 44px Arial';g.fillText('KOWLOON BUS',256,161)
 g.font='30px Arial';g.fillText('ENVIRO500   /   '+routeNumber,256,220)
 })}),body)
 for(let j=0;j<7;j++)part(0,.71+j*.055,6.009,1.55,.028,.02,trim)
 for(let j=0;j<12;j++)part(0,4.405,1+j*.27,1.54,.02,.09,steel)
 const wheels=[]
 for(const side of [-1,1]){
 const X=side*1.28
 for(const h of [1.73,3.49]){
 for(let j=0;j<9;j++){
 const z=-5.25+j*1.31
 part(X,h,z,.016,1.22,.052,trim)
 part(X,h+.31,z+.62,.012,.047,1.16,0x557184)
 }
 part(X,h+.36,0,.018,.043,11.65,trim)
 }
 part(X,1.07,0,.022,.06,11.65,0xffcc76)
 part(X,2.86,0,.022,.046,11.6,silver)
 part(side*1.14,2.21,-6.05,.64,.063,.07,trim)
 part(side*1.43,1.97,-6.05,.18,.54,.16,trim)
 part(side*1.42,1.98,-5.96,.145,.43,.03,0x8ca1ae)
 part(side*.84,.74,-6.01,.54,.28,.03,trim)
 part(side*.84,.77,-6.035,.43,.1,.035,0xfff7da)
 part(side*1,.81,6.02,.2,.74,.05,trim)
 for(let j=0;j<4;j++)part(side*1,.56+j*.16,6.06,.135,.096,.04,[white,0xff2422,0xff3022,gold][j])
 for(const z of [-3.6,2,3.5]){
 const pivot=new T.Group();pivot.position.set(side*1.17,.485,z);body.add(pivot)
 for(const [radius,depth,col] of [[.49,.26,0x11151b],[.31,.275,silver],[.235,.29,steel],[.12,.31,silver]]){
 const disk=new T.Mesh(new T.CylinderGeometry(radius,radius,depth,24),new T.MeshLambertMaterial({color:col}))
 disk.rotation.z=pi/2;pivot.add(disk)
 }
 box(side*.16,0,0,.015,.45,.046,silver,pivot);wheels.push(pivot)
 }
 }
 for(const z of [-4.85,-.18]){
 part(-1.3,1.31,z,.04,2.16,1.5,trim)
 for(const k of [-1,1]){
 part(-1.33,1.37,z+k*.36,.02,1.81,.62,0x354b56)
 part(-1.35,1.31,z+k*.36,.02,.04,.61,gold)
 }
 }
 const shade=new T.Mesh(plane,new T.MeshBasicMaterial({color:0x111625,transparent:true,opacity:.51}))
 shade.rotation.x=-pi/2;shade.position.y=.075;shade.scale.set(2.95,12.4,1);body.add(shade)
 body.userData.wheels=wheels
 return body
}
const player=makeDoubleDecker()
const stops=star?pier.stops:[[-470,'Yau Ma Tei','油麻地'],[-260,'Soy Street','豉油街'],[-54,'Mong Kok','旺角'],[241,'Bute Street','弼街'],[468,'Prince Edward','太子']]
const stopPoses=star?new Map(stops.map(([goal])=>[goal,survey.alignStop(pier.pose(goal))])):null
const zones=[]
for(const [y,name,zh] of stops){
 const group=new T.Group();scene.add(group)
 const base=new T.Group();scene.add(base)
 const bay=stopPose(y)
 for(const parent of [base,group]){
  parent.position.set(bay.x,0,bay.z);parent.rotation.y=-bay.a
 }
 const curb=bay.curb
 const shelter=curb-1.94
 if(star){
  box(curb-1.75,.025,0,3.5,.05,22,0xc3bdb0,base)
  box(curb-.09,.07,0,.18,.14,22,0xe2d9cb,base)
 }
 box(curb-.65,1.55,-3,.14,3.1,.14,steel,base)
 board(curb-.65,3.08,-3,1.2,1,0,plate(routeNumber,'#b5232b','white'),base)
 box(shelter,2.8,-3,2.2,.18,7,0x088477,base)
 for(const z of [0,-6])box(shelter-.65,1.4,z,.17,2.8,.16,steel,base)
 const mat=new T.MeshBasicMaterial({color:0xffca26,transparent:true,opacity:.34})
 const bayWidth=star?3.25:4.7
 const zone=new T.Mesh(plane,mat)
 zone.rotation.x=-pi/2;zone.scale.set(bayWidth,22,1);zone.position.y=.092;group.add(zone)
 for(const sign of [-1,1]){
  box(sign*(bayWidth/2-.06),.095,0,.12,.025,22,gold,group)
  box(0,.095,sign*11,bayWidth,.025,.12,gold,group)
 }
 board(curb-1.65,4.1,-6,4.6,1.2,0,plate('▼  '+zh,'#ffcc35','#151f2b'),group)
 zones.push(group)
}
bake()
let free=false,freeNotice=0
const keys=new Set(),menu=$('menu')
let x,y,angle,v,stop,boarding,passengers,view=1,finished=false
const rows=stops.map(([,en,zh])=>{
 const row=document.createElement('li'),label=document.createElement('span')
 label.textContent=zh;row.append(en,label);$('route').append(row)
 return row
})
function showStops(open){
 $('route').hidden=!open
 $('routeToggle').setAttribute('aria-expanded',String(open))
 $('routeToggle').textContent=open?'Stops ▴':'Stops ▾'
}
showStops(innerHeight>=590&&!matchMedia('(any-pointer:coarse),(max-width:800px)').matches)
$('routeToggle').onclick=()=>showStops($('route').hidden)
function markStops(){
 rows.forEach((row,i)=>{
  row.className=i<stop?'done':i===stop?'active':''
  row.setAttribute('aria-current',i===stop?'step':'false')
 })
}
function stopPose(goal){
 const p=star?(stopPoses.get(goal)||{...pier.pose(goal),curb:-1.85}):{x:-10.45,z:-goal,a:0,curb:-3.25}
 return p
}
function stopPoint(goal,lateral,forward){
 const p=stopPose(goal),sin=Math.sin(p.a),cos=Math.cos(p.a)
 return {x:p.x+lateral*cos+forward*sin,z:p.z+lateral*sin-forward*cos}
}
function placeAtStop(goal){
 const p=stopPose(goal)
 x=p.x;y=-p.z;angle=p.a
}
function stopOffset(goal){
 const p=stopPose(goal),dx=x-p.x,dy=y+p.z
 return {forward:dx*Math.sin(p.a)+dy*Math.cos(p.a),
  side:dx*Math.cos(p.a)-dy*Math.sin(p.a), heading:angle-p.a}
}
function guide(goal,distance,inside){
 const p=stopPose(goal)
 const bearing=Math.atan2(p.x-x,-p.z-y)-angle
 const arrow=$('bearing')
 arrow.style.transform=inside?'none':'rotate('+bearing+'rad)'
 arrow.textContent=inside?'✓':'↑'
 $('dist').textContent=inside?(boarding?'At stop':'Stop here'):Math.round(distance)+' m'
}
function busPose(){
 return {x,z:-y,a:0}
}
function freeDrive(completed=false){
 if(free||boarding)return
 free=true;freeNotice=completed?4:0
 document.body.classList.add('free')
 releaseControls();resetDoors()
 passengers=0;finished=false
 for(const zone of zones)zone.visible=false
 $('target').textContent='Free drive'
 $('sub').textContent=completed?'Service complete':'Explore Kowloon'
 $('heading').textContent='Free drive paused'
 $('freeStart').hidden=true
 $('tripHelp').hidden=true
 $('freeHelp').hidden=false
 $('note').hidden=!completed
 $('note').textContent='Route complete • Keep driving'
 $('resume').textContent='Resume'
 menu.close()
}
$('freeStart').onclick=()=>freeDrive()
function restart(){
 oncoming?.reset()
 free=false;freeNotice=0;document.body.classList.remove('free')
 $('freeStart').hidden=false;$('freeHelp').hidden=true;$('tripHelp').hidden=false
 $('route').scrollTop=0
 releaseControls();pad.reverse=false;steer=0
 resetDoors()
 if(star)placeAtStop(stops[0][0]);else{x=-11;y=-575;angle=0}
 v=0;stop=0;boarding=0;passengers=0;finished=false;keys.clear()
 markStops();menu.close();$('heading').textContent='Service paused';$('resume').textContent='Resume'
}
function pause(){
 $('freeStart').disabled=!!boarding
 $('freeStart').textContent=boarding?'Close doors to start free drive':'Free drive from here'
 releaseControls()
 keys.clear()
 if(menu.open){if(finished)restart();else menu.close()}
 else menu.showModal()
}
$('pause').onclick=$('resume').onclick=pause
$('reset').onclick=restart
$('camera').onclick=()=>{look=-1;view=(view+1)%4}
menu.oncancel=e=>{e.preventDefault();pause()}
const key=e=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}[e.key.toLowerCase()]||e.key.toLowerCase())
onkeydown=e=>{
 if(e.repeat)return
 const k=key(e)
 if(k==='p')pause()
 else if(k==='r')restart()
 else if(!menu.open){
 if(k==='f'||k==='m')return toggleDoor(k==='f'?0:1)
 if(k==='1'||k==='2')return focusMirror(Number(k)-1)
 if(k==='c')$('camera').click()
 if(k===' ')e.preventDefault()
 keys.add(k)
 }
}
onkeyup=e=>keys.delete(key(e))
const mobileMode=matchMedia('(any-pointer:coarse),(max-width:800px)')
const pad={steer:0,reverse:false,gas:false,brake:false}
function bindHold(el,begin,move,end){
 let id=null
 el.onpointerdown=e=>{
  if(id!==null||menu.open||e.button!==0)return
  e.preventDefault()
  id=e.pointerId;el.setPointerCapture(id);el.classList.add('on');begin(e)
 }
 el.onpointermove=e=>{if(id===e.pointerId)move(e)}
 el.resetHold=()=>{id=null;el.classList.remove('on');end()}
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(id===e.pointerId)el.resetHold()}
}
function releaseControls(){
 keys.clear()
 for(const id of ['wheel','gas','brake'])$(id).resetHold()
}
let cx0,cy0,startX,oldAngle,useRim
bindHold($('wheel'),e=>{
 const r=$('wheel').getBoundingClientRect()
 cx0=r.left+r.width/2;cy0=r.top+r.height/2
 startX=e.clientX
 oldAngle=Math.atan2(e.clientY-cy0,e.clientX-cx0)
 useRim=Math.hypot(e.clientX-cx0,e.clientY-cy0)>r.width*.23
 if(useRim)pad.steer=clamp((e.clientX-cx0)/(r.width*.5),-1,1)*.33
},e=>{
 const dx=e.clientX-cx0,dy=e.clientY-cy0
 if(!useRim){pad.steer=clamp((e.clientX-startX)/55,-1,1);return}
 const a=Math.atan2(dy,dx),delta=a-oldAngle
 if(Math.hypot(dx,dy)>12)pad.steer=clamp(pad.steer+Math.atan2(Math.sin(delta),Math.cos(delta))/1.6,-1,1)
 oldAngle=a
},()=>pad.steer=0)
for(const id of ['gas','brake'])bindHold($(id),()=>pad[id]=true,()=>{},()=>pad[id]=false)
$('shift').onclick=()=>{
 if(Math.abs(v)>.05||pad.gas||boarding){notice='Stop and close doors to shift';noticeTime=1.6;return}
 v=0;pad.reverse=!pad.reverse
}
function updatePad(){
 if(!mobileMode.matches)return
 $('wheelFace').style.transform='rotate('+steer+'rad)'
 $('readout').textContent=Math.round(Math.abs(v)*3.6)
 $('gearLabel').textContent=pad.reverse?'R → D':'D → R'
 $('gas').textContent=pad.reverse?'BACK':'GAS'
 if(boarding&&pad.gas)$('gas').resetHold()
 $('gas').disabled=!!boarding
}
onblur=releaseControls
addEventListener('resize',releaseControls)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseControls()})
function roadAt(a,b){
 return (b>=-613&&b<=538&&xs.some((q,i)=>Math.abs(q-a)<width(i)))||
 (a>=-137&&a<=124&&ys.some((q,i)=>Math.abs(q-b)<depth(i)))
}
function fits(a,b,r){
 for(let i of [-1.275,1.275])for(let j of [-6,-3,0,3,6]){
 const X=a+i*Math.cos(r)+j*Math.sin(r),Y=b+j*Math.cos(r)-i*Math.sin(r)
 if(!roadAt(X,Y))return false
 }
 return true
}
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
function drive(dt){
 if(!boarding){
 let input=pad.gas?(pad.reverse?-1:1):Number(keys.has('w'))-Number(keys.has('s'))
 if(boarding>0&&v===0&&input===-1)input=0
 if(pad.brake||keys.has(' ')||!input||input*v<0){
 const decel=pad.brake||keys.has(' ')?10:input?6:1.4
 v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*decel)
 }else v=clamp(v+dt*input*3.4,-5,19)
 const steering=pad.steer||Number(keys.has('d'))-Number(keys.has('a'))
 const next=angle+steering*dt*clamp(v/7,-.95,.95)
 const X=x+Math.sin(next)*dt*v,Y=y+Math.cos(next)*dt*v
 if(oncoming?.blocks(X,Y,next)){
  v=0;notice='Oncoming traffic';noticeTime=1.25
 }else if(ferryCollisions?.blocks(x,y,angle,X,Y,next)){
  v=0;notice='Obstacle ahead';noticeTime=1.25
 }else if(star||free||fits(X,Y,next)){x=X;y=Y;angle=next}
 else if(fits(X,Y,angle)){x=X;y=Y}
 else v=0
 }
 oncoming?.update(dt,x,y,angle)
 for(const obj of traffic){
 obj.position.z+=dt*9
 if(obj.position.z>628)obj.position.z-=1140
 }
}
function localMap(g){
 const scale=.89
 g.save();g.translate(202,206);g.scale(scale,scale);g.translate(-x,y)
 g.fillStyle='#526778'
 xs.forEach((a,i)=>g.fillRect(a-width(i),-540,2*width(i),1160))
 ys.forEach((b,i)=>g.fillRect(-137,-b-depth(i),265,depth(i)*2))
 if(star){
  g.beginPath()
  for(let d=0;d<pier.length;d+=6){
   const pt=pier.pose(d,5.6);g.lineTo(pt.x,pt.z)
  }
  g.lineWidth=17;g.strokeStyle='#526778';g.stroke()
 }
 g.fillStyle='#ffd459'
 for(const [s] of stops){
  const pt=star?pier.pose(s):{x:-10.45,z:-s}
  g.beginPath();g.arc(pt.x,pt.z,5,0,2*pi);g.fill()
 }
 g.translate(x,-y);g.rotate(angle)
 g.fillStyle='#67ffdc';g.strokeStyle='#132536';g.lineWidth=3
 g.beginPath();g.moveTo(0,-23);g.lineTo(17,16);g.lineTo(0,8);g.lineTo(-17,16);g.closePath();g.fill();g.stroke();g.restore()
 g.fillStyle='white';g.font='bold 26px Arial';g.fillText('↑ N',337,36)
}
function minimap(goal){
 const g=$('map').getContext('2d')
 g.fillStyle='#142332';g.fillRect(0,0,404,364)
 if(star){
  survey.draw(g,x,y)
  const scale=.86
  if(!free){
   const p=stopPose(goal)
   g.fillStyle='#ffd459';g.beginPath()
   g.arc(202+(p.x-x)*scale,206+(p.z+y)*scale,7,0,2*pi);g.fill()
  }
  g.save();g.translate(202,206);g.rotate(angle);g.fillStyle='#67ffdc'
  g.beginPath();g.moveTo(0,-16);g.lineTo(12,12);g.lineTo(-12,12);g.fill();g.restore()
  g.fillStyle='white';g.font='bold 25px Arial';g.fillText('↑ N',337,36)
  return
 }
 if(free)return localMap(g)
 g.save();g.translate(202-x*1.5,246+y*1.5);g.scale(1.5,1.5)
 g.fillStyle='#42505c'
 xs.forEach((a,i)=>g.fillRect(a-width(i),-540,2*width(i),1160))
 ys.forEach((b,i)=>g.fillRect(-137,-b-depth(i),265,depth(i)*2))
 g.fillStyle='#ffcd42';g.fillRect(-12,-goal,5,goal-y);g.beginPath();g.arc(-10,-goal,8,0,2*pi);g.fill()
 g.translate(x,-y);g.rotate(angle);g.fillStyle='#60ede6';g.strokeStyle='#132336';g.lineWidth=2
 g.beginPath();g.moveTo(0,-13);g.lineTo(10,10);g.lineTo(0,6);g.lineTo(-10,10);g.closePath();g.fill();g.stroke();g.restore()
 g.fillStyle='white';g.font='bold 22px Arial';g.fillText('MONG KOK   旺角',20,34);g.fillText('↑ N',345,34)
}
let last=0
let sceneryTiles
function loadNearbyScenery(){
 if(!detailedFerry)return
 sceneryTiles??=routeScenery.map(tile=>({...tile,position:tile.position??stopPose(stops[tile.stop][0])}))
 for(const tile of sceneryTiles){
  if(tile.requested||Math.hypot(x-tile.position.x,y+tile.position.z)>tile.radius)continue
  tile.requested=true
  const script=document.createElement('script')
  script.src=tile.url
  script.onload=()=>{
   const models=window.routeBuildingPacks?.[tile.key]
   script.remove()
   if(!Array.isArray(models)||!models.length)return
   addFerryModels(models,ferryCollisions,ferryFootprints)
   ferrySceneModels.push(...models)
   survey.refresh()
   delete window.routeBuildingPacks[tile.key]
  }
  script.onerror=()=>script.remove() // Keep the footprint scenery on failure.
  document.head.append(script)
 }
}
function frame(t){
 requestAnimationFrame(frame)
 let dt=Math.min((t-last)/1000,.09);last=t
 if(menu.open)return
 for(let i=0;i<4;i++)drive(dt/4)
 const [goal,name,zh]=free?[0,"",""]:stops[stop]
 const offset=stopOffset(goal),distance=Math.hypot(offset.forward,offset.side)
 const inside=!free&&atBay()
 const still=inside&&Math.abs(v)<.15&&((!pad.gas&&!keys.has('w')&&!keys.has('s'))||boarding)
 if(still)v=0

 const service=passengerService(dt)
 if(!free){
 zones.forEach((z,i)=>{z.visible=i===stop;z.children.at(-1).visible=offset.forward< -10})
 $('target').textContent=name+'  '+zh
 guide(goal,distance,inside)
 $('sub').textContent='Stop '+(stop+1)+' / '+stops.length+'   •   '+service.count+' on board'
 }
 $('speed').textContent=Math.round(Math.abs(v)*3.6)
 $('street').textContent=star?(y< -2640?'Salisbury Rd':'Kowloon'):xnames[xs.findIndex((q,i)=>Math.abs(q-x)<width(i))]||'Side road'
 $('gear').textContent=v<0?'R':'D'
 $('fill').style.width=Math.abs(v)/19*100+'%'
 if(free){
  freeNotice=Math.max(0,freeNotice-dt)
  const district=y< -2000?'Tsim Sha Tsui':y< -1400?'Jordan':y< -610?'Yau Ma Tei':'Mong Kok'
  $('street').textContent=district
  $('sub').textContent=district+'   •   '+Math.round(Math.abs(v)*3.6)+' km/h'
  $('note').hidden=noticeTime<=0&&freeNotice<=0
  $('note').textContent=noticeTime>0?notice:'Route complete • Keep driving'
 }else{
 $('note').hidden=noticeTime<=0&&distance>36
 $('note').textContent=(still||noticeTime>0)?service.message:inside?'Brake to board':offset.forward>6&&distance<36?'Return to the stop':distance<10?'Move into the yellow bay':'Slow down  •  Bus stop ahead'
 }
 const world=busPose()
 const facing=world.a+angle
 player.position.set(world.x,0,world.z);player.rotation.y=-facing
 const back=view===0?18:26
 cam.position.set(world.x-Math.sin(facing)*back,view===0?6.5:view===1?2.4:15,world.z+Math.cos(facing)*back)
 cam.lookAt(world.x+Math.sin(facing)*13,view===0?1.8:view===1?2:0,world.z-Math.cos(facing)*13)
 if(view===2){
 const offset=new T.Vector3(7.6,3.15,-12.8).applyQuaternion(player.quaternion)
 cam.position.copy(player.position).add(offset);cam.lookAt(world.x,2,world.z)
 }
 for(const wheel of player.userData.wheels)wheel.rotation.x-=v*dt/.49
 updateCab(dt,service);updatePad()
 for(const m of signs)m.visible=Math.abs(m.position.z-world.z)<155&&Math.abs(m.position.x-world.x)<100
 if(survey){
  loadNearbyScenery()
  survey.update(x,y)
  stopArrows.update(x,y,free||inside?null:stopPose(goal),t)
 }
 minimap(goal);renderMirrors(t);renderer.render(scene,cam)
 if(!free&&service.complete){
 resetDoors()
 passengers=service.count;boarding=0
 stop++;markStops();if(rows[stop])$('route').scrollTop=Math.max(0,stop-2)*31
 if(stop===stops.length)freeDrive(true)
 }
}

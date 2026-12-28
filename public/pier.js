// Local metres, rotated to match blocks.js. Pilot path follows the stop records,
// with a simplified turn out of the terminal and onto Nathan Road.
function makePierRoute(T){
 const nodes=[[-608,-2732.2],[-561.6,-2732.2],[-540,-2732],[-526,-2729],[-506,-2708],[-489,-2701],[-421,-2701.5],[-384,-2709.5],[-320,-2709],[-254,-2718],[-238,-2717],[-226,-2707],[-221,-2690],[-208.5,-2590.3],[-150.8,-2148.3],[-86.7,-1635.1],[-30.2,-1079.1],[-17.7,-875.4],[-14.7,-389.2],[-13.4,-75.8],[-13,60]]
 const curve=new T.CatmullRomCurve3(nodes.map(([a,b])=>new T.Vector3(a,0,-b)))
 curve.arcLengthDivisions=4000
 const distances=curve.getLengths(4000)
 const length=curve.getLength()
 const stops=[1,13,14,15,16,17,18,19].map((index,i)=>[distances[index*200],...pilotNames[i]])
 function pose(s,offset=0){
  const t=Math.min(1,Math.max(0,s/length)),p=curve.getPointAt(t),f=curve.getTangentAt(t)
  return {x:p.x-offset*f.z,z:p.z+offset*f.x,a:Math.atan2(f.x,-f.z)}
 }
 return {pose,length,stops}
}
function createWaterfront(){
 const {pose,length,stops}=pier
 const teal=0x137a6b,cream=0xfff1cf,brick=0xb65b3a
 const post=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c)
 // Victoria Harbour and the quayside
 scene.background=new T.Color(0x9edaff)
 scene.fog=new T.FogExp2(0xc8e2ed,.0047)
 post(-300,-.29,1300,1700,.5,2940,0xbfbaba)
 post(-300,-1.4,3100,2250,.5,660,0x318eac)
 for(let i=0;i<650;i++)post(-820+rand()*870,-1.14,2771+rand()*260,rand()*10+.8,.025,rand()*.32+.04,pick([0x85c5d0,0x47a0bc,0x6cb3c5]))
 for(let i=0;i<55;i++){
  const h=25+rand()*160
  post(-890+i*15,h/2-2,2990+rand()*70,13,h,20,pick([0x51778e,0x536787,0x88a4b8]))
 }
 for(let j=0;j<40;j++){
  post(-650+j*4,.62,2769,.1,1.24,.1,steel)
  for(const h of [.5,1.16])post(-648+j*4,h,2769,4,.065,.065,steel)
 }
 // Green and white two-deck ferry alongside the pier.
 const ferry=new T.Group();scene.add(ferry)
 ferry.position.set(-486,0,2778)
 const hull=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,ferry)
 hull(0,-.4,0,33,1.9,9,0x143f3e);hull(0,.7,0,36,1.1,9.6,teal)
 for(const h of [1.5,4]){
  hull(0,h,0,34,.55,10,cream)
  hull(0,h+1.1,0,31,1.72,9,0x184c54)
  for(let i=-15;i<=15;i+=2)hull(i,h+1,0,.18,2,9.4,cream)
 }
 hull(0,6.2,0,35,.4,10.5,teal);hull(0,7.2,0,7,1.8,6,cream)
 hull(0,8.8,0,2,2,2,0x164e41)
 board(0,4,-5.05,12,1.3,Math.PI,plate('★  STAR FERRY  ★','#006753','white'),ferry)
 for(let j=0;j<8;j++)post(-590+6*j,2.6,2759,.4,5.2,.4,teal)
 post(-569,5.4,2759,46,.55,8,teal)
 board(-550,4.4,2758,8.4,1.8,-Math.PI/2,plate('天星小輪  STAR FERRY','#106448','white'))
 // Former railway clock tower, simplified brickwork, stone bands and copper roof.
 const tower=new T.Group();scene.add(tower);tower.position.set(-456,0,2756)
 const block=(y,w,h,col)=>box(0,y,0,w,h,w,col,tower)
 block(15,7.4,30,brick)
 for(const h of [1,7,20,28,30])block(h,8.1,.85,cream)
 block(33,6.8,5.6,cream);block(36,7.5,.65,cream);block(38,4,4,teal)
 const cap=new T.Mesh(new T.ConeGeometry(4,5,4),new T.MeshLambertMaterial({color:teal}));cap.position.y=42;tower.add(cap)
 block(46,.14,6,steel)
 const clockMat=new T.MeshBasicMaterial({map:paint(256,256,g=>{
  g.fillStyle='#b96040';g.fillRect(0,0,256,256);g.translate(128,128)
  g.fillStyle='#fff3cd';g.strokeStyle='#222';g.lineWidth=10;g.beginPath();g.arc(0,0,117,0,2*pi);g.fill();g.stroke()
  g.fillStyle='#172334';for(let i=0;i<12;i++){g.fillRect(-4,-107,8,17);g.rotate(pi/6)}
  g.beginPath();g.moveTo(-55,-35);g.lineTo(0,0);g.lineTo(70,-47);g.stroke()
 })})
 for(let k=0;k<4;k++){
  const a=k*pi/2
  board(3.73*Math.sin(a),25,3.73*Math.cos(a),5.3,5.3,a,clockMat,tower)
  for(const h of [13,33])board(3.75*Math.sin(a),h,3.75*Math.cos(a),2,h===13?8:4,a,new T.MeshBasicMaterial({color:0x493e38}),tower)
 }
 // Connected road ribbons. Offset zero follows the boarding lane.
 const vertices=[],colors=[]
 function band(a,b,l,r,h,c){
  const pts=[pose(a,l),pose(a,r),pose(b,l),pose(b,r)],color=new T.Color(c)
  for(const i of [0,1,2,2,1,3]){
   vertices.push(pts[i].x,h,pts[i].z);colors.push(color.r,color.g,color.b)
  }
 }
 for(let d=0;d<length;d+=3){
  const end=Math.min(length,d+3)
  band(d,end,-2.55,14,.02,road)
  for(const k of [-2.3,-2,13.4])band(d,end,k,k+.13,.042,gold)
  band(d,end,5.6,5.8,.043,white)
  if(d%6===0)for(const k of [1.94,9.65])band(d,end,k,k+.14,.044,white)
  if(d%36===0&&stops.every(([s])=>Math.abs(s-d)>10)){
   const p=pose(d,-3.55)
   post(p.x,3.4,p.z,.13,6.8,.13,steel);post(p.x,6.8,p.z,.72,.2,.72,white)
  }
  if(d>485&&d%18===0){
   const p=pose(d,-6)
   post(p.x,3,p.z,2.5,6,2.5,0x445965)
   const sign=new T.Mesh(plane,pick(labels)[1])
   sign.position.set(p.x,5,p.z);sign.scale.set(1.6,5,1);sign.rotation.y=-p.a
   signs.push(sign);scene.add(sign)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
 for(const [s,text] of [[79,'↑  梳士巴利道   Salisbury Rd'],[307,'↰   彌敦道   Nathan Road'],[510,'↑  旺角   Mong Kok'],[1600,'↑  油麻地   Yau Ma Tei']]){
  const p=pose(s,2.4),group=new T.Group()
  group.position.set(p.x,0,p.z);group.rotation.y=-p.a;scene.add(group)
  box(-5.7,3.9,0,.19,7.8,.19,steel,group);box(-1,7.6,0,9.5,.15,.16,steel,group)
  board(0,7.1,.15,8,1.8,0,plate(text,'#116454','white'),group)
 }
 bake()
}

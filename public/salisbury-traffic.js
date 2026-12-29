// Westbound carriageway near the start of the 1A pilot.
function makeSalisburyTraffic(){
 const points=[[-337,-2722],[-343.2,-2723.3],[-377.9,-2721.6],[-417,-2716.5],
  [-421.8,-2714.4],[-485.4,-2712.2],[-492.9,-2713.2],[-505.3,-2716],[-515,-2719]]
 const lane=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,0,-y)))
 const length=lane.getLength()
 const cars=[0xcd2738,0xe5e7ea,0x305775].map(color=>({object:vehicle(color),d:0,speed:0,pose:null,wait:0}))
 function poseAt(d){
  const t=Math.min(1,Math.max(0,d/length)),p=lane.getPointAt(t),f=lane.getTangentAt(t)
  return {x:p.x,y:-p.z,a:Math.atan2(f.x,-f.z)}
 }
 function place(car){
  car.pose=poseAt(car.d)
  car.object.position.set(car.pose.x,0,-car.pose.y)
  car.object.rotation.y=-car.pose.a
  car.object.visible=car.wait===0
 }
 function reset(){
  cars.forEach((c,i)=>{c.object.name="Salisbury westbound";c.d=22+i*53;c.speed=7.5;c.wait=0;place(c)})
 }
 function overlaps(p,x,y,yaw,extension=0){
  const bx=Math.sin(yaw),by=Math.cos(yaw),cx=Math.sin(p.a),cy=Math.cos(p.a)
  const dx=p.x+cx*extension/2-x,dy=p.y+cy*extension/2-y
  // Separating axes of the bus and car. Extra length is only used for braking.
  for(const [ax,ay] of [[bx,by],[by,-bx],[cx,cy],[cy,-cx]]){
   const bus=5.91*Math.abs(ax*bx+ay*by)+1.25*Math.abs(ax*by-ay*bx)
   const car=(2.35+extension/2)*Math.abs(ax*cx+ay*cy)+.98*Math.abs(ax*cy-ay*cx)
   if(Math.abs(dx*ax+dy*ay)>bus+car)return false
  }
  return true
 }
 function blocks(x,y,angle){
  return cars.some(c=>c.wait===0&&overlaps(c.pose,x,y,angle))
 }
 function update(dt,x,y,angle){
  for(const car of cars){
   if(car.wait>0){
    car.wait=Math.max(0,car.wait-dt)
    if(car.wait===0){
     if(cars.some(other=>other!==car&&other.wait===0&&other.d<20)||overlaps(poseAt(0),x,y,angle,12)){
      car.wait=.5;continue
     }
     car.d=0;car.speed=0;place(car)
    }
    continue
   }
   const gap=8+car.speed*.8
   const occupied=overlaps(car.pose,x,y,angle,gap)
    ||cars.some(other=>other!==car&&other.wait===0&&other.d>car.d&&other.d-car.d<gap)
   car.speed=occupied?Math.max(0,car.speed-dt*8):Math.min(8.2,car.speed+dt*2.2)
   const d=car.d+car.speed*dt
   if(d>=length){car.wait=4;car.object.visible=false;continue}
   if(overlaps(poseAt(d),x,y,angle)){car.speed=0;continue}
   car.d=d;place(car)
  }
 }
 reset()
 return {update,blocks,reset}
}

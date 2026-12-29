// Bounds are in gameplay metres. Public terrain remains a visual layer.
function createFerryCollisions(){
 const size=12,cells=new Map()
 const width=1.25,length=5.92
 const key=(x,y)=>x+','+y
 function clip(vertices,height,sign){
  const result=[]
  for(let i=0;i<vertices.length;i++){
   const a=vertices[i],b=vertices[(i+1)%vertices.length]
   const d=(a[2]-height)*sign,e=(b[2]-height)*sign
   if(d>=0)result.push(a)
   if((d>=0)!==(e>=0)){
    const f=d/(d-e)
    result.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),height])
   }
  }
  return result
 }
 function add(position,index,center){
  for(let i=0;i+2<index.length;i+=3){
   const triangle=[]
   for(let j=0;j<3;j++){
    const offset=index[i+j]*3
    triangle.push([position[offset]+center[0],-position[offset+2]-center[2],position[offset+1]+center[1]])
   }
   if(triangle.every(p=>p[2]<=.32)||triangle.every(p=>p[2]>=4.4))continue
   const vertices=clip(clip(triangle,.32,1),4.4,-1)
   if(vertices.length<2)continue
   const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1])
   const face={vertices,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)}
   if(face.maxX-face.minX<1e-5&&face.maxY-face.minY<1e-5)continue
   for(let x=Math.floor(face.minX/size);x<=Math.floor(face.maxX/size);x++){
    for(let y=Math.floor(face.minY/size);y<=Math.floor(face.maxY/size);y++){
     const id=key(x,y)
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(face)
    }
   }
  }
 }
 function overlaps(x,y,angle){
  const s=Math.sin(angle),c=Math.cos(angle),hit=new Set(),seen=new Set()
  const halfX=Math.abs(c)*width+Math.abs(s)*length,halfY=Math.abs(s)*width+Math.abs(c)*length
  for(let a=Math.floor((x-halfX)/size);a<=Math.floor((x+halfX)/size);a++){
   for(let b=Math.floor((y-halfY)/size);b<=Math.floor((y+halfY)/size);b++){
    for(const f of cells.get(key(a,b))||[]){
     if(seen.has(f)||f.minX>x+halfX||f.maxX<x-halfX||f.minY>y+halfY||f.maxY<y-halfY)continue
     seen.add(f)
     const verts=f.vertices.map(([px,py])=>{
      const dx=px-x,dy=py-y
      return [dx*c-dy*s,dx*s+dy*c]
     })
     if(verts.every(p=>p[0]>width)||verts.every(p=>p[0]<-width)||
        verts.every(p=>p[1]>length)||verts.every(p=>p[1]<-length))continue
     let separated=false
     for(let i=0;i<verts.length;i++){
      const p=verts[i],q=verts[(i+1)%verts.length]
      const nx=q[1]-p[1],ny=p[0]-q[0]
      const radius=Math.abs(nx)*width+Math.abs(ny)*length
      if(verts.every(v=>nx*v[0]+ny*v[1]>radius)||verts.every(v=>nx*v[0]+ny*v[1]<-radius)){
       separated=true;break
      }
     }
     if(!separated)hit.add(f)
    }
   }
  }
  return hit
 }
 function blocks(fromX,fromY,fromAngle,x,y,angle){
  const contact=overlaps(x,y,angle)
  if(!contact.size)return false
  // A spawn already touching a model can move away without becoming stuck.
  const start=overlaps(fromX,fromY,fromAngle)
  return !start.size||[...contact].some(face=>!start.has(face))
 }
 return {add,overlaps,blocks}
}

// Geometry and textures adapted from Open3Dhk, © HKSAR Government.
function addFerryModels(models,collisions,footprints){
 const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const loader=new T.TextureLoader()
 const texture=(encoded,repeat)=>{
  const map=loader.load('data:image/webp;base64,'+encoded)
  map.anisotropy=anisotropy
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }
 function buffer(encoded){
  const binary=atob(encoded)
  return Uint8Array.from(binary,character=>character.charCodeAt(0)).buffer
 }
 for(const model of models){
  const group=new T.Group()
  group.name=model.id
  group.position.fromArray(model.center)
  const materials=model.textures.map(encoded=>texture(encoded,!model.terrain))
  const blended=new Map()
  const fallback=new T.MeshBasicMaterial({color:0xb6aca0,side:T.DoubleSide})
  for(const chunk of model.chunks){
   const g=new T.BufferGeometry()
   const p=Float32Array.from(new Int16Array(buffer(chunk.p)),value=>value*.01)
   g.setAttribute('position',new T.BufferAttribute(p,3))
   if(chunk.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buffer(chunk.uv)),2))
   const Index=chunk.wide?Uint32Array:Uint16Array
   const indices=new Index(buffer(chunk.i))
   g.setIndex(new T.BufferAttribute(indices,1))
   if(!model.terrain){
    collisions.add(p,indices,model.center)
    if(!chunk.blend)footprints.add(p,indices,model.center)
   }
   let material=materials[chunk.t]??fallback
   if(chunk.blend){
    if(!blended.has(chunk.t)){
     const transparent=material.clone()
     transparent.transparent=true
     transparent.depthWrite=false
     blended.set(chunk.t,transparent)
    }
    material=blended.get(chunk.t)
   }
   group.add(new T.Mesh(g,material))
  }
  scene.add(group)
 }
}
// Keep footprint buildings until an imported model covers most of their plan area.
function createFerryFootprints(){
 const size=12,cells=new Map()
 const key=(x,z)=>x+','+z
 function add(position,indices,center){
  for(let i=0;i+2<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
   if(Math.min(position[a+1],position[b+1],position[c+1])+center[1]<1.6)continue
   const ax=position[a]+center[0],az=position[a+2]+center[2]
   const bx=position[b]+center[0],bz=position[b+2]+center[2]
   const cx=position[c]+center[0],cz=position[c+2]+center[2]
   const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
   if(Math.abs(det)<.08)continue
   const minX=Math.min(ax,bx,cx),maxX=Math.max(ax,bx,cx)
   const minZ=Math.min(az,bz,cz),maxZ=Math.max(az,bz,cz)
   const face={ax,az,bx,bz,cx,cz,det,minX,maxX,minZ,maxZ}
   for(let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++){
    for(let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++){
     const id=key(x,z)
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(face)
    }
   }
  }
 }
 function covers(x,z){
  const faces=cells.get(key(Math.floor(x/size),Math.floor(z/size)))
  if(!faces)return false
  return faces.some(f=>{
   if(x<f.minX||x>f.maxX||z<f.minZ||z>f.maxZ)return false
   const dx=x-f.ax,dz=z-f.az
   const u=(dx*(f.cz-f.az)-dz*(f.cx-f.ax))/f.det
   const v=((f.bx-f.ax)*dz-(f.bz-f.az)*dx)/f.det
   return u>=0&&v>=0&&u+v<=1
  })
 }
 function replaces(ring){
  const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys)
  if(right<=left||top<=bottom)return false
  let samples=0,matched=0
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const x=left+(right-left)*(i+.5)/6,y=bottom+(top-bottom)*(j+.5)/6
   let inside=false
   for(let a=0,b=ring.length-1;a<ring.length;b=a++){
    const [px,py]=ring[a],[qx,qy]=ring[b]
    if((py>y)!==(qy>y)&&x<px+(qx-px)*(y-py)/(qy-py))inside=!inside
   }
   if(!inside)continue
   samples++
   if(covers(x,-y))matched++
  }
  return samples>0&&matched/samples>=.75
 }
 return {add,replaces}
}

// Geometry and textures adapted from Open3Dhk, © HKSAR Government.
function addFerryModels(models,collisions){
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
   if(!model.terrain)collisions.add(p,indices,model.center)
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

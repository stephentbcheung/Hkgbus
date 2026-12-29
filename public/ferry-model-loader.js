// Geometry and textures adapted from Open3Dhk, © HKSAR Government.
function addFerryModels(models){
 const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const loader=new T.TextureLoader()
 const texture=encoded=>{
  const map=loader.load('data:image/webp;base64,'+encoded)
  map.anisotropy=anisotropy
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
  const materials=model.textures.map(texture)
  const fallback=new T.MeshBasicMaterial({color:0xb6aca0,side:T.DoubleSide})
  for(const chunk of model.chunks){
   const g=new T.BufferGeometry()
   const p=Float32Array.from(new Int16Array(buffer(chunk.p)),value=>value*.01)
   g.setAttribute('position',new T.BufferAttribute(p,3))
   if(chunk.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buffer(chunk.uv)),2))
   const Index=chunk.wide?Uint32Array:Uint16Array
   g.setIndex(new T.BufferAttribute(new Index(buffer(chunk.i)),1))
   group.add(new T.Mesh(g,materials[chunk.t]??fallback))
  }
  scene.add(group)
 }
}

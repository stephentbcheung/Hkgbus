// Route guidance uses the same surface-road centrelines as the 1A map.
function createStopArrows(data){
 const nodes=[],index=new Map(),cells=new Map()
 const key=(x,y)=>Math.floor(x/2)+','+Math.floor(y/2)
 function node(x,y){
  const id=Math.round(x*10)+','+Math.round(y*10)
  if(index.has(id))return index.get(id)
  const n=nodes.length
  nodes.push({x,y,edges:new Map()})
  index.set(id,n)
  const cell=key(x,y)
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell).push(n)
  return n
 }
 function connect(a,b){
  if(a===b||nodes[a].edges.has(b))return
  const p=nodes[a],q=nodes[b],d=Math.hypot(p.x-q.x,p.y-q.y)
  p.edges.set(b,d);q.edges.set(a,d)
 }
 for(const [roads] of Object.values(data.tiles)){
  for(const [ax,ay,bx,by] of roads){
   const parts=Math.ceil(Math.hypot(bx-ax,by-ay)/12)
   let prev=node(ax,ay)
   for(let i=1;i<=parts;i++){
    const x=ax+(bx-ax)*i/parts,y=ay+(by-ay)*i/parts
    const next=node(Math.round(x*10)/10,Math.round(y*10)/10)
    connect(prev,next);prev=next
   }
  }
 }
 // Close small survey endpoint gaps without joining adjacent carriageways.
 nodes.forEach((p,i)=>{
  const cx=Math.floor(p.x/2),cy=Math.floor(p.y/2)
  for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
   for(const j of cells.get(x+','+y)||[]){
    if(j>i&&Math.hypot(p.x-nodes[j].x,p.y-nodes[j].y)<=1.2)connect(i,j)
   }
  }
 })
 function nearest(x,y,within,dist){
  let best=-1,limit=within*within
  nodes.forEach((n,i)=>{
   if(dist&&!Number.isFinite(dist[i]))return
   const d=(x-n.x)**2+(y-n.y)**2
   if(d<limit){best=i;limit=d}
  })
  return best
 }
 function pathsTo(target){
  const distances=new Float64Array(nodes.length).fill(Infinity)
  const next=new Int32Array(nodes.length).fill(-1)
  const heap=[]
  function push(item){
   let i=heap.length
   while(i>0){
    const parent=(i-1)>>1
    if(heap[parent][0]<=item[0])break
    heap[i]=heap[parent];i=parent
   }
   heap[i]=item
  }
  function pop(){
   const first=heap[0],tail=heap.pop()
   if(!heap.length)return first
   let i=0
   while(i*2+1<heap.length){
    let child=i*2+1
    if(child+1<heap.length&&heap[child+1][0]<heap[child][0])child++
    if(heap[child][0]>=tail[0])break
    heap[i]=heap[child];i=child
   }
   heap[i]=tail
   return first
  }
  if(target<0)return {distances,next}
  distances[target]=0;push([0,target])
  while(heap.length){
   const [cost,id]=pop()
   if(cost!==distances[id])continue
   for(const [neighbor,weight] of nodes[id].edges){
    const candidate=cost+weight
    if(candidate>=distances[neighbor])continue
    distances[neighbor]=candidate;next[neighbor]=id;push([candidate,neighbor])
   }
  }
  return {distances,next}
 }
 const shape=new T.Shape()
 shape.moveTo(-.94,-.85);shape.lineTo(0,.78);shape.lineTo(.94,-.85)
 shape.lineTo(.58,-.85);shape.lineTo(0,.13);shape.lineTo(-.58,-.85);shape.closePath()
 const geometry=new T.ShapeGeometry(shape)
 geometry.rotateX(-Math.PI/2)
 const arrows=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
  color:0xffd454,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2
 }),28)
 arrows.count=0;arrows.frustumCulled=false
 scene.add(arrows)
 const marker=new T.Object3D()
 let target,targetNode,paths,visible=false,lastX,lastY,lastTime=-Infinity
 function update(x,y,destination,time){
  if(!destination){
   if(visible){arrows.count=0;visible=false}
   return
  }
  const changed=!paths||target.x!==destination.x||target.z!==destination.z
  if(!changed&&visible&&(time-lastTime<230||Math.hypot(x-lastX,y-lastY)<2))return
  if(changed){
   target=destination
   targetNode=nearest(destination.x,-destination.z,45)
   paths=pathsTo(targetNode)
  }
  lastTime=time;lastX=x;lastY=y;visible=true
  let id=nearest(x,y,55,paths.distances),count=0,travelled=0
  const end=nodes[targetNode]
  const shiftX=end?destination.x-end.x:0,shiftY=end?-destination.z-end.y:0
  function place(px,py,heading){
   marker.position.set(px,detailedFerry?.105:.065,-py)
   marker.rotation.y=-heading
   marker.updateMatrix();arrows.setMatrixAt(count++,marker.matrix)
  }
  // Distance from the destination anchors arrow spacing as the bus moves.
  while(id>=0&&travelled<330&&count<28){
   const next=paths.next[id]
   if(next<0)break
   const p=nodes[id],q=nodes[next],distance=paths.distances[id]
   const length=distance-paths.distances[next]
   const spacing=distance<72?6:12
   for(let d=Math.floor(distance/spacing)*spacing;d>paths.distances[next]&&count<28;d-=spacing){
    const fraction=(distance-d)/length
    const approach=Math.max(0,1-d/28)
    const px=p.x+(q.x-p.x)*fraction+shiftX*approach
    const py=p.y+(q.y-p.y)*fraction+shiftY*approach
    if(Math.hypot(px-x,py-y)<3)continue
    const heading=Math.atan2(q.x-p.x,q.y-p.y)
    const headDifference=destination.a-heading
    place(px,py,heading+approach*Math.atan2(Math.sin(headDifference),Math.cos(headDifference)))
   }
   travelled+=length;id=next
  }
  if(id===targetNode&&count<28&&Math.hypot(destination.x-x,-destination.z-y)>=3)
   place(destination.x,-destination.z,destination.a)
  arrows.count=count;arrows.instanceMatrix.needsUpdate=true
 }
 return {update,count:()=>arrows.count}
}

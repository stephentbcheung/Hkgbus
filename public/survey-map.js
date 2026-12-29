// The tile pack is loaded once. Only nearby tiles have meshes in the scene.
function createSurveyMap(data){
 const surface=new T.MeshBasicMaterial({color:0x424854,side:T.DoubleSide})
 const walls=new T.MeshLambertMaterial({color:0xb1a59a,vertexColors:true,side:T.DoubleSide})
 const active=new Map()
 let tileX,tileY
 function makeTile([roads,buildings]){
  const group=new T.Group(),roadVertices=[],faces=[],colors=[]
  function quad(out,a,b,c,d){out.push(...a,...b,...c,...c,...b,...d)}
  for(const [ax,ay,bx,by,width] of roads){
   const len=Math.hypot(bx-ax,by-ay)
   if(!len)continue
   const tx=(bx-ax)/len,ty=(by-ay)/len,half=width/2
   const nx=-ty*half,ny=tx*half
   const point=(x,y)=>[x,.045,-y]
   quad(roadVertices,point(ax+nx-tx,ay+ny-ty),point(ax-nx-tx,ay-ny-ty),
    point(bx+nx+tx,by+ny+ty),point(bx-nx+tx,by-ny+ty))
  }
  for(const [height,ring] of buildings){
   const start=faces.length
   for(let i=0;i<ring.length;i++){
    const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length]
    quad(faces,[ax,0,-ay],[bx,0,-by],[ax,height,-ay],[bx,height,-by])
   }
   const contour=ring.map(([x,y])=>new T.Vector2(x,y))
   for(const triangle of T.ShapeUtils.triangulateShape(contour,[])){
    for(const i of triangle)faces.push(contour[i].x,height,-contour[i].y)
   }
   const tint=.76+(height%7)*.032
   for(let i=start;i<faces.length;i+=3)colors.push(tint,tint,tint)
  }
  function mesh(vertices,material,vertexColors){
   if(!vertices.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   if(vertexColors){
    g.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3))
    g.computeVertexNormals()
   }
   group.add(new T.Mesh(g,material))
  }
  mesh(roadVertices,surface)
  mesh(faces,walls,colors)
  scene.add(group)
  return group
 }
 function update(x,y){
  const tx=Math.floor(x/data.size),ty=Math.floor(y/data.size)
  if(tx===tileX&&ty===tileY)return
  tileX=tx;tileY=ty
  const wanted=new Set()
  for(let a=tx-2;a<=tx+2;a++)for(let b=ty-2;b<=ty+2;b++){
   const key=a+','+b
   if(!data.tiles[key])continue
   wanted.add(key)
   if(!active.has(key))active.set(key,makeTile(data.tiles[key]))
  }
  for(const [key,group] of active){
   if(wanted.has(key))continue
   scene.remove(group)
   for(const mesh of group.children)mesh.geometry.dispose()
   active.delete(key)
  }
 }
 // Match the stop to the nearby carriageway that runs in its service direction.
 function alignStop(stop){
  const y=-stop.z,fx=Math.sin(stop.a),fy=Math.cos(stop.a)
  const tx=Math.floor(stop.x/data.size),ty=Math.floor(y/data.size)
  let best,score=Infinity
  for(let a=tx-1;a<=tx+1;a++)for(let b=ty-1;b<=ty+1;b++){
   const tile=data.tiles[a+','+b]
   if(!tile)continue
   for(const [ax,ay,bx,by,width] of tile[0]){
    const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)
    if(len<1)continue
    const dot=(dx*fx+dy*fy)/len
    if(Math.abs(dot)<.62)continue
    const tx=dx/len*Math.sign(dot),ty=dy/len*Math.sign(dot)
    const fraction=Math.max(0,Math.min(1,((stop.x-ax)*dx+(y-ay)*dy)/(len*len)))
    const px=ax+dx*fraction,py=ay+dy*fraction
    const side=(stop.x-px)*ty-(y-py)*tx
    const distance=Math.hypot(stop.x-px,y-py)
    if(distance>28)continue
    // Official stop points are usually on the left edge of the through carriageway.
    const rank=distance+Math.max(0,side+.2)*2+(1-Math.abs(dot))*5
    if(rank>=score)continue
    score=rank
    const inset=1.85,edge=width/2
    best={x:px-ty*(edge-inset),z:-(py+tx*(edge-inset)),
     a:Math.atan2(tx,ty),curb:-inset}
   }
  }
  return best||{...stop,curb:-2}
 }
 function draw(g,x,y){
  const scale=.86
  g.save();g.translate(202-x*scale,206+y*scale);g.scale(scale,scale)
  g.lineCap='round';g.strokeStyle='#63798b';g.lineWidth=5;g.beginPath()
  for(const key of active.keys()){
   for(const [ax,ay,bx,by] of data.tiles[key][0]){
    g.moveTo(ax,-ay);g.lineTo(bx,-by)
   }
  }
  g.stroke()
  g.restore()
 }
 return {update,draw,alignStop}
}

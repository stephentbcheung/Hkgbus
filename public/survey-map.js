// The tile pack is loaded once. Only nearby tiles have meshes in the scene.
function createSurveyMap(data){
 const surface=new T.MeshBasicMaterial({color:0x424854,side:T.DoubleSide})
 const plainWalls=new T.MeshLambertMaterial({color:0xb1a59a,vertexColors:true,side:T.DoubleSide})
 const lanePaint=new T.MeshBasicMaterial({color:0xe7e4d9,side:T.DoubleSide})
 const walls=new T.MeshLambertMaterial({map:facades[0].map,vertexColors:true,side:T.DoubleSide})
 const roofs=new T.MeshLambertMaterial({color:0x938c83,side:T.DoubleSide})
 const active=new Map()
 let tileX,tileY
 function ferryDetail(x,y){
  const edge=Math.min(x+760,-355-x,y+2805,-2590-y)
  return Math.max(0,Math.min(1,edge/45))
 }
 function roadWidth(ax,ay,bx,by,width){
  const blend=ferryDetail((ax+bx)/2,(ay+by)/2)
  const estimate=width>=13?9.4:5.8
  return width+(estimate-width)*blend
 }
 function makeTile([roads,buildings]){
  const group=new T.Group(),roadVertices=[],markings=[],faces=[],colors=[],uv=[],tops=[],plain=[],plainColors=[]
  function quad(out,a,b,c,d){out.push(...a,...b,...c,...c,...b,...d)}
  for(const [ax,ay,bx,by,sourceWidth] of roads){
   const width=roadWidth(ax,ay,bx,by,sourceWidth)
   const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)
   if(!len)continue
   const tx=(bx-ax)/len,ty=(by-ay)/len,half=width/2
   const nx=-ty*half,ny=tx*half
   const point=(x,y)=>[x,.045,-y]
   quad(roadVertices,point(ax+nx-tx,ay+ny-ty),point(ax-nx-tx,ay-ny-ty),
    point(bx+nx+tx,by+ny+ty),point(bx-nx+tx,by-ny+ty))
   if(width<8||ferryDetail((ax+bx)/2,(ay+by)/2)<.2)continue
   // Use the dominant map axis to keep the dash pattern consistent across links.
   const alongX=Math.abs(dx)>Math.abs(dy)
   const a=alongX?ax:ay,b=alongX?bx:by,lo=Math.min(a,b),hi=Math.max(a,b)
   for(let d=Math.floor(lo/9)*9;d<hi;d+=9){
    const from=Math.max(lo,d),to=Math.min(hi,d+3)
    if(from>=to)continue
    const start=(from-a)/(b-a),end=(to-a)/(b-a)
    const lane=(f,side)=>[ax+f*dx-side*ty*.075,.062,-(ay+f*dy+side*tx*.075)]
    quad(markings,lane(start,1),lane(start,-1),lane(end,1),lane(end,-1))
   }
  }
  for(const [height,ring] of buildings){
   if(texturedFerry){
    const cx=ring.reduce((sum,p)=>sum+p[0],0)/ring.length
    const cz=-ring.reduce((sum,p)=>sum+p[1],0)/ring.length
    if(ferrySceneModels.some(({terrain,bounds:[lx,lz,hx,hz]})=>!terrain&&cx>lx&&cx<hx&&cz>lz&&cz<hz))continue
   }
   const sample=ferryDetail(ring[0][0],ring[0][1])>0
   const wallsOut=sample?faces:plain,colours=sample?colors:plainColors
   const roofOut=sample?tops:plain
   const start=wallsOut.length
   for(let i=0;i<ring.length;i++){
    const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length]
    quad(wallsOut,[ax,0,-ay],[bx,0,-by],[ax,height,-ay],[bx,height,-by])
    const u=Math.max(.125,Math.round(Math.hypot(bx-ax,by-ay)/1.8)/8)
    const v=Math.max(.25,Math.round(height/3.1)/4)
    if(sample)uv.push(0,0,u,0,0,v,0,v,u,0,u,v)
   }
   const contour=ring.map(([x,y])=>new T.Vector2(x,y))
   for(const triangle of T.ShapeUtils.triangulateShape(contour,[])){
    for(const i of triangle)roofOut.push(contour[i].x,height,-contour[i].y)
   }
   const tint=.76+(height%7)*.039
   for(let i=start;i<wallsOut.length;i+=3)colours.push(tint,tint,tint)
  }
  function mesh(vertices,material,vertexColors,textureUV){
   if(!vertices.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   if(vertexColors){
    g.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3))
    if(textureUV)g.setAttribute('uv',new T.Float32BufferAttribute(textureUV,2))
    g.computeVertexNormals()
   }
   if(material===roofs)g.computeVertexNormals()
   group.add(new T.Mesh(g,material))
  }
  mesh(roadVertices,surface)
  mesh(markings,lanePaint)
  mesh(faces,walls,colors,uv)
  mesh(plain,plainWalls,plainColors)
  mesh(tops,roofs)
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
   for(const [ax,ay,bx,by,sourceWidth] of tile[0]){
    const width=roadWidth(ax,ay,bx,by,sourceWidth)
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
 function refresh(){
  for(const group of active.values()){
   scene.remove(group)
   for(const mesh of group.children)mesh.geometry.dispose()
  }
  active.clear()
  tileX=tileY=undefined
 }
 return {update,draw,alignStop,roadWidth,refresh}
}

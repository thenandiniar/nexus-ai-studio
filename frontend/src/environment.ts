import * as T from 'three'
const V=T.Vector3
function random(seed=734){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function web(scene:T.Scene,edge:string,accent:string){
 const rand=random(), vertices:number[]=[],nodes:number[]=[]
 const rays=19
 const angles=Array.from({length:rays},(_,i)=>(i+rand()*.38)*Math.PI*2/rays)
 function node(i:number,r:number){
  const a=angles[i%rays],d=r*(1+.08*Math.sin(a*4+r))
  return new V(1.29*d*Math.cos(a),d*Math.sin(a),-1.8+.7*Math.sin(a*3+r*.36))
 }
 for(let i=0;i<rays;i++){
  for(let j=1;j<=11;j++){
   const a=node(i,j),b=node(i+1,j)
   vertices.push(...node(i,j-1).toArray(),...a.toArray())
   nodes.push(...a.toArray())
   const mid=a.clone().lerp(b,.5).multiplyScalar(.91)
   mid.z-=.3
   const line=new T.QuadraticBezierCurve3(a,mid,b).getPoints(6)
   line.slice(1).forEach((p,k)=>vertices.push(...line[k].toArray(),...p.toArray()))
  }
 }
 const net=new T.Group()
 scene.add(net)
 const pulse=new T.Mesh(new T.SphereGeometry(.049,6,6),new T.MeshBasicMaterial({color:accent}))
 net.add(pulse)
 const buffers=[vertices,nodes].map((raw,i)=>{
  const attr=new T.Float32BufferAttribute(raw,3)
  const g=new T.BufferGeometry().setAttribute('position',attr)
  net.add(i?new T.Points(g,new T.PointsMaterial({color:edge,size:.052})):new T.LineSegments(g,new T.LineBasicMaterial({color:0xaac6ec,transparent:true,opacity:.26})))
  return {attr,raw}
 })
 let pull=0,v=0
 return (x:number,y:number,t:number,power:number)=>{
  v=(v+(power-pull)*.1)*.77;pull+=v
  for(const {attr,raw} of buffers){
   for(let j=0;j<raw.length;j+=3){
    const dx=x-raw[j],dy=y-raw[j+1],f=pull/(1+dx*dx+dy*dy)
    attr.setXYZ(j/3,raw[j]+dx*f*.82,raw[j+1]+dy*f*.82,raw[j+2]+f*1.6)
   }
   attr.needsUpdate=true
  }
  net.rotation.z=.018*Math.sin(t*.4)
  pulse.position.copy(node(Math.floor(t/3)*7%rays,(t%3)*4))
  return pull
 }
}
export function city(scene:T.Group,count:number,accent:string,edge:string){
 const rand=random()
 const city=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),count)
 const pos:number[]=[],colors:number[]=[]
 for(let i=0;i<count;i++){
  const x=rand()*32-16,z=-5-rand()*14,w=.36+rand()*1.1,h=2+rand()*4.7
  city.setMatrixAt(i,new T.Matrix4().makeScale(w,h,1).setPosition(x,h/2-8,z))
  city.setColorAt(i,new T.Color(0x060913))
  for(let y=-7;y<h-8.2;y+=.21)for(let u=-w*.38;u<w*.4;u+=.17){
   if(rand()<.65)continue
   pos.push(x+u,y,z+.51)
   colors.push(...new T.Color(rand()>.75?accent:edge).toArray())
  }
 }
 scene.add(city,new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)),new T.PointsMaterial({vertexColors:true,size:.053})))
}
export function particles(scene:T.Scene,n:number,accent:string){
 const rand=random()
 const p=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:n*3},(_,i)=>(rand()-.5)*[20,10,6][i%3]),3)),new T.PointsMaterial({size:.023,color:accent}))
 scene.add(p)
 return p
}

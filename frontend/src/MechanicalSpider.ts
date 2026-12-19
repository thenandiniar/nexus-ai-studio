import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const V=T.Vector3
// Bake each rigid subassembly by finish, keeping the eight hip pivots independent.
export function mechanicalSpider(eco:boolean,accent:string,edge:string){
 const root=new T.Group(), legs:T.Group[]=[]
 const armor=new T.MeshStandardMaterial({color:0x353d49,metalness:.63,roughness:.33,flatShading:true})
 const steel=new T.MeshStandardMaterial({color:0x93a0af,metalness:.68,roughness:.29,flatShading:true})
 const red=new T.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:.19,metalness:.42,roughness:.31,flatShading:true})
 const lit=new T.MeshBasicMaterial({color:accent}),ice=new T.MeshBasicMaterial({color:edge})
 const white=new T.MeshBasicMaterial({color:0xfff4e8})
 function bake(parent:T.Group){
  const parts=new Map<T.Material,T.BufferGeometry[]>()
  function piece(g:T.BufferGeometry,m:T.Material,p:T.Vector3){
   if(g.index){const old=g;g=g.toNonIndexed();old.dispose()}
   g.deleteAttribute('uv')
   g.translate(p.x,p.y,p.z)
   if(!parts.has(m))parts.set(m,[])
   parts.get(m)!.push(g)
  }
  function shell(m,x,y,z,w,h,d,angle=0){
   piece(new T.IcosahedronGeometry(1,eco?0:1).scale(w,h,d).rotateZ(angle),m,new V(x,y,z))
  }
  function rod(m,a:T.Vector3,b:T.Vector3,r:number,end=r){
   const dir=b.clone().sub(a)
   const g=new T.CylinderGeometry(end,r,dir.length(),eco?5:8)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
   piece(g,m,a.clone().lerp(b,.5))
  }
  function finish(){
   parts.forEach((gs,m)=>{
    parent.add(new T.Mesh(mergeGeometries(gs),m))
    gs.forEach(g=>g.dispose())
   })
  }
  return {piece,shell,rod,finish}
 }
 const body=bake(root)
 body.shell(armor,0,.99,0,.83,1.13,.59)
 body.shell(armor,0,-.42,0,.96,.96,.63)
 body.shell(steel,0,-1.11,0,.62,.51,.47)
 body.shell(armor,0,-1.22,.19,.64,.45,.46)
 for(const s of [-1,1]){
  body.shell(red,s*.31,1.13,.29,.41,.9,.32,-s*.15)
  body.shell(armor,s*.26,1.25,.44,.26,.75,.18,-s*.14)
  body.shell(red,s*.56,-.39,.28,.33,.79,.32,-s*.28)
  body.shell(steel,s*.72,-.55,.34,.13,.53,.14,-s*.28)
  body.shell(lit,s*.22,-1.32,.608,.19,.058,.055,s*.35)
  body.shell(ice,s*.44,-1.23,.51,.064,.047,.04)
  body.rod(steel,new V(s*.36,-1.4,.2),new V(s*.44,-1.71,.31),.13,.085)
  body.rod(armor,new V(s*.44,-1.71,.31),new V(s*.23,-1.95,.49),.09,.006)
  for(let i=0;i<5;i++){
   const y=.59+i*.2
   body.rod(i===2?ice:lit,new V(s*.08,y,.652),new V(s*.35,y+.16,.624),.018)
  }
  const paths=[
   [[.51,.42,0],[1.26,1.02,.28],[1.94,2.43,.3],[3.38,2.88,-.46]],
   [[.69,.17,0],[1.65,.54,.53],[3.03,1.64,.35],[4.26,.77,-.64]],
   [[.7,-.38,0],[1.67,-.34,.6],[3.26,-.17,.48],[4.01,-1.96,-.62]],
   [[.51,-.84,0],[1.33,-1.13,.33],[2.33,-1.79,.67],[2.02,-3.08,-.42]]]
  paths.forEach((path,i)=>{
   const leg=new T.Group()
   const points=path.map(([x,y,z])=>new V(s*x,y,z))
   leg.position.copy(points[0]);root.add(leg);legs.push(leg)
   const l=bake(leg)
   points.forEach(p=>p.sub(leg.position))
   for(let j=0;j<3;j++){
    const a=points[j], b=points[j+1], at=(t:number,z=0)=>a.clone().lerp(b,t).add(new V(0,0,z))
    const r=[.17,.149,.12][j]
    l.rod(steel,a,b,r*.71,j===2?.004:r*.64)
    l.rod(armor,at(.1),at(.34),r,r*1.22)
    l.rod(armor,at(.34),at(j===2?.97:.88),r*1.22,j===2?.008:r*.71)
    l.rod(red,at(.16,r*.88),at(.39,r*1.08),r*.48,r*.37)
    l.rod(lit,at(.39,r*1.12),at(.81,j===2?.026:r*.76),.027,.01)
    if(!eco){
     l.rod(steel,at(.46),at(.49),r*1.13)
     l.rod(steel,at(.54),at(.56),r)
    }
    const axis=new V(0,0,.22)
    l.rod(steel,a.clone().sub(axis),a.clone().add(axis),r*1.33)
    l.rod(armor,a.clone().add(axis),at(0,.256),r*1.06)
    l.rod(j===1?lit:ice,at(0,.257),at(0,.27),r*.48)
   }
   l.finish()
  })
 }
 for(const [r,z,m] of [[.52,.53,armor],[.43,.64,steel],[.37,.68,lit],[.335,.71,armor],[.215,.74,lit],[.127,.76,white]] as const)
  body.rod(m,new V(0,-.31,z-.12),new V(0,-.31,z),r,r*.94)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  body.shell(white,.384*Math.sin(a),-.31+.384*Math.cos(a),.678,.018,.018,.02)
 }
 body.finish()
 return {root,legs}
}

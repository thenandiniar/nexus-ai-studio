import * as T from 'three'
import {mechanicalSpider} from './MechanicalSpider'
import {web,city,particles} from './environment'
import type {Preferences} from './Appearance'

const levels={Balanced:[30,1.25,250,58],Eco:[15,1,50,0],Cinematic:[60,1.5,800,120]}
export function mount(el:HTMLButtonElement,p:Preferences,fail:()=>void){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 el.append(canvas)
 const camera=new T.PerspectiveCamera(39,1,.1,60)
 camera.position.z=10
 const scene=new T.Scene()
 scene.fog=new T.FogExp2(0x172543,.041)
 const style=getComputedStyle(el)
 const accent=style.getPropertyValue('--signal').trim(),edge=style.getPropertyValue('--blue').trim()
 const light=(color:string,power:number,x:number,y:number,z:number)=>{
  const l=new T.DirectionalLight(color,power)
  l.position.set(x,y,z);scene.add(l)
 }
 light('#ffffff',3,1,4,4);light(accent,6,-5,1,1);light(edge,6,5,0,1)
 scene.add(new T.AmbientLight(0xffffff,.53))
 let quality=p.quality==='Automatic'?'Balanced':p.quality
 const eco=quality==='Eco'
 const spider=p.spider?mechanicalSpider(eco,accent,edge):null
 if(spider){
  scene.add(spider.root)
  const core=new T.PointLight(accent,1.5,2.2)
  core.position.set(0,-.31,1.11)
  if(!eco)spider.root.add(core)
 }
 const deform=p.web?web(scene,edge,accent):null
 const [, ,count,towers]=levels[quality]
 const dust=p.particles?particles(scene,count,accent):null
 const skyline=new T.Group()
 if(p.city&&towers){city(skyline,towers,accent,edge);scene.add(skyline)}
 const cursor=new T.Vector2(),target=new T.Vector2()
 let active=false,visible=false,paused=false,frame=0,last=0,t=0,inspect=0,slow=0,disposed=false
 const intensity=p.reduced||!p.background?0:p.motion/100
 function resize(){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  camera.aspect=w/h;camera.updateProjectionMatrix()
  if(spider)spider.root.scale.setScalar(Math.min(el.clientWidth<390?.86:.97,camera.aspect*.7))
  renderer.setPixelRatio(Math.min(devicePixelRatio,levels[quality][1]))
  renderer.setSize(w,h,false)
  schedule()
 }
 function schedule(){
  if(!frame&&visible&&!paused&&!document.hidden&&!disposed)frame=requestAnimationFrame(draw)
 }
 function draw(now:number){
  frame=0
  if(!visible||paused||document.hidden||disposed)return
  if(now-last<1000/levels[quality][0]-1){schedule();return}
  const elapsed=now-last
  if(p.quality==='Automatic'&&quality==='Balanced'&&last&&elapsed<350){
   slow=Math.max(0,slow+(elapsed>58?1:-.5))
   if(slow>=36){quality='Eco';skyline.visible=false;dust?.geometry.setDrawRange(0,50);resize()}
  }
  last=now
  const amount=intensity*(quality==='Eco'?.35:1)
  t+=Math.min(elapsed,70)/1000*amount
  cursor.lerp(target,.105)
  const {x,y}=cursor
  camera.position.x=x*.21*amount;camera.position.y=y*.15*amount
  camera.lookAt(0,0,0)
  inspect=Math.max(0,inspect-Math.min(elapsed,60)/1400)
  const lift=Math.sin(inspect*Math.PI)**2*amount
  if(spider){
   const {root,legs}=spider
   root.rotation.set(-.3+y*.24*amount+lift*.66,.17+x*.48*amount-lift*.76,-.19+lift*.32)
   root.position.set(0,.15+Math.sin(t*1.3)*.075,.2+lift*1.2+(active?.2:0)*amount)
   legs.forEach((leg,i)=>{leg.rotation.z=Math.sin(t*1.6+i*2)*.027*amount+(i<4?1:-1)*lift*(i%4-1.5)*.13})
  }
  const pull=deform?.(x*camera.aspect*4,y*4,t,active?amount:0)
  if(dust)dust.rotation.z=t*.012
  renderer.render(scene,camera)
  const {calls,triangles,lines,points}=renderer.info.render
  canvas.dataset.stats=JSON.stringify({quality,calls,triangles,lines,points,legs:spider?.legs.length,pull:pull?.toFixed(2),inspection:lift.toFixed(2)})
  el.dataset.ready='true'
  if(intensity)schedule()
 }
 const move=(e:PointerEvent)=>{
  const r=el.getBoundingClientRect()
  target.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);active=true
 }
 const leave=()=>{target.set(0,0);active=false}
 const click=()=>{inspect=1}
 const lost=(e:Event)=>{e.preventDefault();fail()}
 const visibility=()=>{last=0;schedule()}
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;visibility()})
 const size=new ResizeObserver(resize)
 const dialogs=new MutationObserver(()=>{paused=!!document.querySelector('dialog[open]');schedule()})
 dialogs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
 observer.observe(el);size.observe(el)
 canvas.addEventListener('webglcontextlost',lost)
 document.addEventListener('visibilitychange',visibility)
 el.addEventListener('pointermove',move);el.addEventListener('pointerleave',leave);el.addEventListener('click',click)
 return ()=>{
  disposed=true;cancelAnimationFrame(frame);dialogs.disconnect();observer.disconnect();size.disconnect()
  canvas.removeEventListener('webglcontextlost',lost)
  document.removeEventListener('visibilitychange',visibility)
  el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',leave);el.removeEventListener('click',click)
  scene.traverse((o:any)=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
  renderer.dispose();renderer.forceContextLoss();canvas.remove();delete el.dataset.ready
 }
}

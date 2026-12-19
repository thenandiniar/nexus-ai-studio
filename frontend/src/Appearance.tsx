import {demo} from './edition'
import React,{useState,useEffect,useRef} from 'react'
import {ChevronRight,Plus,RotateCcw} from 'lucide-react'
const key='nexus.visual.v1'
const defaults={theme:'',graphics:true,quality:'Automatic',spider:true,web:true,city:true,particles:true,tilt:true,intro:true,motion:65,background:90,reduced:false}
export type Preferences=typeof defaults
const themes=['Spider Protocol','Scarlet','Stealth','Neon Web','Multiverse','White Web','Developer']
const media=matchMedia('(prefers-reduced-motion: reduce)')
export function useAppearance(){
 const [prefs,set]=useState<Preferences>(()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return defaults}})
 const [system,S]=useState(media.matches)
 const [intro,show]=useState(()=>{try{return !demo&&prefs.intro&&!localStorage.getItem(key+'.seen')}catch{return false}})
 useEffect(()=>{
  const change=()=>S(media.matches)
  media.addEventListener('change',change)
  return ()=>media.removeEventListener('change',change)
 },[])
 const reduced=system||prefs.reduced
 useEffect(()=>{
  if(!intro)return
  try{localStorage.setItem(key+'.seen','1')}catch{}
  if(reduced||!prefs.intro){show(false);return}
  const skip=e=>{if(e.key==='Escape')show(false)}
  window.addEventListener('keydown',skip)
  const timer=setTimeout(()=>show(false),2350)
  return ()=>{clearTimeout(timer);window.removeEventListener('keydown',skip)}
 },[intro,reduced,prefs.intro])
 function patch(values){
  const next={...prefs,...values};set(next)
  try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 }
 return {prefs,patch,reduced,system,intro:intro&&!reduced,show}
}
export function Mark(){
 return <svg className="mark" viewBox="-52 -52 104 104" aria-hidden="true">
 {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'} fill="currentColor">
 <path d="M5 -6L18 -24 38 -45 23 -20 16 -5ZM10 -3L36 -20 51 -10 35 -13 17 3ZM10 4L43 0 49 29 38 7 16 11ZM6 9L27 17 21 47 19 22 4 15Z"/></g>)}
 <path d="M0 -33L13 -17 7 0 13 9 0 27 -13 9 -7 0 -13 -17Z" fill="currentColor"/><path d="M0 -18L4 -6 0 6 -4 -6Z" fill="#090a0f"/></svg>
}
export function Startup({show}){
 return <div className="intro"><button onClick={()=>show(false)}>Skip</button><i/><Mark/><b>NEXUS</b><small>CREATE. AUTOMATE. GROW.</small></div>
}
export function Studio({view,theme}){
 const {prefs:p,patch,show,system}=view
 return <section className="studio"><h2>Appearance Studio<button onClick={()=>patch(defaults)}><RotateCcw/>Reset appearance</button></h2>
 <div className="themes">{themes.map((v,i)=><button key={v} data-skin={v} aria-pressed={theme===v} onClick={()=>patch({theme:v})}><Mark/>{v}</button>)}</div>
 <p>Saved in this browser. Developer mode hides decorative graphics and card motion.</p>
 <div className="form"><label>Graphics quality<select value={p.quality} onChange={e=>patch({quality:e.target.value})}>{['Automatic','Cinematic','Balanced','Eco','Off'].map(v=><option key={v}>{v}</option>)}</select></label>
 <button disabled={!p.intro||view.reduced} onClick={()=>show(true)}>Replay intro</button>
 {Object.entries({graphics:'Enable 3D graphics',spider:'Mechanical spider',web:'Interactive web',particles:'Background particles',city:'City background',tilt:'Card tilt',intro:'Intro animation',reduced:'Reduced motion'}).map(([k,v])=><label className="switch" key={k}>{v}<input type="checkbox" checked={p[k]} onChange={e=>patch({[k]:e.target.checked})}/></label>)}
 {['motion','background'].map(k=><label key={k}>{k==='motion'?'Motion':'Background'} intensity · {p[k]}%<input type="range" min="0" max="100" value={p[k]} onChange={e=>patch({[k]:+e.target.value})}/></label>)}</div>
 {system&&<p>Reduced motion is active on this device.</p>}</section>
}
export function Hero({view,theme,greeting,date,create,hidden}){
 const el=useRef<HTMLButtonElement>(null)
 const {prefs:p,reduced}=view
 const work=theme==='Developer'
 const enabled=!work&&p.graphics&&p.quality!=='Off'
 const [failed,fail]=useState(false)
 useEffect(()=>{
  if(!enabled)return
  let live=true,dispose:(()=>void)|undefined
  fail(false)
  const seen=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return
   seen.disconnect()
   import('./scene').then(({mount})=>{
   if(live)dispose=mount(el.current!,{...p,reduced},()=>{dispose?.();dispose=undefined;fail(true)})
  }).catch(()=>{if(live)fail(true)})
  })
  seen.observe(el.current!)
  return ()=>{live=false;seen.disconnect();dispose?.()}
 },[enabled,theme,p,reduced])
 return <div className="command" hidden={hidden}>
 <div className="hero-copy"><div className="eyebrow">NEXUS / CONTROL CENTER</div>
 <h1>YOUR CREATIVE<br/><em>UNIVERSE.</em></h1>
 <p>{greeting} <span>·</span> {date}</p>
 <div className="row"><button className="primary" onClick={create}><Plus/>Create Content</button><button onClick={()=>document.querySelector('.quick')?.scrollIntoView({behavior:reduced?'instant':'smooth'})}>Explore Workspace<ChevronRight/></button></div></div>
 {!work&&<button ref={el} className="viewport" disabled={!enabled||failed||reduced||!p.motion||!p.background} aria-label="Inspect mechanical spider" style={{opacity:p.background/100}}>
 {p.spider&&<Mark/>}</button>}
 {!work&&<small className="unit">{failed||!enabled?'STATIC': 'NX–08'} &nbsp; / &nbsp; SPIDER PROTOCOL</small>}
 </div>
}
export function TiltCard({enabled,children}){
 const frame=useRef(0)
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
 function move(e){
  if(!enabled||e.pointerType!=='mouse')return
  const el=e.currentTarget,r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  cancelAnimationFrame(frame.current)
  frame.current=requestAnimationFrame(()=>{
   el.style.transform='perspective(700px) rotateX('+(4-y*8)+'deg) rotateY('+(x*8-4)+'deg)'
   el.style.backgroundImage='radial-gradient(circle at '+x*100+'% '+y*100+'%, #ffffff16, transparent 80%)'
  })
 }
 return <section onPointerMove={move} onPointerLeave={e=>{cancelAnimationFrame(frame.current);e.currentTarget.removeAttribute('style')}}>{children}</section>
}

import React,{useEffect,useRef,useState} from 'react'
import {demo} from './edition'
const database='nexus-library-'+(demo?'web':'local')
export function library(action='getAll',value?:any):Promise<any>{
 return new Promise((ok,no)=>{
 const open=indexedDB.open(database,1)
 open.onupgradeneeded=()=>open.result.createObjectStore('files',{keyPath:'id'})
 open.onerror=()=>no(Error('Browser storage unavailable'))
 open.onsuccess=()=>{
 const db=open.result,t=db.transaction('files','readwrite'),s=t.objectStore('files')
 const req=action==='put'?s.put(value):action==='delete'?s.delete(value):action==='clear'?s.clear():s.getAll()
 t.oncomplete=()=>{db.close();ok(req.result)}
 t.onabort=()=>{db.close();no(Error('Could not save. Check browser space.'))}
 }
 })
}
const preset={title:'Build it offline',subtitle:'NEXUS   /   FIELD NOTES',color:'#101116',ink:'#ffffff',size:84,format:'Thumbnail',font:'Arial',image:''}
function read(file:File){
 return new Promise<string>((ok,no)=>{
 if(file.size>8*1024*1024)return no(Error('Use files up to 8 MiB.'))
 const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(Error('Read failed'));r.readAsDataURL(file)
 })
}
export function Creative({design,items}){
 const [files,F]=useState<any[]>([]),[q,Q]=useState(''),[type,T]=useState(''),[fav,V]=useState(false)
 const [d,D]=useState<any>(preset),[past,P]=useState<any[]>([]),[future,N]=useState<any[]>([]),[msg,M]=useState('')
 const canvas=useRef<HTMLCanvasElement>(null)
 const refresh=()=>library().then(F).catch(e=>M(String(e)))
 useEffect(()=>{refresh()},[])
 const change=(patch)=>{P([...past.slice(-19),d]);D({...d,...patch});N([])}
 async function put(f){
 try{await library('put',f);await refresh();M('Saved in this browser')}catch(e){M(String(e))}
 }
 useEffect(()=>{
 const c=canvas.current;if(!c)return
 const ctx=c.getContext('2d')!,w=c.width,h=c.height
 let live=true
 function paint(img?:HTMLImageElement){
 if(!live)return
 ctx.fillStyle=d.color;ctx.fillRect(0,0,w,h)
 if(img){const s=Math.max(w/img.width,h/img.height);ctx.drawImage(img,(w-img.width*s)/2,(h-img.height*s)/2,img.width*s,img.height*s);ctx.fillStyle='#0006';ctx.fillRect(0,0,w,h)}
 ctx.fillStyle='#ff2345';ctx.fillRect(w*.07,h*.68,w*.18,12)
 ctx.fillStyle=d.ink;ctx.font='bold 30px '+d.font;ctx.fillText(d.subtitle,w*.07,h*.32,w*.86)
 ctx.font='900 '+d.size+'px '+d.font;ctx.fillText(d.title,w*.07,h*.56,w*.86)
 }
 paint()
 if(d.image){const img=new Image();img.onload=()=>paint(img);img.onerror=()=>M('Use a supported image.');img.src=d.image}
 return ()=>{live=false}
 },[d])
 const upload=<label>Import {design?'background':'asset'}<input type="file" accept={design?'image/png,image/jpeg,image/webp':'image/png,image/jpeg,image/webp,video/mp4,audio/mpeg,audio/wav'} onChange={async e=>{
 const file=e.target.files?.[0];if(!file)return
 try{if(!/^(image\/(png|jpeg|webp)|video\/mp4|audio\/(mpeg|wav|x-wav))$/.test(file.type))throw Error('Unsupported file')
 const src=await read(file)
 if(design)change({image:src});else await put({id:crypto.randomUUID(),name:file.name,src,size:file.size,type:file.type.split('/')[0]})
 }catch(e){M(String(e))}
 }}/></label>
 const results=files.filter(f=>!!f.design===design&&[f.name,f.tags].join(' ').toLowerCase().includes(q.toLowerCase())&&(!type||type===f.type)&&(!fav||f.favorite))
 return <><p>Stored separately in this browser. Download originals before clearing browser data. SQLite backups exclude this library. {msg}</p>
 {design?<div className="panels"><section><canvas ref={canvas} width={d.format==='Thumbnail'?1280:1080} height={d.format==='Thumbnail'?720:1080} style={{maxWidth:'100%'}}/>
 <footer>{['png','jpeg'].map(t=><button key={t} onClick={()=>{const a=document.createElement('a');a.download='design.'+t;a.href=canvas.current!.toDataURL('image/'+t,.93);a.click()}}>{t.toUpperCase()}</button>)}</footer></section>
 <section>{upload}{['title','subtitle','color','ink','size'].map((k,i)=><label key={k}>{['Headline','Kicker','Background','Text color','Font size'][i]}<input value={d[k]} type={['text','text','color','color','range'][i]} min="24" max="155" onChange={e=>change({[k]:e.target.value})}/></label>)}
 <div className="row tools">{[['format','Thumbnail','Carousel square'],['font','Arial','Georgia','monospace']].map(([k,...opts])=><select aria-label={k} key={k} value={d[k]} onChange={e=>change({[k]:e.target.value})}>{opts.map(v=><option key={v}>{v}</option>)}</select>)}</div>
 <footer><button disabled={!past.length} onClick={()=>{N([...future,d]);D(past.at(-1));P(past.slice(0,-1))}}>Undo</button><button disabled={!future.length} onClick={()=>{P([...past,d]);D(future.at(-1));N(future.slice(0,-1))}}>Redo</button><button className="primary" onClick={()=>put({id:crypto.randomUUID(),name:d.title,design:d})}>Save design</button></footer></section></div>:<section>{upload}</section>}
 <section><h2>{design?'Reusable designs':'Library'} · {results.length}</h2><div className="row tools"><input placeholder="Search library" value={q} onChange={e=>Q(e.target.value)}/>{!design&&<><select aria-label="Asset type" value={type} onChange={e=>T(e.target.value)}><option value="">All media</option><option>image</option><option>video</option><option>audio</option></select><button onClick={()=>V(!fav)}>{fav?'Show all':'Favorites only'}</button></>}</div>
 {results.map(f=><div key={f.id} className="entry"><b>{f.name}</b>{design?<button onClick={()=>change(f.design)}>Load</button>:<>
 {f.type==='image'?<img width="110" src={f.src} alt="Preview"/>:f.type==='video'?<video width="200" controls src={f.src}/>:<audio controls src={f.src}/>}
 <small>{f.size} bytes</small><a download={f.name} href={f.src}>Download</a>
 <button onClick={()=>put({...f,favorite:!f.favorite})}>{f.favorite?'Unfavorite':'Favorite'}</button>
 <form className="row tools" onSubmit={e=>{e.preventDefault();put({...f,...Object.fromEntries(new FormData(e.currentTarget))})}}>
 <input name="tags" defaultValue={f.tags} placeholder="Tags"/><input name="source" defaultValue={f.source} placeholder="Source / attribution"/>
 <select name="project" defaultValue={f.project}><option value="">No project</option>{items.filter(i=>i.kind==='Project').map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select><button>Save metadata</button></form></>}
 <button onClick={async()=>{if(confirm('Delete this library entry?')){await library('delete',f.id);refresh()}}}>Delete</button></div>)}</section></>
}

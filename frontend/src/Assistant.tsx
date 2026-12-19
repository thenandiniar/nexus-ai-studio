import React,{useState,useRef,useEffect} from 'react'
export function Assistant({items,save,api,confirmDelete}){
 const [models,S]=useState<any[]>([]),[name,N]=useState(localStorage.getItem('nexus.model')||''),[text,T]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false)
 const [thread,H]=useState<any>({title:'New conversation',description:''})
 const request=useRef<AbortController|null>(null)
 useEffect(()=>{api('models').then(S).catch(()=>M('Ollama unavailable. Save prompts manually.'));return()=>request.current?.abort()},[])
 const model=models.find(m=>m.name===name&&name==='qwen2.5:1.5b')
 function persist(r){save({...r,kind:'Note',topic:'Conversation',status:'Note'})}
 async function send(){
 if(!text.trim())return
 const log=thread.description+'\nYou · '+text
 B(true);M('')
 try{
 request.current=new AbortController()
 const answer=model?await api('chat',{model:name,prompt:log.slice(-4500)},request.current.signal):''
 const next={...thread,title:thread.title==='New conversation'?text.slice(0,60):thread.title,description:log+(answer?'\nAssistant · '+answer+'\n':'')}
 H(next);persist(next);T('')
 }catch(e){M(request.current?.signal.aborted?'Stopped waiting for the model.':String(e))}finally{B(false)}
 }
 useEffect(()=>{if(!thread.id&&thread.description){const saved=items.find(r=>r.topic==='Conversation'&&r.description===thread.description);if(saved)H(saved)}},[items])
 return <div className="panels"><section><h2>Local assistant</h2><select aria-label="Model" value={model?.name||''} disabled={busy} onChange={e=>{N(e.target.value);localStorage.setItem('nexus.model',e.target.value)}}><option value="">Manual prompt notebook</option>{models.map(m=><option disabled={m.name!=='qwen2.5:1.5b'} key={m.name} value={m.name}>{m.name} · {(m.size/1e9).toFixed(2)} GB</option>)}</select>
 <p>{msg||'Only installed qwen2.5:1.5b can run. Conversations are saved in Notes. Verify generated claims.'}</p>
 <input aria-label="Conversation name" maxLength={150} value={thread.title} onChange={e=>H({...thread,title:e.target.value})}/>
 <pre>{thread.description}</pre><textarea rows={5} aria-label="Prompt" value={text} onChange={e=>T(e.target.value)}/>
 <div className="row"><button onClick={()=>T('Explain the implementation tradeoffs in this project: ')}>Explain code</button><button onClick={()=>T('Draft a concise tutorial outline about ')}>Tutorial</button>
 {busy?<button onClick={()=>request.current?.abort()}>Stop</button>:<button className="primary" onClick={send}>{model?'Ask local model':'Save prompt'}</button>}</div>
 {thread.id&&<footer><button onClick={()=>persist(thread)}>Rename</button><button onClick={()=>navigator.clipboard.writeText(thread.description.split('Assistant · ').at(-1)).then(()=>M('Copied'),()=>M('Select and copy manually.'))}>Copy latest</button></footer>}</section>
 <section><h2>History<button disabled={busy} onClick={()=>H({title:'New conversation',description:''})}>New conversation</button></h2>{items.filter(r=>r.topic==='Conversation').map(r=><div className="entry" key={r.id}><button disabled={busy} onClick={()=>H(r)}>{r.title}</button><button disabled={busy} onClick={()=>{H({title:'New conversation',description:''});confirmDelete('Delete conversation?','delete/'+r.id)}}>Delete</button></div>)}</section></div>
}

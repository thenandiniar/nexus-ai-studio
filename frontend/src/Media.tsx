import React,{useEffect,useRef,useState} from 'react'
export default function Media({video}){
 const [file,F]=useState<File>(),[url,U]=useState(''),[msg,M]=useState(''),[busy,B]=useState(false)
 const request=useRef<AbortController|null>(null)
 useEffect(()=>{if(!file)return;const src=URL.createObjectURL(file);U(src);return()=>{URL.revokeObjectURL(src);request.current?.abort()}},[file])
 async function process(f:File,params=new URLSearchParams()){
  const source=f.name.split('.').at(-1)!.toLowerCase()
  if(!['mp4','mov','mp3','wav'].includes(source)||f.size>100*1024**2){M('Choose MP4, MOV, MP3 or WAV under 100 MiB.');return}
  request.current=new AbortController()
  B(true);M('Reading clip…');params.set('source',source)
  try{
   const r=await fetch('/api/media?'+params,{method:'POST',headers:{'X-Nexus':'1'},body:f,signal:request.current.signal})
   if(!r.ok)throw Error((await r.json()).detail)
   if(!params.has('output')){
    const info=await r.json()
    M((info.format.duration||'Unknown')+' seconds · '+info.streams.map(s=>[s.codec_name,s.width?s.width+'×'+s.height:s.sample_rate+' Hz'].join(' ')).join(' · '))
   }else{
    const out=params.get('output')!
    const a=document.createElement('a')
    a.href=URL.createObjectURL(await r.blob());a.download='clip.'+(['wav','mp3'].includes(out)?out:'mp4');a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);M('Download requested.')
   }
  }catch(e){M(request.current.signal.aborted?'Cancelled':String(e))}finally{B(false)}
 }
 return <section><h2>Local clip editor</h2><p>Trusted local files only · 100 MiB maximum · up to 300 seconds per export. Shorter sources end at the last frame.</p>
 <input aria-label="Clip" disabled={busy} type="file" accept={video?'.mp4,.mov':'.wav,.mp3,.mp4,.mov'} onChange={e=>{const f=e.target.files?.[0];if(f){F(f);process(f)}}}/>
 {url&&(video?<video style={{maxHeight:330}} src={url} controls/>:<audio src={url} controls/>)}
 <p>{msg}</p>{busy&&<div className="row"><progress/><button onClick={()=>request.current?.abort()}>Cancel</button></div>}
 <form onSubmit={e=>{e.preventDefault();if(file)process(file,new URLSearchParams(new FormData(e.currentTarget) as any))}}>
 <div className="form">{['start','seconds','volume'].map((k,i)=><label key={k}>{['Start (seconds)','Length (seconds)','Volume multiplier'][i]}<input type="number" required step=".1" name={k} defaultValue={[0,30,1][i]} min={i===1?.1:0} max={[86400,300,2][i]}/></label>)}
 <label>Output<select name="output">{(video?['landscape','square','portrait','compact','mp3','wav']:['mp3','wav']).map(o=><option key={o}>{o}</option>)}</select></label></div><footer><button className="primary" disabled={!file||busy}>Export clip</button></footer></form></section>
}

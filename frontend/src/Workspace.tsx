import React,{useState,useEffect} from 'react'
import {iso,download,csv} from './edition'
export function Calendar({items,edit}){
 const [month,set]=useState(()=>iso().slice(0,7)),[week,W]=useState(false),[focus,F]=useState(iso())
 const start=new Date((week?focus:month+'-01')+'T12:00:00')
 start.setDate(start.getDate()-start.getDay())
 const days=Array.from({length:week?7:42},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return iso(d)})
 const dated=items.filter(r=>days.includes(r.date))
 return <section><div className="row tools"><button onClick={()=>W(!week)}>{week?'Monthly view':'Weekly view'}</button>
 <input aria-label="Period" type={week?'date':'month'} value={week?focus:month} onChange={e=>{if(e.target.value)(week?F:set)(e.target.value)}}/>
 <button onClick={()=>edit('Content',{date:iso(),status:'Scheduled'})}>Schedule content</button>
 <button onClick={()=>download('calendar.csv',csv(dated))}>Export CSV</button></div>
 <p>Choose a day to plan content. Open any deadline to reschedule it.</p>
 <div className="calendar">{days.map(d=><div key={d} className={d===iso()?'today':''}><button aria-label={'Plan '+d} onClick={()=>edit('Content',{date:d,status:'Scheduled'})}>{new Date(d+'T12:00:00').toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})}</button>{dated.filter(r=>r.date===d).map(r=><button className="event" key={r.id} onClick={()=>edit(r.kind,r)}>{r.title}</button>)}</div>)}</div></section>
}
export function Research({items,edit,save,trend=false}){
 const [q,Q]=useState(''),[draft,D]=useState<any>({})
 const topic=trend?'Trend':'Research'
 const rows=items.filter(r=>r.kind==='Note'&&r.topic===topic&&[r.title,r.description,r.caption,r.hashtags].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <div className="panels"><section><h2>{topic} notebook</h2>
 <form onSubmit={e=>{e.preventDefault();save({kind:'Note',status:'Note',topic,...draft});}}>
 {['title','caption','hashtags','date'].map((k,i)=><label key={k}>{['Title','Source URL','Tags / category','Publication date'][i]}<input required={!i} type={['text','url','text','date'][i]} pattern={i===1?'https?://.+':undefined} value={draft[k]||''} onChange={e=>D({...draft,[k]:e.target.value})}/></label>)}
 <label>Project<select value={draft.project||''} onChange={e=>D({...draft,project:e.target.value})}><option value="">None</option>{items.filter(r=>r.kind==='Project').map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
 <label>Import plain text<input type="file" accept=".txt,.md" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>300000)return alert('Choose a smaller text file (300 KB maximum).');D({...draft,description:await f.text()})}}/></label>
 <textarea aria-label="Research notes" rows={5} value={draft.description||''} onChange={e=>D({...draft,description:e.target.value})}/>
 <footer><button type="button" onClick={()=>D({})}>Clear</button><button className="primary">Save {topic.toLowerCase()}</button></footer></form></section>
 <section><h2>Saved sources<button onClick={()=>download('sources.json',JSON.stringify(rows))}>Export</button></h2>
 <input placeholder="Search sources or tags" value={q} onChange={e=>Q(e.target.value)}/><p>Also available in Notes. Published dates do not measure momentum.</p>{rows.map(r=><details key={r.id}><summary>{r.title} · {r.hashtags}</summary><p>{r.caption} {r.date}</p><p>{r.description}</p><div className="row"><button onClick={()=>D(r)}>Edit source</button><button onClick={()=>edit('Content',{title:r.title,description:r.description+' '+r.caption,project:r.project})}>Create idea</button></div></details>)}</section></div>
}
const starters=['Build a local AI notebook','Automate a folder with Python','Compare two free video editors','Explain how code completion works','Make a study planner with SQLite','Build an offline RSS reader','Trace a webhook from end to end','Explain how NEXUS saves data','Turn a script into a desktop tool','Test a small language model offline']
export function Ideas({api,edit}){
 const [rows,S]=useState<any[]>([]),[group,G]=useState(''),[error,E]=useState('')
 useEffect(()=>{api('social').then(d=>S(d.rows)).catch(()=>E('Analytics unavailable. Showing experiments.'))},[])
 const buckets=new Map<string,Map<string,number>>()
 for(const r of rows){
  if(!r.period.startsWith('First ')||r.promotion!=='Organic'||r.format==='Unknown'||r.metrics.views==null)continue
  const k=JSON.stringify([r.platform,r.account,r.format,r.period])
  if(!buckets.has(k))buckets.set(k,new Map())
  const m=buckets.get(k)!
  if(!m.has(r.externalId))m.set(r.externalId,r.metrics.views)
 }
 const keys=Array.from(buckets.keys()),chosen=group||keys[0]
 const ranked=Array.from(new Set(rows.map(r=>r.pillar))).map(pillar=>{
  const records=rows.filter(r=>r.pillar===pillar&&JSON.stringify([r.platform,r.account,r.format,r.period])===chosen&&r.promotion==='Organic'&&r.metrics.views!=null)
  const unique=records.filter((r,i)=>records.findIndex(x=>x.externalId===r.externalId)===i)
  const a=unique.map(r=>r.metrics.views).sort((a,b)=>a-b),n=a.length
  return {pillar,n,median:(a[Math.floor(n/2)]+a[Math.ceil(n/2)-1])/2,examples:unique.map(r=>r.title)}
 }).filter(g=>g.n>=3).sort((a,b)=>b.median-a.median)
 return <><section><h2>Next video experiments</h2><p>{error} Ranked by median views within one organic reporting window. At least three videos per pillar. Estimates do not predict future reach.</p>
 {keys.length>0&&<select aria-label="Evidence cohort" value={chosen} onChange={e=>G(e.target.value)}>{keys.map(k=><option value={k} key={k}>{JSON.parse(k).join(' · ')}</option>)}</select>}</section>
 <div className="panels">{starters.map((s,i)=>{
 const evidence=ranked[i],title=evidence?evidence.pillar+' · '+['Build a beginner workflow','Compare two approaches','Test a common mistake'][i%3]:s
 return <section key={s}><small>{evidence?'Observed median '+evidence.median+' views · n = '+evidence.n+' · '+(evidence.n<11?'Low':'Moderate')+' confidence':'Niche experiment · insufficient evidence'}</small><h2>{title}</h2>
 {evidence&&<details><summary>Supporting videos</summary>{evidence.examples.join(' · ')}</details>}
 <button onClick={()=>edit('Content',{title,topic:evidence?.pillar||s,script:'Hook — What problem does this solve?\nDemo — '+title+'\nCheck — Verify the result and limitations.\nClose — Ask which variation to test next.'})}>Draft in Content Studio</button></section>
 })}</div></>
}
export function Queue({items,edit}){
 const queue=items.filter(r=>r.kind==='Content'&&!['Published','Archived'].includes(r.status))
 return <section><h2>Manual publishing queue</h2><p>Review each draft, publish it yourself, then set its status to Published. No accounts are connected.</p>
 <button onClick={()=>edit('Content')}>Create draft</button>{queue.map(r=><div className="entry" key={r.id}><button onClick={()=>edit('Content',r)}>{r.title}</button>{r.platform} · {r.status} {r.date}</div>)}</section>
}

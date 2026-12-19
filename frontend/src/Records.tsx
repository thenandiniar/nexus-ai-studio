import React,{useState} from 'react'
import {csv,download,iso} from './edition'
import {BarChart,Bar,XAxis,Tooltip,ResponsiveContainer} from 'recharts'

const configs={
 Clients:{title:'Client',caption:'Contact',hashtags:'Category',date:'Follow-up date',audience:['Active','Lead','Archived'],description:'Notes'},
 Finance:{title:'Entry',audience:['Income','Expense'],caption:'Amount',language:['INR','USD','EUR','GBP'],hashtags:'Category',date:'Transaction date',description:'Notes'},
 'Study Center':{title:'Question',description:'Answer',hashtags:'Subject',date:'Review date',audience:['Learning','Mastered']},
 'Experiment Tracker':{title:'Hypothesis',caption:'Success metric',script:'Variant A',hashtags:'Variant B',date:'Review date',description:'Results and uncertainty'},
 Automations:{title:'Workflow',audience:['Enabled','Disabled'],caption:['Daily planning task','Content checklist','Workspace report','Scheduled reminders']}
}
export const recordPages=Object.keys(configs)
export function Records({page,items,save,remove,edit}){
 const config=configs[page],finance=page==='Finance',study=page==='Study Center',auto=page==='Automations'
 const [r,R]=useState<any>(null),[q,Q]=useState(''),[filter,F]=useState(''),[month,M]=useState(iso().slice(0,7)),[currency,C]=useState('INR')
 const source=items.filter(i=>i.kind==='Note'&&i.topic===page)
 const rows=source.filter(i=>(!filter||filter===i.audience)&&[i.title,i.hashtags,i.caption].join(' ').toLowerCase().includes(q.toLowerCase())&&(!finance||(i.date.startsWith(month)&&i.language===currency)))
 const chart=['Income','Expense'].map(name=>({name,amount:rows.filter(i=>i.audience===name).reduce((a,b)=>a+Math.round(Number(b.caption)*100),0)/100}))
 function start(){
 const obj:any={kind:'Note',topic:page,status:'Note',title:'',date:iso()}
 Object.entries(config).forEach(([k,v])=>{if(Array.isArray(v))obj[k]=v[0]})
 if(finance)obj.language=currency
 R(obj)
 }
 function perform(x){
 const contents=items.filter(i=>i.kind==='Content'),scheduled=contents.filter(i=>i.status==='Scheduled')
 const report=x.caption==='Workspace report'
 const description=report?contents.length+' content records, '+items.filter(i=>i.kind==='Task'&&i.status==='Open').length+' open tasks.':
 x.caption==='Scheduled reminders'?scheduled.map(i=>i.date+' · '+i.title).join('\n')||'No scheduled posts.':
 x.caption==='Content checklist'?'Check sources\nDraft script\nReview assets\nApprove manually':'Choose three priorities and check upcoming deadlines.'
 save({kind:report?'Note':'Task',status:report?'Note':'Open',title:x.caption+' · '+x.title,topic:'Run '+x.id,date:iso(),description,project:x.project})
 }
 return <section><div className="row tools"><button className="primary" onClick={start}>New {auto?'workflow':study?'card':finance?'entry':page==='Clients'?'client':'experiment'}</button>
 <input placeholder="Search records" value={q} onChange={e=>Q(e.target.value)}/>
 {config.audience&&!finance&&<select aria-label="Status" value={filter} onChange={e=>F(e.target.value)}><option value="">All statuses</option>{config.audience.map(v=><option key={v}>{v}</option>)}</select>}
 {finance&&<><input type="month" aria-label="Month" value={month} onChange={e=>M(e.target.value)}/><select aria-label="Currency" value={currency} onChange={e=>C(e.target.value)}>{config.language.map(v=><option key={v}>{v}</option>)}</select></>}
 <button onClick={()=>download(page+'.csv',csv(rows.map(i=>Object.fromEntries(Object.entries(config).map(([k,v])=>[Array.isArray(v)?k:String(v),i[k]])))))}>Export CSV</button></div>
 <p>Saved as workspace notes. {auto?'Manual triggers only. Every successful run creates a note or task.':study?rows.filter(i=>i.audience==='Mastered').length+' of '+rows.length+' cards mastered. Reveal answers to self-check.':page==='Experiment Tracker'?'Record observations without inferring causation.':''}</p>
 {finance&&<><h2>Net · {currency} {(chart[0].amount-chart[1].amount).toFixed(2)}</h2><ResponsiveContainer width="100%" height={120}><BarChart data={chart}><XAxis dataKey="name"/><Bar dataKey="amount" fill="var(--signal)"/><Tooltip contentStyle={{background:'var(--card)'}}/></BarChart></ResponsiveContainer></>}
 {r&&<form onSubmit={e=>{e.preventDefault();if(!r.title.trim())return;save(r);R(null)}}>
 <div className="form">{Object.entries(config).map(([k,v])=>{
 const props={value:r[k]||'',onChange:e=>R({...r,[k]:e.target.value})}
 const amount=finance&&k==='caption'
 return <label key={k}>{Array.isArray(v)?k==='language'?'Currency':k==='caption'?'Action':finance?'Type':'Status':String(v)}
 {Array.isArray(v)?<select {...props}>{v.map(x=><option key={x}>{x}</option>)}</select>:k==='description'?<textarea required={study} {...props}/>:<input type={amount?'number':k==='date'?'date':'text'} min={amount?.01:undefined} max={amount?1e10:undefined} step={amount?.01:undefined} required={amount||k==='title'||finance&&k==='date'} maxLength={200} {...props}/>}</label>
 })}<label>Project<select value={r.project||''} onChange={e=>R({...r,project:e.target.value})}><option value="">None</option>{items.filter(i=>i.kind==='Project').map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label></div>
 <footer><button type="button" onClick={()=>R(null)}>Cancel</button><button className="primary">Save record</button></footer></form>}
 {!rows.length&&<p>No matching records yet.</p>}
 {rows.map(i=><div key={i.id} className="entry"><div className="spacer"><b>{i.title}</b><small>{[i.audience,i.caption,i.hashtags,i.date,items.find(x=>x.id===i.project)?.title].filter(Boolean).join(' · ')}</small>
 {study?<details><summary>Reveal answer</summary>{i.description}</details>:<p>{i.description}</p>}
 {auto&&<details><summary>Run outputs</summary>{items.filter(x=>x.topic==='Run '+i.id).map(x=><p key={x.id}>{x.created} · {x.title}</p>)}</details>}</div>
 {auto&&i.audience==='Enabled'&&<button onClick={()=>perform(i)}>Run now</button>}
 {study&&<button onClick={()=>edit('Task',{title:'Revise '+i.title,date:i.date,project:i.project})}>Study task</button>}
 <button onClick={()=>R(i)}>Edit</button><button onClick={()=>remove('Delete '+i.title+'?','delete/'+i.id)}>Delete</button></div>)}</section>
}

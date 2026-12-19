import {demo,download,csv} from './edition'
import React,{useEffect,useState} from 'react'
import {NavLink} from 'react-router-dom'
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip} from 'recharts'

export const intelligence=['Social Intelligence','Account Connections','Content Performance','Audience Intelligence','Trend Radar','Opportunity Finder','Video Recommendations','Experiment Tracker']
const periods=['Daily','Lifetime','First 24h','First 48h','First 7d','First 28d']
const aliases={externalId:['video','videoid','mediaid','postid'],title:['videotitle','caption'],published:['videopublishtime','publisheddate'],observed:['date'],averagePercent:['averagepercentageviewed'],averageSeconds:['averageviewduration'],ctr:['impressionsclickthroughrate']}
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
function median(values:number[]){
 const a=values.slice().sort((a,b)=>a-b),i=Math.floor(a.length/2)
 return a.length?(a.length%2?a[i]:(a[i-1]+a[i])/2):null
}
export default function Social({page,api,items}){
 const [data,set]=useState<any>(),[error,E]=useState(''),[busy,B]=useState(false),[message,T]=useState('')
 const [b,update]=useState<any>({platform:'YouTube',account:'',period:'Lifetime',source:'Manual',pattern:'%Y-%m-%d',decimal:'.',text:'',mapping:{}})
 const [row,R]=useState<any>({}),[file,F]=useState<any>(),[preview,P]=useState<any>(),[filters,H]=useState<any>({})
 const load=()=>api('social').then(set).catch(e=>E(String(e)))
 useEffect(()=>{load()},[])
 if(!data)return <p>{error||'Reading local observations…'}</p>
 const select=(title,v,values,fn)=><label key={title}>{title}<select value={v} onChange={e=>fn(e.target.value)}>{values.map(a=><option key={a} value={a}>{a||'—'}</option>)}</select></label>
 if(!demo&&page==='Account Connections'){
 const provider=data.providers.find(p=>p.platform===b.platform)
 const fields=[...data.metadata,...provider.metrics]
 const change=patch=>{P(null);E('');T('');update({...b,...patch})}
 const template=()=>{const link=document.createElement('a');link.download=b.platform+'.csv';link.href='data:text/csv;charset=utf-8,'+encodeURIComponent(fields.join(',')+'\r\n');link.click()}
 async function inspect(f){
   B(true);F(null);P(null);E('');T('')
   try{
    if(!f||f.size>1048576)throw Error('Choose a CSV or JSON file up to 1 MiB.')
    const text=await f.text(),source=f.name.toLowerCase().endsWith('.json')?'JSON':'CSV'
    const result=await api('social/import',{...b,account:b.account||'preview',source,text,mapping:{}})
    const mapping={}
    for(const k of fields){
     const match=result.headers.find(h=>clean(h)===clean(k)||aliases[k]?.includes(clean(h)))
     if(match)mapping[k]=match
    }
    const key='mapping:'+b.platform+JSON.stringify(result.headers)
    F({...result,key});change({text,source,mapping:JSON.parse(localStorage.getItem(key)||'null')||mapping})
   }catch(e){E(String(e))}finally{B(false)}
 }
 async function submit(commit=false){
  B(true);E('');T('')
  try{
   if(!b.account.trim())throw Error('Enter an account alias.')
   const body=b.source==='Manual'?{...b,text:JSON.stringify([row]),pattern:'%Y-%m-%d'}:b
   const result=await api('social/import?commit='+commit,body)
   if(commit){T(result.count+' saved · '+result.duplicates+' duplicates skipped');P(null);R({});await load()}
   else P(result)
  }catch(e){E(String(e))}finally{B(false)}
 }
 const history=<section><h2>Import history</h2>{!data.batches.length&&<p>No saved batches.</p>}{data.batches.map(a=><div className="entry" key={a.id}><span>{a.platform} · {a.account} · {a.period} · {a.count} rows<small>{new Date(a.created).toLocaleString()} · {a.source}</small></span><button onClick={async()=>{if(confirm('Remove this entire batch from the live database?'))try{await api('social/undo/'+a.id,{confirm:true});P(null);await load()}catch(e){E(String(e))}}}>Undo import</button></div>)}</section>
 const entry=<section><h2>Record performance<button onClick={template}>CSV template</button></h2>
 <p>Use one row per video and observation date. Enter the actual measurement window. Leave unknown metrics blank.</p>
 <fieldset disabled={busy}><div className="form">
 {select('Platform',b.platform,['YouTube','Instagram'],platform=>{R({});F(null);change({platform,source:'Manual',account:'',text:'',mapping:{}})})}
 <label>Account alias<input list="aliases" value={b.account} onChange={e=>change({account:e.target.value})}/><datalist id="aliases">{[...new Set<string>(data.rows.filter(r=>r.platform===b.platform).map(r=>r.account))].map(a=><option key={a}>{a}</option>)}</datalist></label>
 {select('Measurement',b.period,periods,period=>change({period}))}
 {select('Decimal separator',b.decimal,['.',','],decimal=>change({decimal}))}
 <label className="wide">Load CSV or JSON<input type="file" accept=".csv,.json" onChange={e=>{inspect(e.target.files?.[0]);e.target.value=''}}/></label>
 {file?<><div className="wide row"><button onClick={()=>{F(null);change({source:'Manual',text:'',mapping:{}})}}>Manual entry</button><button onClick={()=>{localStorage.setItem(file.key,JSON.stringify(b.mapping));T('Mapping saved in this browser')}}>Remember columns</button></div>
 {select('Date format',b.pattern,['%Y-%m-%d','%d/%m/%Y','%m/%d/%Y','%b %d, %Y'],pattern=>change({pattern}))}
 <details className="wide"><summary>Inspect source sample</summary><pre>{JSON.stringify(file.sample,null,2)}</pre></details>
 {fields.map(k=>select(k,b.mapping[k]||'',['',...file.headers],v=>{const mapping={...b.mapping};if(v)mapping[k]=v;else delete mapping[k];change({mapping})}))}</>:
 fields.map(k=>{
 const choices={format:provider.formats,pillar:data.pillars,promotion:['Unknown','Organic','Paid']}[k]
 const write=v=>{R({...row,[k]:v});P(null);T('')}
 if(k==='studioId')return <label key={k}>Content Studio link<select value={row[k]||''} onChange={e=>write(e.target.value)}><option value="">Unlinked</option>{items.filter(x=>x.kind==='Content').map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 return choices?select(k,row[k]||'',['',...choices],write):<label key={k}>{k}{['externalId','title','observed'].includes(k)?' *':''}<input value={row[k]||''} type={['published','observed'].includes(k)?'date':'text'} onChange={e=>write(e.target.value)}/></label>
 })}</div>
 <footer><button className="primary" disabled={!file&&b.source!=='Manual'} onClick={()=>submit()}>Preview import</button></footer>
 {preview&&<><h2>{preview.count} new · {preview.duplicates} duplicates</h2><p>Missing across new rows · {preview.missing.join(', ')||'None'}</p><pre>{JSON.stringify(preview.sample,null,2)}</pre>{preview.count>0&&<button className="primary" onClick={()=>submit(true)}>Confirm import</button>}</>}
 </fieldset>{error&&<p role="alert">{error}</p>}{message&&<p>{message}</p>}</section>
 if(page==='Account Connections')return <div className="social"><div className="panels">{data.providers.map(p=><section key={p.platform}><h2>{p.platform}<small>Disconnected</small></h2><p>No permissions · Never synced · Quota unknown</p><details><summary>Setup guide</summary>{p.setup.map((s,i)=><p key={s}>{i+1}. {s}</p>)}</details></section>)}</div>{entry}{history}</div>
 }
 const add=demo?<small>Synthetic observations only</small>:<NavLink className="btn" to="/Account Connections">Import analytics ↗</NavLink>

 if(!data.rows.length)return <section className="empty"><h2>Start with one published video</h2><p>{demo?'Reset the demo to load sample observations. Real analytics import is local only.':'Record an observation or bring your own analytics export.'}</p>{add}</section>
 const rows=data.rows.filter(r=>Object.entries(filters).every(([k,v])=>!v||(k==='from'?r.observed>=String(v):k==='to'?r.observed<=String(v):r[k]===v)))
 const seen=new Set()
 const latest=rows.filter(r=>{const key=JSON.stringify([r.platform,r.account,r.externalId,r.period]);if(seen.has(key))return false;seen.add(key);return true})
 const groups=new Map<string,any[]>()
 for(const r of latest){
 const key=JSON.stringify([r.platform,r.account,r.period,r.format,r.promotion,r.pillar])
 if(!groups.has(key))groups.set(key,[])
 groups.get(key)!.push(r)
 }
 return <div className="social"><section><h2>Observation filters{add}<button onClick={()=>download('observations.csv',csv(rows.map(({metrics,rates,...rest})=>({...rest,...metrics,...rates}))))}>Export CSV</button></h2><div className="row tools">{['platform','account','period','format','pillar','promotion'].map(k=>select(k,filters[k]||'',['',...new Set(data.rows.map(r=>r[k]))],v=>H({...filters,[k]:v})))}
 {['from','to'].map(k=><label key={k}>{k}<input type="date" value={filters[k]||''} onChange={e=>H({...filters,[k]:e.target.value})}/></label>)}</div></section>
 <p>{rows.length} observations · Latest per video and window shown in summaries. Daily and lifetime values stay separate. Age and audience size may differ.</p>
 {!rows.length&&<section>No matching observations</section>}
 <div className="panels">{Array.from(groups).map(([key,g])=>{
 const vs=g.map(r=>r.metrics.views).filter(v=>v!=null)
 const first=g[0]
 return <section key={key}><small>{first.platform} · {first.account} · {first.period} · {first.format} · {first.promotion}</small><h2>{first.pillar}</h2>
 <h1>{median(vs)??'—'} <small>Median views · n = {vs.length}</small></h1>
 {vs.length>0&&<ResponsiveContainer width="100%" height={145}><BarChart data={g.filter(r=>r.metrics.views!=null).slice(0,10).map(r=>({title:r.title,views:r.metrics.views}))}><XAxis dataKey="title" hide/><YAxis width={55} fontSize={11}/><Tooltip contentStyle={{background:'var(--card)'}}/><Bar dataKey="views" fill="var(--signal)" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>}
 <small>{vs.length<3?'Insufficient evidence for a pattern':'Descriptive sample only'} · Chart shows up to 10 latest measured videos</small></section>
 })}</div><section><h2>Observation details</h2>{rows.map(r=><details key={JSON.stringify([r.batch,r.externalId,r.observed])}><summary>{r.observed} · {r.title} · {r.platform} / {r.account} · {r.period}</summary>
 <p>{r.externalId} · {r.format} · {r.pillar} · {r.promotion}</p>{Object.entries({...r.metrics,...r.rates}).map(([k,v])=><div className="line" key={k}>{k}<b>{String(v??'—')}</b></div>)}</details>)}</section></div>
}


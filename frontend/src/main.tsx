import {Records,recordPages} from './Records'
import Media from './Media'
import {demo,seed,key,browserApi,csv,download} from './edition'
import {Calendar,Research,Ideas,Queue} from './Workspace'
import {Creative,library} from './Creative'
import {Assistant} from './Assistant'
import {Hero,Studio,Startup,TiltCard,Mark,useAppearance} from './Appearance'
import Social,{intelligence} from './Social'
import React,{useState as use,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {HashRouter,NavLink,useLocation} from 'react-router-dom'
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip} from 'recharts'
import * as I from 'lucide-react'
import './style.css'
import './protocol.css'

const groups={
 Workspace:['Dashboard','AI Assistant','Research Center'],
 Intelligence:intelligence, Creation:['Content Studio','Video Studio','Design Studio','Audio Studio','Asset Library'],
 Management:['Calendar','Social Media','Analytics','Automations'],
 Business:['Clients','Projects','Finance'],
 Personal:['Tasks','Notes','Study Center'],
 System:['AI Models','Settings','Backups','System Health']}
const tools=[...(!demo?recordPages:[]),'Research Center','Calendar','Design Studio','Asset Library','Video Recommendations','Trend Radar','Social Media',...(!demo?['AI Assistant','Video Studio','Audio Studio']:[])]
const all=Object.values(groups).flat()
const pages=all.filter(n=>['Dashboard','Content Studio','Projects','Tasks','Notes','Settings','Social Intelligence','Content Performance',...tools,...(!demo?['System Health','Backups','Account Connections']:[])].includes(n))
const icons=[I.LayoutDashboard,I.Sparkles,I.Telescope,I.ChartNoAxesCombined,I.Link,I.ChartBar,I.Users,I.Radar,I.ScanSearch,I.Lightbulb,I.FlaskConical,I.PenTool,I.Video,I.Palette,I.AudioLines,I.Images,I.CalendarDays,I.Share2,I.ChartColumn,I.Workflow,I.Users,I.FolderKanban,I.Wallet,I.ListChecks,I.NotebookPen,I.GraduationCap,I.Box,I.Settings,I.DatabaseBackup,I.Activity]
const kinds=['Content','Project','Task','Note'], routes=['Content Studio','Projects','Tasks','Notes']
const colors=['#ff3857','#39cde6','#ff9976','#f7bd52','#39d29b','#739cff','#b6c7d4']
const actions=[I.PenLine,I.FolderPlus,I.ListPlus,I.NotebookPen]
const stats=['Content Ideas','Scripts Ready','Videos Ready','Pending Approval','Published Posts','Active Projects']
const glyph=[I.Lightbulb,I.FileText,I.Clapperboard,I.Clock3,I.Send,I.Workflow]
const fields={Content:'topic platform type language audience status priority date project description script caption hashtags',Project:'status priority date description',Task:'status priority date project description',Note:'project description pinned'}
const labels={type:'Content type',date:'Deadline',audience:'Target audience',name:'Display name',timezone:'Time zone',offline:'Offline mode',cloud:'Allow future cloud processing'}
async function api(path,body?:any,signal?:AbortSignal){
 if(demo)return browserApi(path,body)
 const res=await fetch('/api/'+path,body===undefined?{}:{signal,method:'POST',headers:{'Content-Type':'application/json','X-Nexus':'1'},body:JSON.stringify(body)})
 const obj=await res.json()
 if(!res.ok)throw Error(typeof obj.detail==='string'?obj.detail:'Check the form fields and try again.')
 return obj
}
function Dialog({close,children}){
 return <dialog ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={close}><button className="x" aria-label="Close" onClick={close}><I.X/></button>{children}</dialog>
}
function App(){
 const view=useAppearance()
 const [welcome,W]=use(()=>demo&&!localStorage.getItem(key))
 async function reset(sample){
  try{
   if(!welcome){
    if(!window.confirm('Replace this demo, including designs and uploaded assets? Export it first to keep a copy.'))return
    await library('clear')
   }
   seed(sample);W(false);await load();location.hash='/Dashboard'
  }catch{E('Storage unavailable. Allow browser storage or free up space.')}
 }
 let route=useLocation().pathname.slice(1)
 try{route=decodeURIComponent(route)}catch{route='Dashboard'}
 const page=pages.includes(route)?route:'Dashboard',kind=kinds[routes.indexOf(page)]
 const [data,set]=use<any>(),[health,H]=use<any>({}),[modal,M]=use<any>(),[q,Q]=use(''),[filter,F]=use(''),[sort,S]=use('Recent'),[compact,C]=use(false),[menu,U]=use(false),[error,E]=use(''),[toast,T]=use(''),[busy,B]=use(false)
 const close=()=>{M(null);E('')}
 async function load(){try{set(await api('state'));E('')}catch{E('Cannot reach NEXUS. Reload the workspace and retry.')}}
 function monitor(){if(demo){H({Edition:'Web demo',Storage:'Browser only'});return}api('health').then(H).catch(()=>H({Backend:'Unavailable'}))}
 useEffect(()=>{load();monitor();const timer=setInterval(monitor,60000)
 function key(e){if(!document.querySelector('dialog')&&e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();M({search:''})}if(e.key==='Escape')U(false)}
 window.addEventListener('keydown',key);return()=>{clearInterval(timer);window.removeEventListener('keydown',key)}},[])
 useEffect(()=>{Q('');F('');S('Recent');U(false);close();window.scrollTo(0,0)},[page])
 useEffect(()=>{if(toast){const t=setTimeout(()=>T(''),3500);return()=>clearTimeout(t)}},[toast])
 async function run(path,body:any={}){
 if(busy)return
 B(true);E('')
 try{const msg=await api(path,body);close();T(msg);await load()}catch(e){E(String(e))}finally{B(false)}
 }
 if(welcome)return <div className="dark welcome" data-skin="Spider Protocol"><section><Mark/><small>NEXUS / INTERACTIVE DEMO</small><h1>Your creative workspace</h1><p>This interactive demo stores your changes in this browser. No account is required. Local AI and native media processing are available in the desktop edition.</p><p>Local chat requires Ollama. Local clip export requires FFmpeg. Use sample data only. Browser storage can be cleared and is not a backup.</p><div className="row"><button className="primary" onClick={()=>reset(true)}>Explore sample workspace</button><button onClick={()=>reset(false)}>Start empty workspace</button></div>{error}</section></div>
 if(!data)return <main>{error||'Opening your workspace…'} {error&&<button onClick={load}>Retry</button>}</main>
 const {prefs:p,items,options}=data, projects=items.filter(r=>r.kind==='Project'),content=items.filter(r=>r.kind==='Content'),tasks=items.filter(r=>r.kind==='Task')
 const zone=Intl.supportedValuesOf('timeZone').includes(p.timezone)||p.timezone==='UTC'?p.timezone:Intl.DateTimeFormat().resolvedOptions().timeZone
 const day=(date:any)=>new Date(date).toLocaleDateString('sv-SE',{timeZone:zone})
 const now=new Date(),today=day(now),hour=Number(now.toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:zone}))
 const weekly=Array.from({length:7},(_,i)=>{const d=new Date(today+'T12:00Z');d.setUTCDate(d.getUTCDate()+i-6);return {day:d.toLocaleDateString('en',{weekday:'short',timeZone:'UTC'}),Created:content.filter(r=>day(r.created)===d.toISOString().slice(0,10)).length}})
 const count=s=>content.filter(r=>r.status===s).length
 const edit=(k,row:any={})=>M({kind:k,title:'',status:options[k][0],platform:p.platform,language:p.language,priority:'Normal',type:data.types[0],...row})
 function save(row){
 const {id,kind,created,updated,...body}=row
 if(body.status==='Archived'&&id){const old=items.find(r=>r.id===id);if(old&&old.status!=='Archived')body.previous=old.status}
 run('save/'+kind+(id?'?id='+id:''),body)
 }
 const matches=(r,s)=>Object.values(r).join(' ').toLowerCase().includes(s.toLowerCase())
 const due=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')
 const shown=items.filter(r=>r.kind===kind&&matches(r,q)&&(!filter||r.status===filter||r.priority===filter)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(sort==='Title'?a.title.localeCompare(b.title):sort==='Deadline'?due(a,b):0))
 const exports=(k='')=>demo?<>{['json','csv'].map(f=><button key={f} onClick={()=>download(k+'.'+f,f==='json'?JSON.stringify(items.filter(r=>r.kind===k)):csv(items.filter(r=>r.kind===k)))}>{f.toUpperCase()}</button>)}</>:<>{['json','csv'].map(f=><a className="btn" key={f} href={'/api/export/'+f+'?kind='+k}><I.Download/>{f.toUpperCase()}</a>)}</>
 const confirm=(text,path)=>M({confirm:text,path})
 function list(rows,k='',full=false){
 if(!rows.length)return <div className="empty"><I.Inbox/>{full&&(q||filter)?'No matching records':full?'No records yet':k?'No '+({Content:'content yet',Project:'active projects',Task:'upcoming tasks',Note:'notes yet'}[k]):'No activity yet'}{k&&<button onClick={()=>edit(k)}>+ New {k}</button>}</div>
 return rows.map(r=>{
 const linked=items.filter(x=>x.project===r.id), t=linked.filter(x=>x.kind==='Task'),done=t.filter(x=>x.status==='Completed').length
 const Icon=actions[kinds.indexOf(r.kind)]
 return <div key={r.id} className="entry">
 {r.kind==='Task'&&<input disabled={busy} aria-label={'Complete '+r.title} type="checkbox" checked={r.status==='Completed'} onChange={e=>save({...r,status:e.target.checked?'Completed':'Open'})}/>}
 <button className="record" onClick={()=>edit(r.kind,r)}><Icon/><span><b>{r.pinned?'★ ':''}{r.title}</b><small>{[r.kind==='Content'?r.platform:r.kind,r.status,r.date,r.kind!=='Note'&&r.priority,projects.find(a=>a.id===r.project)?.title].filter(Boolean).join(' · ')}</small>
 {r.kind==='Project'&&<small>{done}/{t.length} tasks · {linked.filter(x=>x.kind==='Content').length} content <progress value={done} max={t.length||1}/></small>}
 {full&&r.description&&<small className="snippet">{r.description}</small>}</span></button>
 {full&&<div className="row">{kind==='Content'&&<><button onClick={()=>save({...r,id:null,title:(r.title.slice(0,193)+' (copy)'),status:'Idea'})}>Duplicate</button><button onClick={()=>save({...r,status:r.status==='Archived'?r.previous:'Archived'})}>{r.status==='Archived'?'Restore':'Archive'}</button></>}
 {kind==='Note'&&<button onClick={()=>save({...r,pinned:!r.pinned})}>{r.pinned?'Unpin':'Pin'}</button>}
 <button aria-label="Delete" onClick={()=>confirm('Delete “'+r.title+'”?','delete/'+r.id)}><I.Trash2/></button></div>}</div>})
 }
 function field(f){
 const val=modal[f]??'',label=f==='date'&&modal.kind==='Content'?'Scheduled date':f==='description'&&modal.kind==='Note'?'Note body':labels[f]||f[0].toUpperCase()+f.slice(1)
 const choices={platform:data.platforms,type:data.types,status:options[modal.kind],priority:['Low','Normal','High'],theme:['dark','light'],timezone:['', 'UTC',...Intl.supportedValuesOf('timeZone')]}[f]
 const change=v=>M({...modal,[f]:v,...(f==='offline'&&v?{cloud:false}:{})})
 const props={value:val,onChange:e=>change(e.target.value)}
 const long=['description','script','caption'].includes(f)
 return <label key={f} className={long||f==='title'?'wide':''}>{label}
 {['offline','cloud','pinned'].includes(f)?<input type="checkbox" checked={!!val} disabled={f==='cloud'&&modal.offline} onChange={e=>change(e.target.checked)}/>:
 f==='project'?<select {...props}><option value="">No project</option>{projects.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>:
 choices?<select {...props}>{choices.map(v=><option key={v} value={v}>{v||'System default'}</option>)}</select>:
 long?<textarea rows={modal.kind==='Note'?10:4} {...props}/>:<input type={f==='date'?'date':'text'} autoFocus={f==='title'} required={['title','language'].includes(f)} maxLength={f==='title'?200:f==='name'?50:500000} {...props}/>}</label>
 }
 const quick=<div className="row quick">{kinds.map((k,i)=>{const A=actions[i];return <button key={k} onClick={()=>edit(k)}><A style={{color:colors[i]}}/>New {k}</button>})}</div>
 const healthPanel=(full=false)=><section><h2>System health <button aria-label="Refresh" onClick={monitor}><I.RefreshCw/></button></h2>{Object.entries(health).filter(([n])=>full||['Backend','Database','Drive free','Ollama service','Selected model'].includes(n)).map(([n,v])=><div className="line" key={n}>{n}<b>{n==='Selected model'?(localStorage.getItem('nexus.model')||'None'):String(v)}</b></div>)}</section>
 const distribution=options.Content.filter(count)
 let angle=0
 const gradient=distribution.map((s,i)=>{const start=angle;angle+=count(s)/content.length*360;return colors[i%7]+' '+start+'deg '+angle+'deg'}).join(',')
 const fault=error&&<p role="alert">{error} <button onClick={()=>E('')}>Dismiss</button></p>
 const theme=view.prefs.theme||(p.theme==='light'?'White Web':'Spider Protocol')
 const light=theme==='White Web'

 return <div data-page={page} data-skin={theme} data-reduced={view.reduced} className={[light?'light':'dark',compact?'compact':'',menu?'open':''].join(' ')}>
 {view.intro&&<Startup show={view.show}/>}
 <aside><div className="brand"><Mark/><span>NEXUS<small>SPIDER PROTOCOL</small></span></div>
 <nav>{Object.entries(groups).map(([g,links])=><React.Fragment key={g}><h4>{g}</h4>{links.filter(n=>pages.includes(n)).map(n=>{const Icon=icons[all.indexOf(n)];return <NavLink aria-label={n} title={n} key={n} to={'/'+n} onClick={()=>U(false)} className={page===n?'active':''}><Icon/><span>{n}</span></NavLink>})}</React.Fragment>)}</nav>
 <button className="profile" onClick={()=>M(p)}><strong>{(p.name||(demo?'W':'L'))[0]}</strong><span>{p.name||(demo?'Web workspace':'Local workspace')}<small>Preferences</small></span></button></aside>
 {menu&&<button className="shade" aria-label="Close menu" onClick={()=>U(false)}/>}
 <main><header inert={busy}><button aria-label="Toggle navigation" onClick={()=>innerWidth<=850?U(!menu):C(!compact)}><I.PanelLeft/></button><button className="search" onClick={()=>M({search:''})}><I.Search/><span>Search workspace</span><kbd>Ctrl K</kbd></button><div className="spacer"/><small className="connection">{demo?'Web edition':health.Backend==='Online'?'● Local server':health.Backend||'Checking…'} · {demo?'Browser storage':p.offline?'Offline mode':'Local only'}</small><NavLink aria-label="Appearance" to="/Settings"><I.SlidersHorizontal/></NavLink><button aria-label="Toggle theme" onClick={()=>{view.patch({theme:''});run('settings',{...p,theme:light?'dark':'light'})}}>{!light?<I.Sun/>:<I.Moon/>}</button><button aria-label="Activity" onClick={()=>M({activity:true})}><I.Bell/></button><button className="primary" onClick={()=>M({quick:true})}><I.Plus/>Create</button></header>
 <article inert={busy}> {!modal&&fault}
 {demo&&<div className="demo row"><b>{data.sample?'SAMPLE DATA':'BROWSER WORKSPACE'}</b><small>Browser only · Export before clearing storage</small><button onClick={async()=>{try{download('nexus-workspace.json',JSON.stringify({...data,library:await library()}))}catch{E('Could not read browser library.')}}}>Export workspace</button><button onClick={()=>reset(!data.sample)}>Reset demo · {data.sample?'start empty':'load sample'}</button></div>}
 <Hero hidden={page!=='Dashboard'} view={view} theme={theme} create={()=>edit('Content')} greeting={'Good '+(hour<12?'morning':hour<18?'afternoon':'evening')+(p.name?', '+p.name:'')} date={now.toLocaleDateString('en-US',{dateStyle:'full',timeZone:zone})}/>
 {page==='Dashboard'?<>
 {quick}
 <div className="stats">{stats.map((s,i)=>{const Icon=glyph[i];return <TiltCard key={s} enabled={!view.reduced&&view.prefs.motion>0&&view.prefs.tilt&&theme!=='Developer'}><Icon style={{color:colors[i],background:colors[i]+'18'}}/><strong>{i===5?projects.filter(r=>r.status==='Active').length:count(['Idea','Script Ready','Video Ready','Review','Published'][i])}</strong><small>{s}</small></TiltCard>})}</div>
 <div className="panels"><section><h2>Content creation <small>Last 7 days</small></h2><div className="chart">{weekly.every(r=>!r.Created)&&<span>No content created this week</span>}<ResponsiveContainer width="100%" height={168}><BarChart data={weekly}><XAxis dataKey="day" stroke="var(--mut)" fontSize={12} tickLine={false}/><YAxis width={28} allowDecimals={false} domain={[0,'auto']} stroke="var(--mut)" fontSize={12}/><Tooltip contentStyle={{background:'var(--card)'}}/><Bar dataKey="Created" fill="var(--signal)" radius={[5,5,0,0]} maxBarSize={24} background={{fill:'#918acf12'}}/></BarChart></ResponsiveContainer></div></section>
 <section><h2>Content status</h2><div className="dist"><div className="ring" style={{background:gradient?'conic-gradient('+gradient+')':undefined}}><strong>{content.length}<small>Total</small></strong></div><div>{(distribution.length?distribution:['Idea','Draft','Review','Published']).map((s,i)=><div className="line" key={s}><span style={{color:colors[i%7]}}>●</span>{s}<b>{count(s)}</b></div>)}</div></div></section>
 {['Recent content','Upcoming tasks','Active projects','Recent activity'].map((n,i)=><section key={n}><h2>{n}{i<3&&<NavLink to={'/'+routes[[0,2,1][i]]}>View all ↗</NavLink>}</h2>{list([content,tasks.filter(r=>r.status==='Open'&&r.date).sort(due),projects.filter(r=>r.status==='Active'),items][i].slice(0,4),['Content','Task','Project',''][i])}</section>)}
 {healthPanel()}</div></>:<>
 <h1>{page}</h1>
 {!demo&&recordPages.includes(page)?<Records key={page} page={page} items={items} edit={edit} remove={confirm} save={save}/>:page==='Calendar'?<Calendar items={items} edit={edit}/>:
 !demo&&['Video Studio','Audio Studio'].includes(page)?<Media key={page} video={page==='Video Studio'}/>:page==='AI Assistant'&&!demo?<Assistant items={items} save={save} api={api} confirmDelete={confirm}/>:
 page==='Social Media'?<Queue items={items} edit={edit}/>:
 page==='Video Recommendations'?<Ideas api={api} edit={edit}/>:
 ['Design Studio','Asset Library'].includes(page)?<Creative key={page} design={page==='Design Studio'} items={items}/>:
 ['Research Center','Trend Radar'].includes(page)?<Research key={page} items={items} edit={edit} save={save} trend={page==='Trend Radar'}/>:
 intelligence.includes(page)?<Social key={page} page={page} api={api} items={items}/>:kind?<section><div className="row tools"><input placeholder={'Search '+page} value={q} onChange={e=>Q(e.target.value)}/>{kind!=='Note'&&<select aria-label="Filter" value={filter} onChange={e=>F(e.target.value)}><option value="">All statuses</option>{[...options[kind],'High','Normal','Low'].map(v=><option key={v}>{v}</option>)}</select>}<select aria-label="Sort" value={sort} onChange={e=>S(e.target.value)}><option>Recent</option><option>Title</option><option>Deadline</option></select>{exports(kind)}<button className="primary" onClick={()=>edit(kind)}>New {kind}</button></div>{list(shown,kind,true)}</section>:
 page==='Settings'?<><Studio view={view} theme={theme}/><section><h2>Workspace preferences<button onClick={()=>M(p)}>Edit preferences</button></h2>{Object.entries(p).map(([k,v])=><div className="line" key={k}>{labels[k]||k}<b>{String(v)||'System default'}</b></div>)}<p>Data folder · {data.folder}</p><p>Paid providers disabled · Publishing requires approval · No cloud execution in this version</p></section></>:
 !demo&&page==='System Health'?healthPanel(true):
 !demo&&page==='Backups'?<section><h2>Database snapshots</h2><p>Records, preferences and imported social analytics. Copy external assets separately. Times in UTC.</p><div className="row"><button className="primary" disabled={busy} onClick={()=>run('backup')}>Create backup</button>{exports()}</div>{!data.backups.length&&<p>No snapshots yet.</p>}{data.backups.map(n=><div className="entry" key={n}><a href={'/api/download/'+n}>{n} ↓</a><button onClick={()=>run('check/'+n)}>Validate</button><button onClick={()=>confirm('Replace all records and preferences with '+n+'? A safety snapshot will be saved first.','check/'+n+'?restore=true')}>Restore</button></div>)}</section>:
 null}</>}
 </article></main>
 {modal&&<Dialog close={close}>{modal.confirm?<><h2>{modal.confirm}</h2><div className="row"><button onClick={close}>Cancel</button><button disabled={busy} className="primary" onClick={()=>run(modal.path,{confirm:true})}>Confirm</button></div></>:modal.quick?<><h2>Quick create</h2>{quick}</>:modal.activity?<><h2>Recent changes</h2>{list(items.slice(0,15))}</>:modal.search!==undefined?<><h2>Search workspace</h2><input autoFocus placeholder="Search pages and records" value={modal.search} onChange={e=>M({search:e.target.value})}/>{pages.filter(n=>matches([n],modal.search)).map(n=><NavLink className="line" key={n} to={'/'+n} onClick={close}>{n}</NavLink>)}{list(items.filter(r=>matches(r,modal.search)))}</>:<form onSubmit={e=>{e.preventDefault();modal.kind?save(modal):(modal.theme!==p.theme&&view.patch({theme:''}),run('settings',modal))}}><h2>{modal.kind?(modal.id?'Edit ':'New ')+modal.kind:'Preferences'}</h2>{modal.kind==='Content'&&<button type="button" onClick={()=>{if(!modal.script||window.confirm('Replace script with a tutorial outline?'))M({...modal,script:'Problem — '+modal.title+'\nShow the outcome.\nWalk through the steps.\nVerify limitations.\nInvite a follow-up question.'})}}>Tutorial template</button>}<div className="form">{(modal.kind?'title '+fields[modal.kind]:demo?'name theme language timezone platform':'name theme language timezone platform offline cloud').split(' ').map(field)}</div>
 {modal.id&&modal.kind==='Project'&&items.filter(r=>r.project===modal.id).map(r=><p key={r.id}>{r.kind} · {r.title} · {r.status}</p>)}
 <footer><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}>Save</button></footer></form>}{fault}</Dialog>}
 {toast&&<div role="status">{toast}</div>}</div>
}
createRoot(document.getElementById('root')!).render(<HashRouter><App/></HashRouter>)

export const demo=import.meta.env.MODE==='demo'
export const key='nexus.studio.demo.v1'
export function download(name:string,value:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([value],{type:name.endsWith('csv')?'text/csv':'application/json'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
export function csv(rows:any[]){
 const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r))))
 const escape=v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 return [keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(escape).join(',')).join('\r\n')
}
export function iso(d=new Date()){
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const date=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);return d}
const names=['Build a local AI reading list','Python file organizer','How a code editor searches','A free study planner','Build a voice notes app','Local AI on a laptop','How webhooks deliver events','An offline developer toolkit','A week with SQLite','Automate lecture summaries','Inside a clipboard manager','Design a keyboard launcher','Build a personal RSS reader','Compare offline search tools','A tiny task scheduler']
export function seed(sample:boolean){
 const items:any[]=[],rows:any[]=[]
 function add(kind,title,status,i,extra={}){
  const created=date(-i%7).toISOString()
  items.push({kind,title,status,created,updated:created,id:crypto.randomUUID(),priority:'Normal',date:'',project:'',description:'',pinned:false,...extra})
  return items.at(-1).id
 }
 if(sample){
  const project=add('Project','Developer tools explained','Active',2,{date:iso(date(8))})
  add('Project','Local AI field notes','Active',1,{date:iso(date(12))})
  names.forEach((title,i)=>{
   add('Content',title,['Idea','Script Ready','Video Ready','Review','Published','Idea','Published'][i%7],i,{platform:i%2?'YouTube':'Instagram',type:i%2?'Long Video':'Reel',language:'English',project,date:i<4?iso(date(i+1)):''})
   const views=[6200,3800,4100,8000,2400,7000,5900,8700,3300,3800,6200,9100,5400,6300,2800][i]
   rows.push({title,externalId:'example-'+i,platform:'YouTube',account:'Sample channel',format:'Short',period:'First 7d',observed:iso(date(-i)),promotion:'Organic',pillar:['Local AI','Coding','Software Reviews'][i%3],metrics:{views,shares:16+i},rates:{'Shares / 1k views':+(1000*(16+i)/views).toFixed(2)}})
  })
  ;['Outline the next tutorial','Record a terminal walkthrough','Review captions'].forEach((t,i)=>add('Task',t,'Open',i,{project,date:iso(date(i+1))}))
  add('Note','Recording checklist','Note',0,{description:'Close private tabs. Check microphone levels. Record the outcome first.'})
 }
 const state={sample,items,rows,prefs:{theme:'dark',offline:true,cloud:false,name:'',language:'English',platform:'YouTube',timezone:''},
 options:{Content:['Idea','Researching','Draft','Script Ready','Production','Video Ready','Review','Approved','Scheduled','Published','Archived'],Project:['Active','Planned','On hold','Completed'],Task:['Open','Completed'],Note:['Note']},
 platforms:'YouTube|YouTube Shorts|Instagram|Facebook|LinkedIn|Pinterest|TikTok|Telegram|Blog|Other'.split('|'),types:'Content Idea|Short Video|Long Video|Reel|Carousel|Image Post|Article|Newsletter|Text Post|Other'.split('|'),folder:'This browser',version:'0.2.0-alpha.1'}
 localStorage.setItem(key,JSON.stringify(state))
}
export async function browserApi(path:string,body?:any){
 const state=JSON.parse(localStorage.getItem(key)||'null')
 if(path==='health')return {Storage:'Browser only',Edition:'Web demo'}
 if(path==='state')return state
 if(path==='social')return {rows:state.rows}
 const [op,k]=path.split('?')[0].split('/')
 const id=op==='delete'?k:new URLSearchParams(path.split('?')[1]).get('id')
 const prev=state.items.find(r=>r.id===id)
 if(id&&!prev)throw Error('Record changed. Reload this tab.')
 if(op==='settings')state.prefs=body
 else if(op==='delete'){
  if(!body.confirm||state.items.some(r=>r.project===id))throw Error('Unlink associated records first.')
  state.items=state.items.filter(r=>r.id!==id)
 }else if(op==='save'){
  if(!body.title.trim()||!state.options[k]?.includes(body.status))throw Error('Enter a title and valid status.')
  const now=new Date().toISOString()
  state.items=[{...body,id:id||crypto.randomUUID(),kind:k,created:prev?.created||now,updated:now},...state.items.filter(r=>r.id!==id)]
 }else throw Error('Local edition only')
 localStorage.setItem(key,JSON.stringify(state))
 return op==='delete'?'Deleted':'Saved in browser'
}

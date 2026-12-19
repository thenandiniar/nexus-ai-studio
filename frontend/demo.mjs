import {chromium,expect} from '@playwright/test'
import {createServer} from 'node:http'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const prefix='/nexus-ai-studio/'
const server=createServer((req,res)=>{
 const name=req.url.slice(prefix.length)||'index.html'
 if(!req.url.startsWith(prefix)||!/^([\w-]+\/)?[\w.-]+$/.test(name)||!fs.existsSync('web-dist/'+name)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html')
 fs.createReadStream('web-dist/'+name).pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+prefix
const dir='../docs/screenshots/release/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:950}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();errors.push('Unexpected request');return r.abort()})
 p.setDefaultTimeout(15000)
 const text=s=>p.getByText(s,{exact:true}).first(),click=s=>text(s).click(),nav=async n=>{await p.locator('nav').getByText(n,{exact:true}).click();await expect(p.locator('[data-page]')).toHaveAttribute('data-page',n)}
 const shot=async n=>{await p.waitForTimeout(500);await p.screenshot({path:dir+n+'.png'})}
 await p.goto(url);await click('Explore sample workspace')
 await p.locator('canvas[data-stats]').waitFor()
 if(process.env.RECORD_DEMO){
  fs.mkdirSync('../.cache',{recursive:true})
  const tmp=fs.mkdtempSync('../.cache/demo-recording')
  const cdp=await p.context().newCDPSession(p)
  const times=[]
  cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   if(times.length&&metadata.timestamp-times.at(-1)<.19)return
   fs.writeFileSync(tmp+'/'+times.length+'.jpg',Buffer.from(data,'base64'))
   times.push(metadata.timestamp)
  })
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:810,maxHeight:536})
  for(let i=0;i<18;i++){
   await p.mouse.move(1120+170*Math.sin(i*.25),320+70*Math.cos(i*.28))
   if(i===7)await p.mouse.click(1110,290)
   await p.waitForTimeout(125)
  }
  for(const n of ['Content Studio','Social Intelligence','Calendar','Design Studio','Dashboard']){
   await nav(n);await p.waitForTimeout(1300)
  }
  await cdp.send('Page.stopScreencast')
  fs.writeFileSync(tmp+'/list.txt',times.map((t,i)=>"file '"+i+".jpg'\nduration "+Math.min(1.6,(times[i+1]||t+.2)-t)).join('\n'))
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',tmp+'/list.txt','-filter_complex','fps=5,scale=720:-1,split[a][b];[a]palettegen=max_colors=112[p];[b][p]paletteuse=dither=bayer','-loop','0',dir+'preview.gif'])
  console.log('Captured demo frames',times.length)
 }
 await shot('dashboard')
 await p.locator('.viewport').hover()
 await shot('dashboard-3d')
 await p.setViewportSize({width:390,height:844});await shot('mobile')
 await expect.poll(()=>p.evaluate(()=>document.body.scrollWidth)).toBe(390)
 await p.setViewportSize({width:1440,height:950})
 for(const [n,file] of Object.entries({'Content Studio':'content-studio','Social Intelligence':'analytics','Projects':'projects','Calendar':'calendar','Design Studio':'design-studio','Settings':'appearance','Video Recommendations':'ideas'})){
  await nav(n);await shot(file)
  if(n==='Social Intelligence'){await expect(p.locator('.social h1')).toHaveCount(3);await p.getByLabel('pillar').selectOption('Coding');await expect(p.locator('.social h1')).toHaveCount(1)}
  if(n==='Design Studio'){await click('Save design');await text('Load').waitFor();const [out]=await Promise.all([p.waitForEvent('download'),click('PNG')]);expect(out.suggestedFilename()).toBe('design.png')}
 }
 await click('Draft in Content Studio');await p.locator('dialog textarea').first().waitFor();await p.keyboard.press('Escape')
 await nav('Calendar');await click('Schedule content')
 await p.locator('dialog').getByLabel('Title').fill('Calendar test')
 await click('Save');await text('Calendar test').waitFor()
 await p.reload();await text('Calendar test').waitFor()
 await click('Calendar test');await p.locator('dialog').getByLabel('Title').fill('Revised');await click('Save');await text('Revised').waitFor()
 await nav('Research Center');await p.getByLabel('Title').fill('Test research')
 await p.getByLabel('Source URL').fill('https://example.com/');await click('Save research');await p.locator('summary').filter({hasText:'Test research'}).waitFor()
 await nav('Asset Library')
 await p.locator('input[type=file]').setInputFiles(dir+'mobile.png');await text('mobile.png').waitFor();await click('Favorite');await text('Unfavorite').waitFor()
 for(const k of ['Project','Task','Note','Content']){
  await nav('Dashboard');await click('New '+k)
  await p.locator('dialog').getByLabel('Title').fill('Created '+k)
  await click('Save');await text('Created '+k).waitFor()
  await nav(k==='Content'?'Content Studio':k+'s')
  await click('Created '+k)
  await p.locator('dialog').getByLabel('Title').fill('Changed '+k);await click('Save')
  const row=p.locator('.entry').filter({hasText:'Changed '+k}).first()
  await row.getByLabel('Delete').click();await click('Confirm');await expect(row).toHaveCount(0)
 }
 const [out]=await Promise.all([p.waitForEvent('download'),click('Export workspace')])
 const exported=JSON.parse(fs.readFileSync(await out.path()))
 expect(exported.library.length).toBe(2)
 await p.getByLabel('Toggle theme').click();await p.locator('.light').waitFor()
 p.once('dialog',d=>d.accept());await click('Reset demo · start empty');await text('BROWSER WORKSPACE').waitFor()
 await expect(p.locator('.stats strong').first()).toHaveText('0')
 await nav('Asset Library');await expect(p.locator('.entry')).toHaveCount(0)
 await p.reload();await text('BROWSER WORKSPACE').waitFor()
 for(const link of await p.locator('nav a').all()){
  const title=await link.getAttribute('aria-label')
  await link.click()
  await expect(p.locator('[data-page]')).toHaveAttribute('data-page',title)
  await p.setViewportSize({width:390,height:844})
  await p.waitForTimeout(140)
  if(await p.evaluate(()=>document.body.scrollWidth>390))throw Error('Mobile overflow on '+title)
  await p.setViewportSize({width:1440,height:950})
  await expect(p.locator('article')).not.toContainText('Coming Soon')
 }
 expect(errors).toEqual([])
 await p.evaluate(()=>localStorage.clear())
 await p.reload()
 await click('Start empty workspace')
 await text('BROWSER WORKSPACE').waitFor()
 await expect(p.locator('.stats strong').first()).toHaveText('0')
 console.log('Static subpath browser checks passed')
}finally{await b.close();server.close()}


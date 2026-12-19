import {chromium,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
fs.mkdirSync('../.cache',{recursive:true})
const env={...process.env,NEXUS_DATA:fs.mkdtempSync(path.resolve('../.cache/spider ')),NEXUS_PORT:'8794',NEXUS_NO_BROWSER:'1'}
const cmd=k=>execFileSync('cmd.exe',['/c',k+'.bat'],{cwd:'..',env,stdio:'inherit'})
const dir='../docs/screenshots/spider-protocol/'
fs.mkdirSync(dir,{recursive:true})
cmd('start')
let browser
try{
browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const p=await browser.newPage({viewport:{width:1440,height:900}})
p.setDefaultTimeout(10000)
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
const nav=n=>p.locator('nav').getByText(n,{exact:true}).click()
const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:dir+name+'.png'})}
const scene=p.locator('.viewport canvas[data-stats]')
const stats=async()=>JSON.parse(await scene.getAttribute('data-stats'))
const url='http://127.0.0.1:8794/'
await p.goto(url)
await p.getByText('Skip',{exact:true}).click()
await scene.waitFor()
console.log(await stats())
await shot('dashboard-full-3d')
if(process.env.PREVIEW){
 const cdp=await p.context().newCDPSession(p)
 const frames=[]
 const tmp=fs.mkdtempSync('../.cache/capture')
 cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  fs.writeFileSync(tmp+'/'+frames.length+'.jpg',Buffer.from(data,'base64'))
  frames.push(metadata.timestamp)
 })
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1440,maxHeight:900})
 for(let i=0;i<54;i++){
  await p.mouse.move(1090+225*Math.sin(i*.13),260-98*Math.cos(i*.15))
  if(i===20||i===42)await p.mouse.click(1090,250)
  await p.waitForTimeout(90)
 }
 await p.mouse.move(550,550)
 await p.waitForTimeout(900)
 await cdp.send('Page.stopScreencast')
 fs.writeFileSync(tmp+'/frames.txt',frames.map((t,i)=>"file '"+i+".jpg'\nduration "+((frames[i+1]||t+.1)-t)).join('\n'))
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i',tmp+'/frames.txt','-vf','fps=24,format=yuv420p','-threads','2','-preset','veryfast','-movflags','+faststart',dir+'preview.mp4'])
 console.log('Captured frames',frames.length)
}
const bounds=await p.locator('.viewport').boundingBox()
await p.screenshot({path:dir+'mechanical-spider.png',clip:{...bounds,x:bounds.x+70,width:bounds.width-140}})
console.log('Frame sample',await scene.evaluate(async canvas=>{
 const frames=[]
 const observer=new MutationObserver(()=>frames.push(performance.now()))
 observer.observe(canvas,{attributes:true,attributeFilter:['data-stats']})
 await new Promise(r=>setTimeout(r,3000))
 observer.disconnect()
 return {frames:frames.length,spanMs:Math.round(frames.at(-1)-frames[0]),quality:JSON.parse(canvas.dataset.stats).quality}
}))
await p.locator('.viewport').hover()
await expect.poll(async()=>+(await stats()).pull).toBeGreaterThan(.1)
await p.locator('.viewport').click()
await expect.poll(async()=>+(await stats()).inspection).toBeGreaterThan(.05)
for(const [width,height,name] of [[1920,1080,'large'],[1366,768,'dashboard-laptop'],[1280,720,'small'],[768,1024,'tablet'],[390,844,'dashboard-mobile']]){
 await p.setViewportSize({width,height})
 await shot(name)
 await expect.poll(()=>p.evaluate(()=>document.body.scrollWidth)).toBe(width)
}
await p.setViewportSize({width:1440,height:900})
await nav('Settings')
await shot('appearance-studio')
for(const mode of ['Cinematic','Balanced','Eco','Off']){
 await p.getByLabel('Graphics quality').selectOption(mode)
 await nav('Dashboard')
 if(mode==='Off')await expect(p.locator('canvas')).toHaveCount(0)
 else {await scene.waitFor();console.log(await stats());expect((await stats()).quality).toBe(mode)}
 if(mode==='Eco')await shot('performance-mode')
 await nav('Settings')
}
await p.reload()
await expect(p.getByLabel('Graphics quality')).toHaveValue('Off')
await p.getByLabel('Graphics quality').selectOption('Balanced')
for(const name of ['Scarlet','Stealth','White Web','Neon Web','Multiverse','Developer']){
 await p.getByRole('button',{name,exact:true}).click()
 await nav('Dashboard')
 if(name!=='Developer')await scene.waitFor()
 await shot(name.toLowerCase().replace(' ','-')+'-theme')
 await nav('Settings')
}
await p.getByText('Reset appearance').click()
await p.getByText('Replay intro').click()
await p.keyboard.press('Escape')
await expect(p.locator('.intro')).toHaveCount(0)
for(const n of ['Content Studio','System Health']){await nav(n);await shot(n.toLowerCase().replace(' ','-'))}
console.log('Checking reduced motion')
await p.emulateMedia({reducedMotion:'reduce'})
await nav('Dashboard')
await p.reload()
await expect(p.locator('[data-reduced=true]')).toBeVisible()
await scene.waitFor()
await scene.evaluate(c=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})))
await p.getByText(/STATIC/).waitFor()
console.log('Checking static fallback')
await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
await p.reload()
await p.getByText(/STATIC/).waitFor()
await expect(p.locator('.viewport .mark')).toBeVisible({timeout:10000})
console.log('Visual checks passed')
}finally{await browser?.close();cmd('stop')}

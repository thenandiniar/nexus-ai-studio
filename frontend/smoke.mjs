import {chromium,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
const env={...process.env,NEXUS_DATA:fs.mkdtempSync(path.resolve('../.cache/browser test ')),NEXUS_PORT:'8791',NEXUS_NO_BROWSER:'1'}
const cmd=k=>execFileSync('cmd.exe',['/c',k+'.bat'],{cwd:'..',env,stdio:'inherit'})
cmd('start')
let b
try{
cmd('start')
b=await chromium.launch({channel:'chrome'})
const p=await b.newPage()
p.setDefaultTimeout(4000)
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8791/')?r.continue():r.abort())
await p.goto('http://127.0.0.1:8791')
const txt=s=>p.getByText(s,{exact:true}).first(), click=s=>txt(s).click(), dialog=p.locator('dialog')
await txt('Content Ideas').waitFor()
for(let [width,height] of [[1440,960],[390,844],[1280,800]]){
 await p.setViewportSize({width,height})
 await p.waitForTimeout(450)
 await expect.poll(()=>p.evaluate(()=>document.body.scrollWidth)).toBe(width)
 await p.screenshot({path:'../.cache/dashboard-'+width+'.png',fullPage:true})
 if(width===390){await p.getByLabel('Toggle navigation').click();await click('Notes');await p.getByLabel('Toggle navigation').click();await click('Dashboard')}
}
for(const k of ['Project','Content','Task','Note']){
 await click('New '+k)
 await dialog.getByLabel('Title').fill('Check '+k)
 if(k==='Task')await dialog.getByLabel('Deadline').fill('2028-01-01')
 await click('Save');await expect(dialog).toHaveCount(0)
 await txt('Check '+k).waitFor()
}
await expect(p.locator('.stats strong').first()).toHaveText('1')
await click('Check Content');await dialog.getByLabel('Title').fill('Edited');await click('Save')
await txt('Edited').waitFor()
await p.getByLabel('Complete Check Task').first().click();await expect(p.getByLabel('Complete Check Task').first()).toBeChecked()
await p.keyboard.press('Control+k');await dialog.getByPlaceholder('Search pages and records').fill('Edited');await expect(dialog.getByText('Edited')).toBeVisible()
await p.keyboard.press('Escape')
await p.getByLabel('Toggle theme').click();await p.locator('.light').waitFor()
await click('Backups');await click('Create backup');await click('Validate');await p.getByText(/Valid backup/).waitFor()
await click('Content Studio')
const search=p.getByPlaceholder('Search Content Studio')
await search.fill('absent');await expect(p.locator('.empty')).toContainText('No matching records')
await search.fill('Edited');await txt('Edited').waitFor()
await p.getByLabel('Filter').selectOption('Published');await expect(p.locator('.empty')).toContainText('No matching records')
await p.getByLabel('Filter').selectOption('Idea');await txt('Edited').waitFor()
await p.getByLabel('Filter').selectOption('')
await click('Archive');await click('Restore');await click('Duplicate');await txt('Edited (copy)').waitFor()
await click('Backups');await click('Restore');await click('Confirm');await p.getByText(/Safety copy/).waitFor()
cmd('backup');cmd('stop');cmd('start')
await p.reload();await click('Dashboard');await txt('Edited').waitFor();await expect(p.locator('.stats strong').first()).toHaveText('1')
await p.locator('.light').waitFor()
await click('Account Connections')
await p.getByLabel('Account alias').fill('Synthetic only')
await p.locator('input[type=file]').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from('Video,Video title,Date,Views\nxyz,Synthetic only,2025-02-01,567')})
await click('Preview import')
await click('Confirm import')
await txt('Undo import').waitFor()
await click('Social Intelligence')
await p.getByText(/Median views/).waitFor()
await expect(p.locator('.social h1')).toContainText('567')
await p.setViewportSize({width:390,height:844})
await expect.poll(()=>p.evaluate(()=>document.body.scrollWidth)).toBe(390)
await p.setViewportSize({width:1280,height:800})
await click('Account Connections')
p.once('dialog',d=>d.accept())
await click('Undo import')
await txt('No saved batches.').waitFor()
const go=async n=>{await p.locator('nav').getByText(n,{exact:true}).click();await expect(p.locator('[data-page]')).toHaveAttribute('data-page',n)}
await go('AI Assistant')
await p.getByLabel('Prompt',{exact:true}).fill('Manual example')
await click('Save prompt')
await expect(p.locator('article pre')).toContainText('Manual example')
for(const [page,action] of Object.entries({'Finance':'entry','Study Center':'card','Clients':'client','Automations':'workflow','Experiment Tracker':'experiment'})){
 await go(page)
 await click('New '+action)
 const form=p.locator('article form')
 await form.locator('input[type=text]').first().fill('Synthetic '+action)
 if(page==='Finance')await form.getByLabel('Amount').fill('42.10')
 if(page==='Study Center')await form.getByLabel('Answer').fill('An example')
 await click('Save record')
 await txt('Synthetic '+action).waitFor()
 if(page==='Automations'){await click('Run now');await p.locator('article details p').waitFor({state:'attached'})}
}
console.log('Browser checks passed')
}finally{await b?.close();cmd('stop')}

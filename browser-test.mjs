import {server} from './dev.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const data={apk:{version_name:'1.5.10',version_code:23,download_url:'https://fqxfjgmcgaragoxjfshk.supabase.co/storage/v1/object/public/uploads/karirtrack_1797967992594_2ac2dd7e.apk'}}
globalThis.fetch=async()=>Response.json(data)
server.listen(4174,'127.0.0.1')
const browser=await chromium.launch({channel:'msedge'})
try{
const page=await browser.newPage()
page.setDefaultTimeout(4000)
const errors=[]
page.on('pageerror',e=>errors.push(e))
for(const width of [1440,820,390,320]){
 await page.setViewportSize({width,height:900})
 await page.goto('http://127.0.0.1:4174/')
 await page.waitForFunction(()=>document.querySelector('#info').textContent.includes('1.5.9'))
 await page.evaluate(()=>document.fonts.ready)
 console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.querySelector('h1').offsetHeight]))
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 if(width===390||width===1440)await page.screenshot({path:'preview'+width+'.png'})
 if(width<800){await page.click('#menu');await page.click('nav a[href="#fitur"]')}
 await page.click('#theme')
 await page.click('#theme')
}
data.apk.version_code=25
data.apk.version_name='1.5.11'
data.apk.force_apk_install=true
data.apk.download_url='https://example.org/new.apk'
await page.reload()
await page.getByText(/APK v1.5.11/).waitFor()
const redirect=await page.request.get('http://127.0.0.1:4174/admin/',{maxRedirects:0})
assert.equal(redirect.headers().location,'https://kitakerja.biz.id/admin#dayworkspace')
assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}

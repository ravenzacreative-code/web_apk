import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:'msedge'})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(3500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.setContent('<section id="section-dayworkspace"></section>')
  await page.evaluate(()=>{
    window.getAdminToken=()=> 'mock'
    window.getApiEndpoint=path=>path
    window.versions={version_code:23,version_name:'1.5.10',download_url:'https://example.org/old.apk'}
    window.writes=[]
    window.fetch=async(url,init)=>{
      if(init.headers.Authorization!=='Bearer mock')throw Error('Invalid request')
      if(url==='/api/admin/karirtrack/upload-apk' && init.method==='POST' && init.body.get('file').name==='new.apk'){
        return Response.json({success:true,full_url:'https://example.org/new.apk'})
      }
      if(url!=='/api/admin/karirtrack')throw Error('Invalid request')
      if(init.method==='PUT'){
        const payload=JSON.parse(init.body)
        writes.push(payload)
        window.versions=payload.apk
      }
      return Response.json({success:true,config:{apk:versions}})
    }
  })
  await page.addScriptTag({path:process.argv[2]||'integration/release-form.js'})
  const form=page.locator('#dw-karirtrack')
  const reload=form.locator('[type=button]').first()
  const publish=form.locator('[type=submit]')
  const output=form.locator('output')
  await reload.click(); await form.locator("fieldset:enabled").waitFor()
  assert.match(await output.innerText(),/minimal kode 25/)
  await form.locator('[name=url]').fill('http://example.org/new.apk')
  await form.locator('[name=version]').fill('2')
  await form.locator('[name=code]').fill('25')
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.match(await output.innerText(),/HTTPS/)
  await reload.click(); await form.locator("fieldset:enabled").waitFor()
  await form.locator('[name=binary]').setInputFiles({name:'new.apk',mimeType:'application/octet-stream',buffer:Buffer.from('mock')})
  await form.locator('#dw-upload').click()
  await form.locator('fieldset:enabled').waitFor()
  assert.equal(await form.locator('[name=url]').inputValue(),'https://example.org/new.apk')
  await page.evaluate(()=>window.versions.version_code=24)
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.match(await output.innerText(),/berubah/)
  await reload.click(); await form.locator("fieldset:enabled").waitFor()
  page.once('dialog',d=>d.dismiss())
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.equal(await page.evaluate(()=>writes.length),0)
  page.once('dialog',d=>d.accept())
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.match(await output.innerText(),/tersimpan/)
  const writes=await page.evaluate(()=>window.writes)
  assert.equal(writes.length,1)
  assert.deepEqual(Object.keys(writes[0]),['apk'])
  assert.equal(writes[0].apk.force_apk_install,true)
  assert.equal(writes[0].apk.version_code,25)
  assert.equal(writes[0].apk.version_name,'2')
  await form.locator('[name=linkOnly]').check()
  await form.locator('[name=url]').fill('https://example.org/mirror.apk')
  page.once('dialog',d=>d.accept())
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.deepEqual(await page.evaluate(()=>window.writes[1].apk),{...writes[0].apk,download_url:'https://example.org/mirror.apk'})
  await form.locator('[name=version]').fill('1.2')
  await form.locator('[name=code]').fill('22')
  await form.locator('[name=url]').fill('https://example.org/v12.apk')
  page.once('dialog',d=>{assert.match(d.message(),/lebih rendah/);d.accept()})
  await publish.click(); await form.locator("fieldset:enabled").waitFor()
  assert.equal(await page.evaluate(()=>window.writes[2].apk.version_code),22)
  assert.deepEqual(errors,[])
  console.log('DayWorkspace release form OK')
} finally { await browser.close() }

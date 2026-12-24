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
    window.releases=[]
    window.fetch=async(url,init)=>{
      if(url==='https://api.github.com/repos/ravenzacreative-code/apk/releases?per_page=100'){
        if(init.headers||init.credentials!=='omit')throw Error('Unexpected GitHub credentials')
        return Response.json(releases)
      }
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
  const reload=form.locator('#dw-check-release')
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
  await form.locator('details summary').click()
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
  const github=form.locator('#dw-github')
  await github.click()
  await form.locator('fieldset:enabled').waitFor()
  assert.match(await output.innerText(),/Belum ada APK/)
  await page.evaluate(()=>{
    const name='KarirTrack-1.5.13-vc27.apk'
    const asset={name,state:'uploaded',size:123,browser_download_url:'https://github.com/ravenzacreative-code/apk/releases/download/v1.5.13/'+name}
    const release={published_at:'2026-12-24',tag_name:'v1.5.13',body:'Perbaikan',assets:[asset]}
    releases.push({...release,draft:true},{...release,prerelease:true},
      {...release,assets:[{...asset,name:'app-debug.apk'},{...asset,browser_download_url:'https://example.org/file.apk'}]},release)
  })
  await github.click()
  await form.locator('fieldset:enabled').waitFor()
  assert.equal(await form.locator('option').count(),2)
  await form.locator('select').selectOption({index:1})
  assert.equal(await form.locator('[name=version]').inputValue(),'1.5.13')
  assert.equal(await form.locator('[name=code]').inputValue(),'27')
  assert.equal(await form.locator('[name=notes]').inputValue(),'Perbaikan')
  assert.equal(await page.evaluate(()=>writes.length),3)
  page.once('dialog',d=>d.accept())
  await publish.click(); await form.locator('fieldset:enabled').waitFor()
  assert.equal(await page.evaluate(()=>writes[3].apk.download_url), 'https://github.com/ravenzacreative-code/apk/releases/download/v1.5.13/KarirTrack-1.5.13-vc27.apk')
  assert.deepEqual(errors,[])
  console.log('DayWorkspace release form OK')
} finally { await browser.close() }

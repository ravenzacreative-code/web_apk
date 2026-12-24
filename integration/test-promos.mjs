import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  page.setDefaultTimeout(3000)
  await page.setContent('<section id="section-dayworkspace"></section>')
  await page.evaluate(()=>{
    window.getAdminToken=()=> 'mock'
    window.getApiEndpoint=path=>path
    window.dataStore={karirtrack:{config:{promos:[{id:'old',title:'Existing',active:true}],apk:{version_code:28}}},dayworkspace:{title:'Old',image:'https://example.org/1.jpg',active:true,revision:'old',version:'2'}}
    window.calls=[]
    window.fetch=async(url,init)=>{
      if(init.headers.Authorization!=='Bearer mock')throw Error('Missing auth')
      if(url==='/api/upload'){
        const file=init.body.get('file')
        if(init.body.get('mode')!=='image'||!file.name.endsWith('.png'))throw Error('Invalid file')
        calls.push(file.name)
        return Response.json({success:true,url:'/uploads/'+file.name,storage:'supabase-storage'})
      }
      const app=url.split('/').pop()
      if(init.method==='PUT'){
        const changes=JSON.parse(init.body)
        if(app==='karirtrack')Object.assign(dataStore[app].config,changes)
        else dataStore[app]=changes
      }
      return Response.json(dataStore[app])
    }
  })
  await page.route('https://**/*',r=>r.abort())
  await page.addScriptTag({path:process.argv[2]||'integration/promos.js'})
  await page.evaluate(()=>window.loadDayWorkspace())
  for(const id of ['kt-promos','dw-form']){
    const panel=page.locator('#'+id)
    await panel.getByText('1 promo dimuat.').waitFor()
    const picker=panel.locator('[multiple]')
    await picker.setInputFiles(['a.png','b.png'].map(name=>({name,mimeType:'image/png',buffer:Buffer.from('demo')})))
    assert.equal(await panel.locator('article').count(),3)
    await panel.locator('article').nth(1).locator('[name=message]').fill('Isi A')
    await panel.locator('[type=submit]').click()
    await panel.getByText(/3 promo tersimpan.*Supabase Storage/).waitFor()
    await panel.locator('article').last().locator('button').click()
    await panel.locator('[type=submit]').click()
    await panel.getByText('2 promo tersimpan.').waitFor()
  }
  const {dataStore,calls}=await page.evaluate(()=>({dataStore,calls}))
  assert.equal(calls.length,4)
  assert.equal(dataStore.karirtrack.config.apk.version_code,28)
  assert.equal(dataStore.karirtrack.config.promos[0].id,'old')
  assert.equal(dataStore.karirtrack.config.promos[1].image_url,'https://kitakerja.biz.id/uploads/a.png')
  assert.equal(dataStore.dayworkspace.promos[1].message,'Isi A')
  assert.equal(dataStore.dayworkspace.version,'2')
  assert.equal(dataStore.dayworkspace.revision,'old')
  assert.deepEqual(errors,[])
  console.log('Promo multi-upload, edit, delete and independent releases OK')
}finally{await browser.close()}

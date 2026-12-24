import test from 'node:test'
import assert from 'node:assert/strict'
import {release,onRequestGet} from './functions/api/release.js'
const apk={version_name:'1.5.11',version_code:25,download_url:'https://example.org/file.apk'}
test('OTA and native updates are distinct',()=>{
  assert.equal(release(apk).mode,'OTA')
  assert.equal(release({...apk,force_apk_install:true}).mode,'APK')
  assert.equal(release(apk).binary,null)
})
test('reject malformed metadata',()=>{
  for(const code of [0,-1,1.5,'x'])assert.throws(()=>release({...apk,version_code:code}))
})
test('only expose release metadata and fail gracefully',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({apk,other:'private'}))
  const r=await onRequestGet()
  assert.equal(r.headers.get('cache-control'),'no-store')
  assert.deepEqual(await r.json(),release(apk))
  mock.mock.mockImplementation(async()=>{throw Error()})
  assert.equal((await onRequestGet()).status,503)
})
import worker from './worker.mjs'
test('Worker serves release requests, rejects writes and passes assets through', async t => {
  t.mock.method(globalThis,'fetch', async()=>Response.json({apk}))
  const call=method=>worker.fetch(new Request('https://karirtrack.kitakerja.biz.id/api/release',{method}))
  assert.deepEqual(await (await call('GET')).json(),release(apk))
  assert.equal((await call('HEAD')).body,null)
  assert.equal((await call('POST')).status,405)
  for(const path of ['/admin','/admin/','/admin/index.html']){
    const redirect=await worker.fetch(new Request('https://karirtrack.kitakerja.biz.id'+path))
    assert.equal(redirect.status,302)
    assert.equal(redirect.headers.get('location'),'https://kitakerja.biz.id/admin#dayworkspace')
  }
  const staticPage=await worker.fetch(new Request('https://karirtrack.kitakerja.biz.id/'),{ASSETS:{fetch:()=>new Response('public')}})
  assert.equal(await staticPage.text(),'public')
})

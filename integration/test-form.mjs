import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import {catalog,publication,checkRelease,registerCandidates} from './candidates.mjs'
const repo='https://github.com/ravenzacreative-code/apk/releases/download/v2.0.0-rc.1/'
const asset=name=>({name,state:'uploaded',size:123,digest:'sha256:'+'a'.repeat(64),browser_download_url:repo+name})
const build=asset('KarirTrack-2.0.0-vc29.apk')
const preview=asset('KarirTrack-Coba-2.0.0-vc29.apk')
const row={tag_name:'v2.0.0-rc.1',prerelease:true,published_at:'2026-12-24',assets:[preview,build],body:'Versi Flutter'}
const items=catalog([row,{...row,draft:true},{...row,assets:[{...build,browser_download_url:'https://example.org/x.apk'}]}])
assert.equal(items.length,1)
const current={version_name:'1.5.10',version_code:23,download_url:'https://example.org/old.apk'}
const next={url:build.browser_download_url,sha:build.digest,previous:23,previousUrl:current.download_url}
assert.equal(publication(next,current,items).version_code,29)
for(const change of [{previous:22},{sha:'bad'},{url:preview.browser_download_url},{url:'http://invalid.test'}]){
 assert.throws(()=>publication({...next,...change},current,items))
}
assert.throws(()=>publication({...next,previous:29},{...current,version_code:29},items))
const ctx={json:(_,code)=>code,req:{header:()=> 'https://wrong.invalid',url:'https://kitakerja.biz.id/admin'}}
assert.equal(await checkRelease(ctx,{apk:current}),400)
assert.equal(await checkRelease(ctx,{release:next}),403)
assert.equal(await checkRelease(ctx,{promos:[]}),undefined)
const auth=()=>{}
let handler
registerCandidates({get:(path,guard,fn)=>{assert.equal(guard,auth);handler=fn}},auth)
const savedFetch=globalThis.fetch
const clock=Date.now
const originalDigest=crypto.DigestStream
const context={header(){},json:(data,status=200)=>({data,status})}
try{
  let response,now=12345678900
  Date.now=()=>now
  globalThis.fetch=async(url,options)=>{
    assert.equal(options.redirect,'manual')
    assert.equal(url.split('?')[0],'https://raw.githubusercontent.com/ravenzacreative-code/apk/karirtrack-catalog/releases.json')
    return response
  }
  response=Response.json([])
  assert.deepEqual(await handler(context),{data:{items:[]},status:200})
  response=Response.json([row])
  assert.deepEqual((await handler(context)).data.items,[])
  now+=60000
  assert.deepEqual((await handler(context)).data.items,items)
  now+=60000
  response=Response.redirect('https://example.org/',302)
  assert.equal((await handler(context)).status,503)
  const request={...context,req:{header:()=>undefined,url:'https://kitakerja.biz.id/api/admin/karirtrack'}}
  let bytes=0xaa
  crypto.DigestStream=class extends WritableStream {
    constructor(){super();this.digest=Promise.resolve(new Uint8Array(32).fill(bytes))}
  }
  globalThis.fetch=async url=>{
    if(url.includes('releases.json?v=verify-'))return Response.json([row])
    if(url.startsWith('https://api.github.com/'))return new Response(null,{status:403,headers:{'x-ratelimit-remaining':'0'}})
    if(url===build.browser_download_url)return Response.redirect('https://release-assets.githubusercontent.com/test',302)
    assert.equal(url,'https://release-assets.githubusercontent.com/test')
    return new Response('fixture')
  }
  const body={release:next}
  assert.equal(await checkRelease(request,body,async()=>({apk:current})),undefined)
  assert.equal(body.apk.download_url,next.url)
  bytes=0xbb
  assert.equal((await checkRelease(request,{release:next},async()=>({apk:current}))).status,503)
}finally{globalThis.fetch=savedFetch;Date.now=clock;if(originalDigest)crypto.DigestStream=originalDigest;else delete crypto.DigestStream}
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err))
 page.setDefaultTimeout(4500)
 await page.setContent('<section id="section-dayworkspace"></section><section id="section-karirtrack-app"></section>')
 await page.evaluate(({items,current})=>{
   window.writes=[]
   window.getApiEndpoint=p=>p
   window.getAdminToken=()=> 'mock'
   window.loadKarirTrackAdmin=()=>{}
   window.fetch=async(p,init)=>{
     if(init.headers.Authorization!=='Bearer mock')throw Error('Missing auth')
     if(p.endsWith('/candidates'))return Response.json({items})
     if(init.method==='PUT'){
       writes.push(JSON.parse(init.body))
       return Response.json({success:true,config:{apk:{version_name:'2.0.0',version_code:29,download_url:items[0].url,force_apk_install:true}}})
     }
     return Response.json({success:true,config:{promos:[],apk:current}})
   }
 },{items,current})
 if(process.argv[2])await page.addScriptTag({path:process.argv[2]})
 else for(const file of ['promos','release-form'])await page.addScriptTag({path:'integration/'+file+'.js'})
 await page.evaluate(()=>window.loadDayWorkspace())
 assert.deepEqual(await page.locator('.kt-tabs button').allTextContents(),['Rilis KarirTrack','Promo KarirTrack','Identitas & statistik'])
 assert.equal(await page.locator('#dw-form').count(),0)
 await page.locator('#kt-asset').selectOption({index:1})
 const trial=page.locator('.kt-trial')
 assert.equal(await trial.getAttribute('href'),preview.browser_download_url)
 await trial.evaluate(a=>a.addEventListener('click',e=>e.preventDefault()))
 await trial.click()
 assert.equal(await page.evaluate(()=>writes.length),0)
 const publish=page.locator('#kt-publish')
 page.once('dialog',d=>d.dismiss())
 await publish.click()
 assert.equal(await page.evaluate(()=>writes.length),0)
 page.once('dialog',d=>d.accept())
 await publish.click()
 await page.getByText(/Release berhasil/).waitFor()
 assert.equal(await page.evaluate(()=>writes[0].release.url),build.browser_download_url)
 assert.equal(await page.evaluate(()=>writes.length),1)
 await page.getByText('Promo KarirTrack',{exact:true}).first().click()
 assert(await page.locator('#kt-promos').isVisible())
 assert(!await page.locator('#dw-karirtrack').isVisible())
 assert.deepEqual(errors,[])
 console.log('Coba read-only, cancel, Release gate, version checks, admin tabs OK')
}finally{await browser.close()}

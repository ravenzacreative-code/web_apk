const repo='ravenzacreative-code/apk'
const base='https://github.com/'+repo+'/releases/download/'
export function catalog(list){
  if(!Array.isArray(list))throw Error('Invalid response')
  const items=[]
  for(const release of list){
    if(!release.published_at||release.draft||!/^v\d+([.]\d+){0,2}(-rc[.]\d+)?$/.test(release.tag_name))continue
    const version=release.tag_name.split('-')[0].slice(1)
    const assets=release.assets||[]
    for(const file of assets){
      const match=/^KarirTrack-([0-9.]+)-vc([1-9]\d*)[.]apk$/.exec(file.name)
      if(!match||match[1]!==version||Number(match[2])>2100000000)continue
      const prefix=base+release.tag_name+'/'
      const valid=a=>a&&a.state==='uploaded'&&a.size>0&&a.browser_download_url===prefix+a.name&&/^sha256:[a-f0-9]{64}$/.test(a.digest)
      if(!valid(file))continue
      const demo=assets.find(a=>a.name===file.name.replace('KarirTrack-','KarirTrack-Coba-'))
      items.push({name:file.name,url:file.browser_download_url,version,code:Number(match[2]),sha:file.digest,
        trial:valid(demo)?demo.browser_download_url:'',trialSha:valid(demo)?demo.digest:'',
        notes:(release.body||'').trim().slice(0,500),date:release.published_at})
    }
  }
  return items.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
}
async function candidates(){
  const response=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=30',{
    headers:{Accept:'application/vnd.github+json','User-Agent':'Kitakerja-DayWorkspace'},
    // Workers on the portal compatibility date support manual and follow.
    // Keep the request on api.github.com and reject redirects below.
    redirect:'manual',signal:AbortSignal.timeout(12000),cache:'no-store'
  })
  if(!response.ok){
    const limited=response.status===429||(response.status===403&&response.headers.get('x-ratelimit-remaining')==='0')
    throw new GithubError(limited?'Batas permintaan GitHub tercapai. Coba lagi setelah kuota pulih.':
      'GitHub menolak permintaan daftar rilis (HTTP '+response.status+'). Coba lagi nanti.')
  }
  return catalog(await response.json())
}
class GithubError extends Error {}
export function publication(input,apk,list){
  const item=list.find(a=>a.url===input?.url && a.sha===input?.sha)
  if(!item||!apk||input.previous!==apk.version_code||input.previousUrl!==apk.download_url)throw Error('refresh')
  const code=Math.max(24,Number(apk.version_code))
  if(!Number.isSafeInteger(code)||item.code<=code||item.url===apk.download_url)throw Error('version')
  return {version_name:item.version,version_code:item.code,download_url:item.url,
    force_apk_install:true,force_update:input.important===true,release_notes:String(input.notes||'').trim().slice(0,500),
    ota_url:apk.ota_url||'',ota_version:item.version+'-'+item.code}
}
export function registerCandidates(app,auth){
  app.get('/api/admin/karirtrack/candidates',auth,async c=>{
    c.header('Cache-Control','no-store')
    try{return c.json({items:await candidates()})}
    catch(e){return c.json({error:e instanceof GithubError?e.message:'GitHub tidak dapat dijangkau. Coba lagi nanti.'},503)}
  })
}
export async function checkRelease(c,body,readConfig){
  if(!body||typeof body!=='object'||Array.isArray(body))return c.json({error:'Data tidak valid.'},400)
  if('apk' in body)return c.json({error:'Gunakan Release di DayWorkspace.'},400)
  if(!('release' in body))return
  if(Object.keys(body).length!==1)return c.json({error:'Pisahkan pengaturan lain dari rilis.'},400)
  if(c.req.header('Origin') && c.req.header('Origin')!==new URL(c.req.url).origin)return c.json({error:'Origin tidak sesuai.'},403)
  try {
    const items=await candidates()
    const active=await readConfig(c.env,{includeAllPromos:true})
    body.apk=publication(body.release,active.apk,items)
    delete body.release
  }catch(e){
    if(e instanceof GithubError)return c.json({error:e.message},503)
    return c.json({error:'Versi atau file berubah, kode tidak lebih tinggi, atau GitHub tidak tersedia. Muat ulang.'},409)
  }
}

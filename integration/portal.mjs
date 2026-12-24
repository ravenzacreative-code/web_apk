import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
export function patchPortal(dir,allowWrite=false){
  const files=new Map()
  function update(path,change){
    const file=join(dir,path)
    const original=readFileSync(file,'utf8')
    const next=change(original)
    if(original!==next)files.set(file,next)
  }
  function replace(s,from,to){
    if(!s.includes(from))throw Error('Periksa versi portal: '+from)
    return s.replace(from,to)
  }
  function range(s,from,to,value){
    const start=s.indexOf(from),end=s.indexOf(to,start+from.length)
    if(start<0||end<0)throw Error('Bagian tidak ditemukan: '+from)
    return s.slice(0,start)+value+s.slice(end)
  }
  update('public/admin.html',s=>{
    if(!s.includes('<!-- KT single admin -->')){
      s=range(s,'<li class="menu-item"><a href="#karirtrack-app">','</ul>','<!-- KT single admin -->')
      s=range(s,'<!-- LEFT COLUMN: PROMOS -->','<!-- RIGHT COLUMN: BRANDING & APK RELEASE -->','')
      s=range(s,'<!-- APK Release & Cloudflare OTA Card -->','<!-- DOWNLOAD TRACKING PER DEVICE ID -->','</div></div>')
      s=s.replace('grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start;','grid-template-columns:minmax(0,1fr);align-items:start;')
      s=range(s,'<span>KarirTrack App','</span>','<span>Identitas dan statistik KarirTrack')
      s=range(s,'Kelola banner promosi (dengan tanggal mulai','</p>','Atur nama dan logo aplikasi. Perubahan ikon launcher memerlukan build baru.')
      s=s.replace('Simpan &amp; Tayangkan','Simpan identitas')
    }
    return s.replace(/js\/admin.js\?v=[\w-]+/,'js/admin.js?v=kt29').replace(/dayworkspace-admin.js\?v=[\w-]+/,'dayworkspace-admin.js?v=kt30')
  })
  update('public/js/admin.js',s=>{
    if(!s.includes('if (nextApkSnap !=='))return s
    s=range(s,'  karirTrackState.apk = {\n    version_name:'.replace('\n',s.includes('\r\n')?'\r\n':'\n'),'function renderKarirTrackAdminUi()', '}\n\n')
    return s.replace(/  if \(nextApkSnap !==[^\n]+/,'').replace(/  if \(nextPromosSnap !==[^\n]+/,'')
  })
  update('src/worker.js',s=>{
    if(s.includes('registerCandidates(app,'))return s
    const anchor="app.put('/api/admin/karirtrack', requireAdminAuth, async (c) => {"
    s=replace(s,anchor,"import {registerCandidates, checkRelease} from './lib/candidates.mjs';\nregisterCandidates(app, requireAdminAuth);\n"+anchor)
    const idx=s.indexOf(anchor)
    return s.slice(0,idx)+replace(s.slice(idx),'const body = await c.req.json();','const body = await c.req.json();\n        const blocked = await checkRelease(c, body, getKarirTrackConfig);\n        if (blocked) return blocked;')
  })
  update('src/lib/supabase.js',s=>{
    const start=s.indexOf('export async function saveKarirTrackConfig')
    if(start<0)throw Error('saveKarirTrackConfig')
    const stop=s.indexOf('const normalized = normalizeKarirTrackConfig(nextRaw',start)
    if(stop<0)throw Error('normalizeKarirTrackConfig')
    let body=s.slice(start,stop)
    if(body.includes('KT release concurrency'))return s
    body=replace(body,"select=id,description').catch(() => []);","select=id,description,updated_at'); // KT release concurrency")
    body=replace(body,'try { currentSettings = JSON.parse(row.description) || {}; } catch { currentSettings = {}; }','currentSettings = JSON.parse(row.description);\n        if (!currentSettings || Array.isArray(currentSettings) || typeof currentSettings !== "object") throw Error("Invalid settings");')
    body=replace(body,'const nextRaw = {','if (safePayload.apk && safePayload.apk.version_code <= current.apk.version_code) throw Error("Version already active");\n    const nextRaw = {')
    let tail=s.slice(stop)
    tail=range(tail,'await supabaseFetch(env, `jobs?id=eq.${row.id}`','} else {',`const stamp = row.updated_at ? 'eq.'+encodeURIComponent(row.updated_at) : 'is.null';
        const result = await supabaseFetch(env, 'jobs?id=eq.'+row.id+'&updated_at='+stamp+'&select=id', {
            method:'PATCH',headers:{Prefer:'return=representation'},
            body:JSON.stringify({description:jsonStr, updated_at:nowIso})
        });
        if(!result?.length)throw Error('Pengaturan berubah. Muat ulang.');
    `)
    return s.slice(0,start)+body+tail
  })
  const candidates=join(dir,'src/lib/candidates.mjs')
  const code=readFileSync(new URL('candidates.mjs',import.meta.url),'utf8')
  let previous
  try{previous=readFileSync(candidates,'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
  if(previous!==code)files.set(candidates,code)
  if(files.size&&!allowWrite)throw Error('Tinjau perubahan '+[...files.keys()].join(', ')+' sebelum --replace-reviewed')
  for(const [path,content] of files)writeFileSync(path,content)
}

import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
const dir=resolve(process.argv[2]||'../dayworkspace/kitakerja')
const portal=existsSync(resolve(dir,'public/js/dayworkspace-admin.js'))
const file=resolve(dir,portal?'public/js/dayworkspace-admin.js':'dayworkspace-admin.js')
const backend=resolve(dir,portal?'src/lib/dayworkspace.mjs':'dayworkspace.mjs')
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').trim()
const code=read('promos.js')+'\n\n'+read('release-form.js')+'\n'
const config=read('dayworkspace.mjs')+'\n'
function save(path,text){
  const current=readFileSync(path,'utf8')
  if(current===text)return
  if(!process.argv.includes('--replace-reviewed'))throw Error('Tinjau perbedaan '+path+' lalu gunakan --replace-reviewed')
  writeFileSync(path,text)
}
if(!readFileSync(file,'utf8').includes('window.loadDayWorkspace')||!readFileSync(backend,'utf8').includes('registerDayWorkspace'))throw Error('Modul DayWorkspace tidak ditemukan')
save(file,code)
save(backend,config)
if(portal){
  const html=resolve(dir,'public/admin.html')
  const source=readFileSync(html,'utf8')
  const next=source.replace(/dayworkspace-admin\.js\?v=[\w-]+/,'dayworkspace-admin.js?v=20261224github')
  if(next!==source)writeFileSync(html,next)
}
console.log('Modul siap:',file)

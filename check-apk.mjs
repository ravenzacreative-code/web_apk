import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
import {resolve} from 'node:path'
const file=resolve(process.argv[2]||'../dayworkspace/KarirTrack/android/app/build/outputs/apk/release/app-release.apk')
const highest=Math.max(24,Number(process.argv[3]||24))
if(!Number.isSafeInteger(highest))throw Error('Kode tertinggi tidak valid')
const tools=(process.env.ANDROID_HOME||process.env.LOCALAPPDATA+'/Android/Sdk')+'/build-tools'
const version=readdirSync(tools).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).pop()
if(!version)throw Error('Android Build Tools tidak ditemukan')
const bin=tools+'/'+version
const manifest=execFileSync(bin+'/aapt.exe',['dump','badging',file],{encoding:'utf8'})
const info=manifest.match(/^package: name='id\.daysheet\.karirtrack' versionCode='(\d+)' versionName='([^']+)'/)
if(!info)throw Error('Manifest atau package KarirTrack tidak sesuai')
console.log('KarirTrack',info[2],'versionCode',info[1])
const cert=execFileSync('java',['-jar',bin+'/lib/apksigner.jar','verify','--print-certs',file],{encoding:'utf8'})
if(!cert.includes('034622c937e573faf4ad538b7cbb2e28fb26c0e848d20348be44e2785374db97')){
  console.warn('Sertifikat berbeda dari APK publik 1.5.9. Uji migrasi dan pencadangan data pengguna lama.')
}
if(cert.includes('CN=Android Debug')||manifest.includes('application-debuggable')){
  console.error('Build debug. Siapkan build release.')
  process.exitCode=1
}
if(Number(info[1])<=highest){
  console.error('Naikkan versionCode di atas',highest)
  process.exitCode=1
}

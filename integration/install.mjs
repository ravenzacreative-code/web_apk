import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const dir=resolve(process.argv[2]||'../dayworkspace/kitakerja')
const file=resolve(dir,'dayworkspace-admin.js')
const source=readFileSync(file,'utf8')
if(!source.includes('window.loadDayWorkspace'))throw Error('Modul admin DayWorkspace tidak ditemukan')
const marker='// KarirTrack release form for DayWorkspace Mobile inside the Kitakerja admin.'
const form=readFileSync(new URL('./release-form.js',import.meta.url),'utf8').trim()
const start=source.indexOf(marker)
const end='// End KarirTrack release form'
if(start>=0 && !source.includes(end))throw Error('Periksa perubahan lokal pada formulir KarirTrack')
const updated=start<0?source.trimEnd()+'\n\n'+form+'\n'+end+'\n':source.slice(0,start)+form+'\n'+source.slice(source.indexOf(end,start))
if(source!==updated)writeFileSync(file,updated)
console.log('Modul siap:',file)

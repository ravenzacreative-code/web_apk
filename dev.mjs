import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {onRequestGet} from './functions/api/release.js'
import {isAdmin,adminUrl} from './worker.mjs'
export const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  if(path==='/api/release'){
    const data=await onRequestGet()
    res.writeHead(data.status, Object.fromEntries(data.headers))
    return res.end(await data.text())
  }
  if(isAdmin(path))return res.writeHead(302,{Location:adminUrl}).end()
  const file=path==='/'?'/index.html':path
  const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',ttf:'font/ttf'}[file.split('.').pop()]
  if(mime && /^\/[\w./-]+$/.test(file)){
    try{
      const body=await readFile('public'+file)
      res.writeHead(200,{'Content-Type':mime})
      return res.end(body)
    }catch{}
  }
  res.writeHead(404).end()
})
if(import.meta.main)server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))

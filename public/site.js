const paths = {
  moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  down:'M12 4v16m-6-6 6 6 6-6',
  menu:'M3 6h18M3 12h18M3 18h18',
  case:'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M8 7V5q0-2 2-2h4q2 0 2 2v2M3 12q9 4 18 0M12 13v3',
  check:'M4 12l5 5L20 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8 12l3 3 5-6',
  chart:'M4 20h16M6 16v-4m6 4V4m6 12V8'
}
const $ = selector => document.querySelector(selector)
function icon(el,key) {
  el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
function theme(dark) {
  document.documentElement.classList.toggle('night',dark)
  icon($('#theme i'),dark?'sun':'moon')
}
try { theme(localStorage.theme==='dark') } catch {}
$('#theme').onclick=()=>{
  const dark=!document.documentElement.classList.contains('night')
  theme(dark)
  try { localStorage.theme=dark?'dark':'light' } catch {}
}
if ($('#menu')) {
  const toggle=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
  $('#menu').onclick=toggle
  $('nav').onclick=()=>{if ($('nav.open')) toggle()}
  const links=[...document.querySelectorAll('nav a')]
  function highlight(){
    const current=links.filter(a=>$(a.hash).getBoundingClientRect().top<140).pop()
    links.forEach(a=>a.classList.toggle('active',a===current))
  }
  highlight()
  addEventListener('scroll',highlight,{passive:true})
}
let busy=false
async function sync(){
  if(busy)return
  busy=true
  const input=$('#code')
  try {
    const res=await fetch('/api/release',{cache:'no-store'})
    if(!res.ok)throw Error()
    const r=await res.json()
    const file=r.binary
    const when=r.updated?new Date(r.updated).toLocaleDateString('id-ID',{dateStyle:'long'}):''
    $('#info').textContent=[file?'APK v'+file.version:'APK Android',r.mode+' v'+r.version,when].filter(Boolean).join(' · ')
    $('#notes').textContent=r.notes
    if(input){
      $('#info').textContent=r.mode+' v'+r.version+' · Kode '+r.code+' · '+when
      const mismatch=file&&(file.code!==r.code||file.version!==r.version)
      $('#notes').textContent=[file?'APK yang diperiksa saat ini v'+file.version+' (kode '+file.code+').':'Manifest APK baru belum diverifikasi.',mismatch?'Versi file dan konfigurasi berbeda. Cek kode sebelum merilis.':'',r.notes].filter(Boolean).join('\n')
      if(!input.value && file) input.value=file.code
      input.oninput=()=>{
        $('#check').textContent=!input.value||!input.validity.valid?'Masukkan kode versi positif.':
          +input.value>r.code?'Alert tidak muncul. Kode server lebih rendah.':
          +input.value===r.code?'Kode sama. Banner juga bergantung pada nama versi dan tag OTA.':
          'Kode server lebih tinggi. Mode pembaruan saat sinkronisasi adalah '+r.mode+'.'
      }
      input.oninput()
    }
  }catch{
    $('#info').textContent='Info versi belum tersedia. Coba lagi nanti.'
    $('#notes').textContent=''
    if(input){input.oninput=null;$('#check').textContent=''}
  }finally{busy=false}
}
if($('#refresh')) $('#refresh').onclick=sync
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
sync()

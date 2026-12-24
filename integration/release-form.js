;(() => {
  const section=document.querySelector('#section-dayworkspace')
  if(!section||section.querySelector('#dw-karirtrack'))return
  const shell=document.createElement('div')
  shell.id='kt-manager'
  shell.innerHTML=`
    <style>
      #kt-manager{font-family:inherit;max-width:1100px;margin:auto;color:#142944}
      #kt-manager *{box-sizing:border-box}
      #kt-manager [hidden]{display:none!important}
      #kt-manager .kt-tabs{display:flex;flex-wrap:wrap;gap:6px;background:#eaf0f8;border-radius:16px;padding:6px;margin:12px 0}
      #kt-manager button,#kt-manager .kt-trial{font:inherit;font-size:14px;font-weight:650;cursor:pointer;border:0;border-radius:11px;background:transparent;color:#345;min-height:44px;padding:10px 15px;text-align:center;text-decoration:none}
      #kt-manager button[aria-pressed=true]{background:white;color:#075ce6;box-shadow:0 1px 6px #14294417}
      #kt-manager button:disabled{opacity:.46;cursor:default}
      #kt-manager .kt-head{background:#122848;border-radius:18px;padding:22px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;color:white}
      #kt-manager .kt-head small{display:block;color:#bed3f4;margin-bottom:8px}
      #kt-manager .kt-head strong{font-size:23px;font-weight:700}
      #kt-manager #dw-github{background:white;color:#075ce6}
      #kt-manager .kt-body{background:white;padding:22px;border:1px solid #dbe4f1;border-radius:18px;margin:14px 0;display:grid;gap:16px}
      #kt-manager .kt-body select{border:1px solid #cfdced;border-radius:12px;width:100%;padding:12px;margin-top:6px;background:white;color:#142944}
      #kt-manager .kt-buttons{display:flex;gap:10px;flex-wrap:wrap}
      #kt-manager .kt-buttons>*{flex:1}
      #kt-manager .kt-trial{background:#e7efff;color:#114cac}
      #kt-manager .kt-trial[aria-disabled=true]{opacity:.5;pointer-events:none}
      #kt-manager #kt-publish{background:#075ce6;color:white}
      #kt-manager output{overflow-wrap:anywhere}
      #kt-manager .kt-help{font-size:13px;line-height:1.6;color:#4d637d}
      #kt-manager #section-karirtrack-app .panel-header{flex-wrap:wrap}
      #kt-manager .btn-primary{background:#075ce6;color:white}
    </style>
    <nav aria-label="Pengaturan aplikasi" class="kt-tabs"></nav>
    <form id="dw-karirtrack">
      <div class="kt-head"><div><small>KarirTrack • Versi yang diumumkan</small><strong id="kt-current">Memeriksa…</strong></div>
      <button type="button" id="dw-github">Ambil dari GitHub</button></div>
      <div class="kt-body">
        <label>Build dari GitHub<select id="kt-asset"><option value="">Pilih versi untuk diuji</option></select></label>
        <p class="kt-help" id="kt-file"></p>
        <label>Catatan pembaruan<textarea id="kt-notes" rows="3" maxlength="500" placeholder="Apa yang baru di versi ini?"></textarea></label>
        <label><input type="checkbox" id="kt-important"> Tandai pembaruan penting</label>
        <div class="kt-buttons">
          <a class="kt-trial" aria-disabled="true" rel="noopener noreferrer" target="_blank">Coba</a>
          <button id="kt-publish" type="submit" disabled>Release</button>
        </div>
        <div class="kt-help"><b>Coba</b> mengunduh APK uji di perangkat ini tanpa mengubah versi publik. <b>Release</b> memperbarui link web dan mengumumkan versi baru ke aplikasi saat sinkronisasi. Pemasangan memerlukan persetujuan pengguna.</div>
        <output aria-live="polite"></output>
      </div>
    </form>`
  section.prepend(shell)
  const form=shell.querySelector('form'),q=s=>form.querySelector(s)
  const picker=q('select'),publish=q('#kt-publish'),trial=q('.kt-trial'),status=q('output'),reload=q('#dw-github')
  const tabs=shell.querySelector('nav')
  const originalLoad=window.loadDayWorkspace
  const legacy=document.getElementById('section-karirtrack-app')
  let current,items=[],selected,busy=false
  async function request(path,body){
    const token=getAdminToken()
    if(!token)throw Error('Silakan masuk kembali.')
    const response=await fetch(getApiEndpoint('/api/admin/karirtrack'+path),{
      method:body?'PUT':'GET',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(body?75000:20000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined
    })
    const data=await response.json()
    if(!response.ok||data.success===false)throw Error(data.error||'Sesi berakhir atau server tidak tersedia.')
    return data
  }
  function active(apk){
    current=apk
    q('#kt-current').textContent='v'+apk.version_name+'  ·  Kode '+apk.version_code+(apk.force_apk_install?'  ·  APK':'  ·  OTA')
  }
  function choose(){
    selected=items.find(item=>item.url===picker.value)
    trial.removeAttribute('href')
    trial.setAttribute('aria-disabled','true')
    publish.disabled=true
    q('#kt-file').textContent=''
    q('#kt-notes').value=selected?.notes||''
    q('#kt-important').checked=false
    if(!selected)return
    q('#kt-file').textContent=selected.name+' · Kode '+selected.code
    if(selected.trial){
      trial.href=selected.trial
      trial.setAttribute('aria-disabled','false')
    }
    publish.disabled=busy||selected.code<=Math.max(24,current.version_code)||selected.url===current.download_url
    status.textContent=publish.disabled?'Versi sudah aktif atau kode belum lebih tinggi.':selected.trial?'Uji di perangkat sebelum merilis.':'Belum tersedia APK Coba terpisah.'
  }
  async function load(){
    if(busy)return
    busy=true;reload.disabled=picker.disabled=true
    picker.replaceChildren(new Option('Pilih versi untuk diuji',''))
    items=[]
    choose()
    status.textContent='Memeriksa rilis…'
    try{
      active((await request('')).config.apk)
      items=(await request('/candidates')).items
      for(const a of items)picker.add(new Option('v'+a.version+' · Kode '+a.code+(a.url===current.download_url?' · Aktif':''),a.url))
      status.textContent=items.length?'Pilih build yang ingin diuji.':'Belum ada APK di katalog GitHub. Setelah sinkronisasi, tunggu satu menit lalu pilih Ambil dari GitHub.'
    }catch(e){status.textContent=e.message}
    finally{busy=false;reload.disabled=picker.disabled=false}
  }
  reload.onclick=load
  picker.onchange=choose
  trial.onclick=event=>{
    if(!selected?.trial||busy){event.preventDefault();return}
    status.textContent='Unduhan uji dibuka di perangkat ini. Versi publik tidak berubah.'
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    if(busy||publish.disabled||!selected)return
    if(!confirm('Release KarirTrack '+selected.version+' (kode '+selected.code+') ke website dan semua pengguna?'))return
    busy=true;publish.disabled=picker.disabled=reload.disabled=true
    status.textContent='Memverifikasi APK di GitHub. Tunggu hingga proses selesai…'
    try{
      const result=await request('',{release:{url:selected.url,sha:selected.sha,previous:current.version_code,previousUrl:current.download_url,notes:q('#kt-notes').value,important:q('#kt-important').checked}})
      if(result.config.apk.download_url!==selected.url)throw Error('Periksa kembali versi aktif.')
      active(result.config.apk)
      status.textContent='Release berhasil. Website dan aplikasi memakai rilis ini.'
    }catch(e){status.textContent=e.message+' Muat ulang daftar sebelum mencoba lagi.'}
    finally{busy=false;picker.disabled=reload.disabled=false}
  }
  const sections=[['Rilis KarirTrack',form],['Promo KarirTrack',section.querySelector('#kt-promos')],['Identitas & statistik',legacy]].filter(x=>x[1])
  function switchTab(index){
    sections.forEach(([,panel],i)=>{
      panel.hidden=i!==index
      if(panel===legacy)panel.style.display=panel.hidden?'none':'block'
      tabs.children[i].setAttribute('aria-pressed',String(!panel.hidden))
    })
    if(sections[index][1]===legacy)window.loadKarirTrackAdmin?.()
    if(index===0&&!current)load()
    if(index===1)originalLoad?.()
  }
  sections.forEach(([name,panel],index)=>{
    const button=document.createElement('button')
    button.textContent=name
    button.onclick=()=>switchTab(index)
    button.setAttribute('aria-pressed',String(index===0))
    tabs.append(button)
    shell.append(panel)
    panel.hidden=index!==0
  })
  window.loadDayWorkspace=()=>switchTab(0)
  const app=document.querySelector('#admin-dashboard-app')
  if(app){
    const openTab=()=>{
      if(['#dayworkspace','#karirtrack-app'].includes(location.hash)&&app.style.display==='flex'&&getAdminToken())document.querySelector('a[href="#dayworkspace"]')?.click()
    }
    new MutationObserver(openTab).observe(app,{attributes:true,attributeFilter:['style']})
    window.addEventListener('hashchange',openTab)
    document.addEventListener('DOMContentLoaded',openTab)
  }
})()

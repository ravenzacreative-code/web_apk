// KarirTrack release form for DayWorkspace Mobile inside the Kitakerja admin.
;(() => {
  const section = document.querySelector('#section-dayworkspace')
  if (!section || document.querySelector('#dw-karirtrack')) return
  const form = document.createElement('form')
  form.id = 'dw-karirtrack'
  form.innerHTML = `
    <fieldset style="display:grid;gap:14px;margin-top:24px;border:1px solid #dce4ed;border-radius:18px;padding:20px;background:white;color:#192e46">
      <h3>Rilis APK KarirTrack</h3>
      <p>Perubahan ini berlaku untuk situs unduhan dan aplikasi KarirTrack. Rilis DayWorkspace tetap terpisah.</p>
      <div class="dw-actions">
        <button class="btn btn-primary" type="button" id="dw-github">Ambil APK dari GitHub</button>
        <button class="btn btn-outline" type="button" id="dw-check-release">Periksa versi aktif</button>
      </div>
      <small>Sumber <a target="_blank" rel="noopener noreferrer" href="https://github.com/ravenzacreative-code/apk/releases">ravenzacreative-code/apk</a>. Pilih rilis stabil, periksa versi, lalu terbitkan. File tetap di GitHub.</small>
      <label id="dw-github-list" hidden>Pilih APK dari GitHub<select class="form-input" name="asset" style="width:100%;max-width:100%"></select></label>
      <a id="dw-test-release" hidden target="_blank" rel="noopener noreferrer">Unduh untuk diuji di HP</a>
      <output aria-live="polite">Periksa versi aktif sebelum menerbitkan.</output>
      <details><summary>Alternatif unggah file dari perangkat</summary>
      <label>Pilih file APK<input type="file" name="binary" accept=".apk" class="form-input"></label>
      <button class="btn btn-outline" type="button" id="dw-upload">Unggah file ke Kitakerja</button>
      </details>
      <label>Link APK (terisi otomatis dari GitHub)<input class="form-input" type="url" name="url" required maxlength="1500" placeholder="https://…/KarirTrack.apk"></label>
      <label><input type="checkbox" name="linkOnly"> Ganti link saja, pertahankan versi dan pengaturan notifikasi</label>
      <div id="dw-release-details" style="display:grid;gap:12px">
      <label>Nama versi<input class="form-input" name="version" required maxlength="24" placeholder="Contoh 2, 2.1 atau 2.1.0"></label>
      <label>Kode versi dari APK<input class="form-input" name="code" type="number" required min="1" max="2100000000"></label>
      <small>Salin versionCode dari APK. Notifikasi Android memerlukan kode lebih tinggi dari versi di HP. Mengganti link saja tidak memicu notifikasi baru.</small>
      <label>Catatan pembaruan<textarea class="form-textarea" name="notes" maxlength="500" rows="3"></textarea></label>
      <label><input type="checkbox" name="important"> Tandai sebagai pembaruan penting</label>
      </div>
      <button class="btn btn-primary" type="submit" disabled>Terbitkan APK KarirTrack</button>
    </fieldset>`
  section.prepend(form)
  const field = name => form.elements.namedItem(name)
  const status = form.querySelector('output')
  const publish = form.querySelector('[type=submit]')
  const group = form.querySelector('fieldset')
  let current
  const repo='ravenzacreative-code/apk'
  const choices=form.querySelector('#dw-github-list')
  const testLink=form.querySelector('#dw-test-release')
  const picker=field('asset')
  let assets=[]
  function clearChoice(){
    picker.value=''
    testLink.hidden=true
    testLink.removeAttribute('href')
  }
  function choose(){
    const selected=assets.find(item=>item.url===picker.value)
    if(!selected)return
    field('binary').value=''
    field('url').value=selected.url
    field('version').value=selected.version
    field('code').value=selected.code
    field('notes').value=selected.notes
    field('linkOnly').checked=false
    mode()
    testLink.href=selected.url
    testLink.hidden=false
    status.textContent=selected.url===current.download_url?'APK ini sudah aktif. Pilih rilis lain.':
      selected.code?'APK dipilih. Periksa versi dan catatan sebelum menerbitkan.':'Kode versi tidak tercantum di nama file. Isi sesuai manifest APK.'
  }
  picker.onchange=choose
  field('url').oninput=clearChoice
  form.querySelector('#dw-github').onclick=async()=>{
    group.disabled=true
    status.textContent='Memeriksa GitHub Releases…'
    choices.hidden=true
    clearChoice()
    try{
      show(await request())
      // Public GitHub API only. Never forward the Kitakerja admin session.
      const res=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=100',{
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(15000)
      })
      if(!res.ok)throw Error(res.status===403||res.status===429?'Batas akses GitHub tercapai. Coba lagi nanti.':'GitHub Releases belum bisa diakses.')
      const releases=await res.json()
      assets=[]
      for(const r of releases){
        if(r.draft||r.prerelease||!r.published_at)continue
        for(const a of r.assets||[]){
          if(a.state!=='uploaded'||!a.size||!/[.]apk$/i.test(a.name)||/debug|unsigned/i.test(a.name))continue
          const url=new URL(a.browser_download_url)
          if(url.origin!=='https://github.com'||url.username||url.password||
            !url.pathname.startsWith('/'+repo+'/releases/download/')||!/[.]apk$/i.test(url.pathname))continue
          const match=a.name.match(/^KarirTrack-v?([0-9.]+)-vc(\d+)[.]apk$/i)
          const version=match?.[1]||r.tag_name.replace(/^v(?=\d)/i,'')
          assets.push({url:url.href,name:a.name,version,code:match?.[2]||'',notes:(r.body||'').trim().slice(0,500),date:Date.parse(r.published_at)})
        }
      }
      assets.sort((a,b)=>b.date-a.date)
      if(!assets.length){
        status.textContent='Belum ada APK rilis stabil di GitHub. Push kode saja belum menghasilkan APK. Versi aktif tetap v'+current.version_name+'.'
        return
      }
      picker.replaceChildren(new Option('Pilih file APK…','',true,true))
      picker.options[0].disabled=true
      for(const a of assets)picker.add(new Option(a.name+(a.url===current.download_url?' · aktif':''),a.url))
      choices.hidden=false
      status.textContent=assets.length+' APK ditemukan. Versi aktif v'+current.version_name+' (kode '+current.version_code+'). Pilih file untuk mengisi formulir.'
    }catch(error){status.textContent=error.message}
    finally{group.disabled=false}
  }
  function mode(){
    const only=field('linkOnly').checked
    const details=form.querySelector('#dw-release-details')
    details.style.display=only?'none':'grid'
    for(const el of details.querySelectorAll('input,textarea'))el.disabled=only
    publish.textContent=only?'Simpan link APK':'Terbitkan APK KarirTrack'
  }
  field('linkOnly').onchange=mode
  async function request(apk) {
    const token = getAdminToken()
    if (!token) throw Error('Masuk kembali ke panel admin.')
    const response = await fetch(getApiEndpoint('/api/admin/karirtrack'), {
      method: apk ? 'PUT' : 'GET', cache:'no-store',
      headers: {Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body: apk ? JSON.stringify({apk}) : undefined
    })
    if (!response.ok) throw Error('Periksa sesi admin dan koneksi, lalu cek versi aktif.')
    const data = await response.json()
    if (!data.success || !Number.isSafeInteger(Number(data.config?.apk?.version_code))) {
      throw Error('Periksa kembali konfigurasi rilis di Kitakerja.')
    }
    return data.config.apk
  }
  function show(apk) {
    current = apk
    const next=Math.max(24,Number(apk.version_code))+1
    field('code').placeholder='Saran untuk build baru: '+next
    status.textContent = 'Konfigurasi aktif v'+apk.version_name+' (kode '+apk.version_code+'). Untuk pembaruan gunakan minimal kode '+next+'.'
    publish.disabled = false
  }
  async function run(save) {
    if (group.disabled) return
    group.disabled = true
    status.textContent = 'Memeriksa rilis…'
    try {
      const latest = await request()
      if (!save) return show(latest)
      if (!current || JSON.stringify(current) !== JSON.stringify(latest)) {
        show(latest)
        throw Error('Rilis sudah berubah. Periksa versi aktif dan cek ulang isian.')
      }
      const url = new URL(field('url').value.trim())
      if (url.protocol !== 'https:' || url.username || url.password ||
          !/\.apk$/i.test(url.pathname) || url.href === latest.download_url) {
        throw Error('Gunakan link HTTPS langsung ke file .apk baru dengan nama unik.')
      }
      const only=field('linkOnly').checked
      const version = only?latest.version_name:field('version').value.trim()
      const code = Number(only?latest.version_code:field('code').value)
      if (!version || !Number.isSafeInteger(code) || code < 1 || code>2100000000) {
        throw Error('Isi nama versi dan kode bilangan bulat positif sesuai APK.')
      }
      const warning=code<=Math.max(24,Number(latest.version_code))?'Kode sama atau lebih rendah. Notifikasi baru tidak dijamin dan APK yang lebih lama bisa gagal dipasang. ':''
      if (!confirm(only?'Ganti link ke '+url.hostname+' tanpa mengumumkan versi baru?':warning+'Terbitkan KarirTrack v'+version+' (kode '+code+') dari '+url.hostname+' untuk semua pengguna?')) {
        show(latest)
        return
      }
      const result = await request(only?{...latest,download_url:url.href}:{
        version_name:version,version_code:code,download_url:url.href,
        force_apk_install:true,force_update:field('important').checked,
        ota_url:latest.ota_url || '',ota_version:version+'-'+code,
        release_notes:field('notes').value.trim()
      })
      if (Number(result.version_code)!==code || result.version_name!==version ||
          (!only && !result.force_apk_install) || result.download_url!==url.href) {
        throw Error('Hasil simpan berbeda. Cek rilis di Kitakerja sebelum melanjutkan.')
      }
      form.reset()
      clearChoice()
      choices.hidden=true
      mode()
      show(result)
      status.textContent = (only?'Link tersimpan tanpa mengubah versi. ':'Rilis tersimpan. ')+status.textContent
    } catch (error) {
      status.textContent = error.message
      publish.disabled = true
    } finally {
      group.disabled = false
    }
  }
  form.querySelector('#dw-check-release').onclick = () => run(false)
  form.querySelector('#dw-upload').onclick = async () => {
    const file=field('binary').files[0]
    if(!file || !/\.apk$/i.test(file.name)) {
      status.textContent='Pilih file .apk terlebih dahulu.'
      return
    }
    group.disabled=true
    clearChoice()
    field('url').value=''
    try {
      const token=getAdminToken()
      if(!token)throw Error('Masuk kembali ke Kitakerja.')
      const body=new FormData()
      body.append('file',file)
      status.textContent='Mengunggah APK…'
      const response=await fetch(getApiEndpoint('/api/admin/karirtrack/upload-apk'),{
        method:'POST',headers:{Authorization:'Bearer '+token},body
      })
      const result=await response.json()
      if(!response.ok || !result.success || !result.full_url)throw Error('Unggah gagal. Periksa file dan sesi admin.')
      field('url').value=result.full_url
      status.textContent='File diunggah. Periksa versi aktif dan isi versi APK sebelum menerbitkan.'
    }catch(error){status.textContent=error.message}
    finally{group.disabled=false}
  }
  form.onsubmit = event => { event.preventDefault(); run(true) }
  const app=document.querySelector('#admin-dashboard-app')
  if(app){
    const openTab=()=>{
      if(location.hash==='#dayworkspace' && app.style.display==='flex' && getAdminToken()){
        document.querySelector('a[href="#dayworkspace"]')?.click()
      }
    }
    new MutationObserver(openTab).observe(app,{attributes:true,attributeFilter:['style']})
    window.addEventListener('hashchange',openTab)
    document.addEventListener('DOMContentLoaded',openTab)
  }
})()

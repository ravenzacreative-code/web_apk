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
      <button class="btn btn-outline" type="button">Periksa versi aktif</button>
      <output aria-live="polite">Periksa versi aktif sebelum menerbitkan.</output>
      <label>Unggah APK atau tempel link di bawah<input type="file" name="binary" accept=".apk" class="form-input"></label>
      <button class="btn btn-outline" type="button" id="dw-upload">Unggah file ke Kitakerja</button>
      <label>Link langsung APK baru<input class="form-input" type="url" name="url" required maxlength="1500" placeholder="https://…/KarirTrack.apk"></label>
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
  form.querySelector('[type=button]').onclick = () => run(false)
  form.querySelector('#dw-upload').onclick = async () => {
    const file=field('binary').files[0]
    if(!file || !/\.apk$/i.test(file.name)) {
      status.textContent='Pilih file .apk terlebih dahulu.'
      return
    }
    group.disabled=true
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

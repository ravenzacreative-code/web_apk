;(() => {
  const section=document.querySelector('#section-dayworkspace')
  if(!section)return
  section.innerHTML=`
    <style>
    #section-dayworkspace fieldset{min-width:0;background:white;color:#192e46;border:1px solid #dce4ed;border-radius:18px;padding:20px;margin:18px 0;display:grid;gap:14px}
    #section-dayworkspace label{display:block;font-size:13px;font-weight:600}
    #section-dayworkspace :is(input:not([type=checkbox]),textarea){display:block;box-sizing:border-box;width:100%;min-width:0;padding:10px;border-radius:9px;border:1px solid #cddae7;margin-top:5px;color:#152c45;background:white;font:inherit;font-weight:400}
    #section-dayworkspace input[type=checkbox]{width:17px;height:17px;vertical-align:middle;accent-color:#155bcc}
    #section-dayworkspace .dw-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}
    #section-dayworkspace article{display:grid;gap:12px;align-content:start;min-width:0;background:#f5f8fc;border:1px solid #dbe5f1;border-radius:14px;padding:14px}
    #section-dayworkspace article img{width:100%;height:170px;object-fit:contain;background:#e6edf6;border-radius:12px}
    #section-dayworkspace .dw-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
    #section-dayworkspace output{display:block;font-size:14px;color:#194e94;overflow-wrap:anywhere}
    #section-dayworkspace small{color:#546881;line-height:1.5}
    </style>`
  async function api(path,body){
    const token=getAdminToken()
    if(!token)throw Error('Masuk kembali ke panel admin.')
    const headers={Authorization:'Bearer '+token}
    const upload=body instanceof FormData
    if(body&&!upload)headers['Content-Type']='application/json'
    const res=await fetch(getApiEndpoint('/api/'+path),{
      method:upload?'POST':body?'PUT':'GET',headers,cache:'no-store',
      body:upload?body:body?JSON.stringify(body):undefined
    })
    const data=await res.json()
    if(!res.ok||data.success===false)throw Error(data.error||'Tidak bisa menyimpan. Periksa sesi admin.')
    return data
  }
  const formats='.jpg,.jpeg,.png,.webp'
  const valid=file=>/\.(jpe?g|png|webp)$/i.test(file.name)&&file.size>0&&file.size<=10*1024*1024
  function editor(kt){
    const app=kt?'KarirTrack':'DayWorkspace'
    const path='admin/'+app.toLowerCase()
    const form=document.createElement('form')
    form.id=kt?'kt-promos':'dw-form'
    form.innerHTML=`<fieldset>
      <h3>Promo ${app}</h3>
      <small>${kt?'Promo aktif masuk ke daftar promo KarirTrack.':'Satu promo aktif ditampilkan bergantian saat DayWorkspace menyegarkan beranda.'} Pilih beberapa gambar sekaligus. Setiap gambar memiliki judul, pesan, dan jadwal sendiri.</small>
      <label>Tambah gambar promo<input type="file" accept="${formats}" multiple></label>
      <small>JPG, PNG, atau WebP hingga 10 MB per gambar. Maksimal 20 promo. Gambar diunggah saat disimpan dan dapat diakses publik.</small>
      <div class="dw-cards"></div>
      <button type="button" class="btn btn-outline add">+ Tambah promo teks</button>
      ${kt?'':`<details><summary>Rilis Android DayWorkspace</summary>
      <p>Hanya untuk aplikasi DayWorkspace. Gunakan formulir KarirTrack di atas untuk APK pencari kerja.</p>
      <label><input type="checkbox" name="release"> Umumkan versi baru</label>
      <label>Versi terbaru<input name="version" maxlength="20" placeholder="2 atau 2.1"></label>
      <label>Link Play Store atau APK DayWorkspace<input name="apk" type="url" maxlength="1500"></label>
      <label>Catatan rilis<textarea name="notes" maxlength="320"></textarea></label></details>`}
      <div class="dw-actions"><button type="submit" class="btn btn-primary">Simpan ${kt?'promo KarirTrack':'DayWorkspace'}</button>
      <button type="button" class="btn btn-outline reload">Muat ulang</button></div>
      </fieldset><output aria-live="polite"></output>`
    section.append(form)
    const q=s=>form.querySelector(s)
    const group=q('fieldset'),status=q('output'),cards=q('.dw-cards'),files=q('[multiple]')
    const items=new Map()
    let ready=false,busy=false,dirty=false,previous,revision
    const change=()=>{dirty=true;status.textContent=items.size+' dari 20 promo. Perubahan belum disimpan.'}
    const cleanup=item=>{if(item.preview)URL.revokeObjectURL(item.preview)}
    function add(data={},file){
      if(items.size>=20){status.textContent='Maksimal 20 promo.';return}
      const card=document.createElement('article')
      const item={data,image:kt?data.image_url:data.image}
      items.set(card,item)
      card.innerHTML=`<img alt="Pratinjau promo" hidden referrerpolicy="no-referrer">
        <label>Ganti gambar<input type="file" accept="${formats}"></label>
        <label>Judul<input name="title" maxlength="${kt?120:80}" required></label>
        <label>Pesan<textarea name="message" rows="3" maxlength="${kt?600:320}"></textarea></label>
        <label><input type="checkbox" name="active"> Tampilkan promo</label>
        <details><summary>Jadwal dan tombol (opsional)</summary>
        <label>Mulai (WIB)<input type="date" name="start"></label>
        <label>Berakhir (WIB)<input type="date" name="end"></label>
        <label>Tujuan tombol<input name="link" type="url" maxlength="1500" placeholder="https://"></label>
        <label>${kt?'Label promo':'Teks tombol'}<input name="button" maxlength="${kt?24:30}"></label></details>
        <button type="button" class="btn btn-outline">Hapus promo</button>`
      const input=n=>card.querySelector('[name='+n+']')
      const img=card.querySelector('img')
      const picker=card.querySelector('[type=file]')
      function select(f){
        if(!valid(f)){status.textContent='Gunakan JPG, PNG atau WebP maksimal 10 MB.';picker.value='';return}
        cleanup(item)
        item.file=f
        item.preview=URL.createObjectURL(f)
        img.src=item.preview
        img.hidden=false
        change()
      }
      if(item.image && /^(https:\/\/|\/[^/])/i.test(item.image)){
        img.src=item.image
        img.hidden=false
      }
      if(file)select(file)
      picker.onchange=()=>{if(picker.files.length)select(picker.files[0])}
      input('title').value=data.title|| (file?file.name.replace(/\.[^.]+$/,'').slice(0,kt?120:80):'')
      input('message').value=data.message||''
      input('active').checked=data.active!==false
      for(const [name,key] of Object.entries({start:'start_date',end:'end_date',link:'link_url',button:'badge'})){
        input(name).value=data[kt?key:name]||''
      }
      card.querySelector('button').onclick=()=>{
        cleanup(item);items.delete(card);card.remove();change()
      }
      item.read=()=>{
        const value=n=>input(n).value.trim()
        const start=value('start'),end=value('end'),link=value('link')
        if(!value('title'))throw Error('Isi judul setiap promo.')
        if(start&&end&&start>end)throw Error('Periksa tanggal mulai dan berakhir.')
        if(link&&!/^https:\/\//i.test(link)&&link!==(kt?data.link_url:data.link))throw Error('Gunakan HTTPS untuk tujuan tombol.')
        const base={title:value('title'),message:value('message'),active:input('active').checked}
        return kt?{...data,...base,badge:value('button')||'Promo',link_url:link,start_date:start,end_date:end,image_url:item.image||''}:
          {...base,button:value('button'),link,start,end,image:item.image||''}
      }
      cards.append(card)
    }
    files.onchange=()=>{
      const batch=Array.from(files.files)
      files.value=''
      if(!batch.every(valid)){status.textContent='Pilih JPG, PNG atau WebP maksimal 10 MB per gambar.';return}
      if(items.size+batch.length>20){status.textContent='Maksimal 20 promo. Kurangi jumlah file.';return}
      for(const file of batch)add({},file)
    }
    q('.add').onclick=()=>{add();change()}
    form.oninput=change
    function fill(data){
      const list=kt?data.config?.promos:(data.promos??(data.title||data.image||data.message?[data]:[]))
      if(!Array.isArray(list))throw Error('Daftar promo tidak tersedia. Muat ulang.')
      previous=JSON.stringify(list)
      revision=data.revision
      if(!kt){
        for(const key of ['version','apk','notes'])form.elements.namedItem(key).value=data[key]||''
        form.elements.namedItem('release').checked=!!data.release
      }
      for(const item of items.values())cleanup(item)
      cards.replaceChildren();items.clear()
      for(const entry of list)add(entry)
      dirty=false;ready=true
    }
    async function sync(save){
      if(busy)return
      if(!save&&dirty&&!confirm('Buang perubahan promo '+app+' yang belum disimpan?'))return
      busy=true
      group.disabled=true
      status.textContent='Memuat…'
      try{
        if(!save){
          fill(await api(path))
          status.textContent=items.size+' promo dimuat.'
          return
        }
        if(!ready)throw Error('Muat ulang data terlebih dahulu.')
        const rows=[...items.values()]
        for(const item of rows)item.read()
        const payload={}
        if(!kt){
          for(const name of ['version','apk','notes'])payload[name]=form.elements.namedItem(name).value.trim()
          payload.release=form.elements.namedItem('release').checked
          payload.revision=revision
          if(payload.release&&(!payload.apk||!payload.version))throw Error('Isi versi dan link DayWorkspace.')
        }
        const storage=new Set()
        let i=0
        for(const item of rows){
          i++
          if(!item.file)continue
          status.textContent='Mengunggah gambar '+i+' dari '+rows.length+'…'
          const body=new FormData()
          body.append('file',item.file)
          body.append('mode','image')
          body.append('prefix',kt?'karirtrack_promo':'dayworkspace_promo')
          const uploaded=await api('upload',body)
          if(!uploaded.url)throw Error('Alamat gambar tidak tersedia.')
          const url=new URL(uploaded.url,'https://kitakerja.biz.id')
          if(url.protocol!=='https:')throw Error('Lokasi unggahan tidak valid.')
          item.image=url.href
          item.file=null
          storage.add(({'supabase-storage':'Supabase Storage (uploads)','supabase-db':'database Supabase','r2':'Cloudflare R2'})[uploaded.storage]||'Kitakerja')
        }
        if(kt&&JSON.stringify((await api(path)).config?.promos)!==previous)throw Error('Promo berubah di sesi lain. Muat ulang sebelum menyimpan.')
        payload.promos=rows.map(item=>item.read())
        const result=await api(path,payload)
        if((kt?result.config?.promos:result.promos)?.length!==rows.length)throw Error('Periksa jumlah promo yang tersimpan sebelum melanjutkan.')
        fill(result)
        status.textContent=items.size+' promo tersimpan.'+(storage.size?' Gambar di '+[...storage].join(', ')+'.':'')
      }catch(error){status.textContent=error.message}
      finally{busy=false;group.disabled=false;for(const el of group.querySelectorAll('input,textarea,button:not(.reload)'))el.disabled=!ready}
    }
    q('.reload').onclick=()=>sync(false)
    form.onsubmit=event=>{event.preventDefault();sync(true)}
    return ()=>{if(!ready)sync(false)}
  }
  const kt=editor(true),dw=editor(false)
  window.loadDayWorkspace=()=>{kt();dw()}
})()

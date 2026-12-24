const key = 'dayworkspace_config';
const path = 'jobs?status=eq.system_settings&limit=1&select=id,description,updated_at';

function normalizeFields(input) {
  const out = {};
  for (const [name, limit] of Object.entries({
    title: 80, message: 320, image: 1500, link: 1500, button: 30,
    start: 10, end: 10, version: 20, notes: 320, apk: 1500
  })) {
    const value = input[name] ?? '';
    if (typeof value !== 'string' || value.length > limit) throw Error('Isian terlalu panjang atau tidak valid.');
    out[name] = value.trim();
  }
  for (const url of [out.image, out.link, out.apk]) {
    if (!url) continue;
    if (!URL.canParse(url) || new URL(url).protocol !== 'https:' || new URL(url).username)
      throw Error('Gunakan tautan HTTPS yang valid.');
  }
  for (const date of [out.start, out.end]) {
    if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0,10) !== date)) throw Error('Tanggal tidak valid.');
  }
  if (out.start && out.end && out.end < out.start) throw Error('Periksa urutan tanggal.');
  out.active = input.active === true;
  out.release = input.release === true;
  if (out.active && !out.title) throw Error('Isi judul promosi.');
  if (out.version && !/^\d+(\.\d+){0,2}$/.test(out.version)) throw Error('Gunakan angka seperti 2, 2.1 atau 2.1.0.');
  if (out.release && !(out.version && out.apk)) throw Error('Isi versi dan tautan unduhan Android.');
  return out;
}

export function normalize(input) {
  const result=normalizeFields(input);
  if (input.promos !== undefined) {
    if (!Array.isArray(input.promos) || input.promos.length>20) throw Error('Maksimal 20 promo.');
    result.promos=input.promos.map(item=>{
      const {active,title,message,image,link,button,start,end}=normalizeFields(item);
      if(!title)throw Error('Isi judul setiap promo.');
      return {active,title,message,image,link,button,start,end};
    });
    Object.assign(result,result.promos[0]||{active:false,title:'',image:'',message:'',link:'',button:'',start:'',end:''});
  }
  return result;
}

export function visible(config, now = Date.now()) {
  const today = new Date(now + 7 * 3600000).toISOString().slice(0,10);
  const {release, version, apk, notes} = config;
  const items=(config.promos||[config])
    .filter(p=>p.active && (!p.start||p.start<=today) && (!p.end||p.end>=today))
    .map(({title,message,image,link,button})=>({title,message,image,link,button}));
  return {
    promo: items.length ? items[Math.floor(now/60000)%items.length] : null,
    ...(config.promos ? {promos:items}:{}),
    android: release ? {version, apk, notes} : null
  };
}

export function registerDayWorkspace(app, auth, db) {
  let cached, expires = 0, pending;
  async function read(env) {
    const [row] = await db(env, path);
    const settings = JSON.parse(row?.description || '{}');
    return {row, settings, config: settings[key] || {}};
  }
  app.get('/api/dayworkspace/config', async c => {
    try {
      if (!cached || Date.now() >= expires) {
        pending ??= read(c.env).then(({config}) => {
          cached = config;
          expires = Date.now() + 15000;
        }).finally(() => { pending = undefined; });
        await pending;
      }
      c.header('Cache-Control', 'no-store');
      return c.json(visible(cached));
    } catch { return c.json({error:'Konten belum tersedia.'}, 503); }
  });
  app.get('/api/admin/dayworkspace', auth, async c => {
    c.header('Cache-Control','no-store');
    try { return c.json((await read(c.env)).config); }
    catch { return c.json({error:'Gagal memuat pengaturan.'}, 503); }
  });
  app.put('/api/admin/dayworkspace', auth, async c => {
    let input, next;
    try {
      input = await c.req.json();
      next = normalize(input);
    } catch (e) { return c.json({error:e.message}, 400); }
    try {
      const {row, settings, config} = await read(c.env);
      const conflict = () => c.json({error:'Pengaturan berubah. Muat ulang sebelum menyimpan.'}, 409);
      if (config.revision !== input.revision) return conflict();
      if (config.promos && !next.promos) return c.json({error:'Muat ulang panel untuk mengedit daftar promo.'},409);
      next.revision = new Date().toISOString();
      const data = {description:JSON.stringify({...settings, [key]:next}), updated_at:next.revision};
      if (row) {
        const stamp = row.updated_at ? 'eq.' + encodeURIComponent(row.updated_at) : 'is.null';
        const saved = await db(c.env, 'jobs?id=eq.'+row.id+'&updated_at='+stamp+'&select=id', {
          method:'PATCH', headers:{Prefer:'return=representation'}, body:JSON.stringify(data)
        });
        if (!saved?.length) return conflict();
      } else {
        await db(c.env, 'jobs', {method:'POST', body:JSON.stringify({...data,
          title:'SYSTEM_SETTINGS_CONFIG', company_name:'SYSTEM', location:'SYSTEM', status:'system_settings'})});
      }
      cached = next;
      expires = Date.now() + 15000;
      return c.json(next);
    } catch { return c.json({error:'Gagal menyimpan. Coba lagi.'}, 503); }
  });
}

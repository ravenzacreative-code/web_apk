const source = 'https://kitakerja.biz.id/api/karirtrack/config'
// This specific uploaded binary was checked with aapt dump badging.
const checked = 'https://fqxfjgmcgaragoxjfshk.supabase.co/storage/v1/object/public/uploads/karirtrack_1797967992594_2ac2dd7e.apk'

export function release(apk) {
  const code = Number(apk.version_code)
  const version = String(apk.version_name || '').trim()
  if (!Number.isSafeInteger(code) || code < 1 || !version || !apk.download_url) throw Error('Invalid release')
  const binary = apk.download_url === checked ? {version:'1.5.9',code:24} : null
  return {
    version, code, binary,
    mode: apk.force_apk_install ? 'APK' : 'OTA',
    notes: String(apk.release_notes || '').slice(0,2000),
    updated: apk.updated_at || null
  }
}

export async function onRequestGet() {
  const headers = {'Cache-Control':'no-store'}
  try {
    const result = await fetch(source+'?fresh=1&_t='+Date.now(), {signal:AbortSignal.timeout(7000)})
    if (!result.ok) throw Error('Unavailable')
    return Response.json(release((await result.json()).apk), {headers})
  } catch {
    return Response.json({error:'Release unavailable'}, {status:503, headers})
  }
}

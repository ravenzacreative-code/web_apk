import {onRequestGet} from './functions/api/release.js'

export const adminUrl = 'https://kitakerja.biz.id/admin#dayworkspace'
export const isAdmin = path => /^\/admin(?:\/|$)/i.test(path)

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (isAdmin(path)) return Response.redirect(adminUrl, 302)
    if (path === '/api/release') {
      if (!['GET','HEAD'].includes(request.method)) {
        return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}})
      }
      const release = await onRequestGet()
      return request.method === 'HEAD' ? new Response(null, release) : release
    }
    return env.ASSETS.fetch(request)
  }
}

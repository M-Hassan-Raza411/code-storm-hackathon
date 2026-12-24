import app from '../src/app.js'

export default function handler(req, res) {
  const requestUrl = req.url || '/'
  const queryIndex = requestUrl.indexOf('?')
  const pathname = queryIndex === -1 ? requestUrl : requestUrl.slice(0, queryIndex)
  const query = queryIndex === -1 ? '' : requestUrl.slice(queryIndex)

  // Vercel catch-all functions may receive the path with or without the /api prefix.
  if (pathname !== '/api' && !pathname.startsWith('/api/')) {
    req.url = `/api${pathname === '/' ? '' : pathname}${query}`
  }

  return app(req, res)
}

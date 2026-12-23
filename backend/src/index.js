import app from './app.js'

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000
  app.listen(port, () => console.log(`API listening on http://localhost:${port}`))
}

export default app

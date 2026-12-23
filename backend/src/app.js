import express from 'express'
import cors from 'cors'
import { routes } from './routes/index.js'
import { notFound, errorHandler } from './lib/http.js'

const origins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: origins }))
app.use(express.json({ limit: '100kb' }))
app.use('/api', routes)
app.use(notFound)
app.use(errorHandler)

export default app

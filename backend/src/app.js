import express from 'express'
import cors from 'cors'
import { routes } from './routes/index.js'
import { notFound, errorHandler, AppError } from './lib/http.js'

const origins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean)
  .concat(['http://localhost:5173', 'https://codestorm-frontend.vercel.app'])

const allowedOrigins = [...new Set(origins)]

const app = express()
app.disable('x-powered-by')
if (process.env.VERCEL) app.set('trust proxy', 1)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
        return callback(null, true)
      }
      return callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed to access the API'))
    },
  }),
)
app.use(express.json({ limit: '12mb' }))
app.use('/api', routes)
app.use(notFound)
app.use(errorHandler)

export default app

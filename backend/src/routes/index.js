import { Router } from 'express'
import { ok } from '../lib/http.js'
import { requireAuth } from '../lib/auth.js'
import { reports } from './reports.js'

export const routes = Router()

routes.get('/health', (req, res) => ok(res, { status: 'ok' }))
routes.get('/me', requireAuth, (req, res) => ok(res, { id: req.user.id, email: req.user.email }))

routes.use('/reports', reports)

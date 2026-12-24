import { Router } from 'express'
import { ok } from '../lib/http.js'
import { requireAuth } from '../lib/auth.js'
import { reports } from './reports.js'
import { admin } from './admin.js'

export const routes = Router()
routes.get('/health', (_req, res) => ok(res, { status: 'ok', service: 'aab-water-rain-backend' }))
routes.get('/me', requireAuth, (req, res) => ok(res, { id: req.user.id, email: req.user.email }))
routes.use('/reports', reports)
routes.use('/admin', admin)

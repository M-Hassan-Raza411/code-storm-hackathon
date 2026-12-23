import { Router } from 'express'
import { ok } from '../lib/http.js'
import { requireAuth } from '../lib/auth.js'

export const routes = Router()

routes.get('/health', (req, res) => ok(res, { status: 'ok' }))
routes.get('/me', requireAuth, (req, res) => ok(res, { id: req.user.id, email: req.user.email }))

// Mount challenge-specific routers here once the brief is announced.

export class AppError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const ok = (res, data, status = 200) => res.status(status).json({ success: true, data })

const fail = (res, status, code, message) =>
  res.status(status).json({ success: false, error: { code, message } })

export const notFound = (req, res) => fail(res, 404, 'NOT_FOUND', 'Route not found')

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)
  if (err instanceof AppError) return fail(res, err.status, err.code, err.message)
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'INVALID_JSON', 'Request body is not valid JSON')
  if (err.type === 'entity.too.large') return fail(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')
  console.error(err)
  return fail(res, 500, 'INTERNAL_ERROR', 'Something went wrong')
}

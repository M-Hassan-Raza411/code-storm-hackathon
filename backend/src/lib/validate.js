import { AppError } from './http.js'

// Usage: const body = parse(z.object({ title: z.string().trim().min(3) }), req.body)
export function parse(schema, input) {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const message = result.error.issues
    .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
    .join('; ')
  throw new AppError(400, 'VALIDATION_ERROR', message)
}

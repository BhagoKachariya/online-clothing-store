// In-memory limiter per IP. Use a shared store if you run more than one server.
export function rateLimit(max, windowMs = 15 * 60 * 1000) {
  const hits = new Map()
  return (req, res, next) => {
    const now = Date.now()
    if (hits.size > 10000) hits.clear()
    const entry = hits.get(req.ip)
    if (!entry || now > entry.reset) hits.set(req.ip, { count: 1, reset: now + windowMs })
    else if (++entry.count > max) return res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' })
    next()
  }
}

// Vercel Node function. Never return the workflow URL or log customer details.
const { randomUUID } = require('node:crypto')
const recent = new Map()
function allowed(ip) {
  const now = Date.now()
  if (recent.size >= 2000) {
    for (const [key, entry] of recent) if (entry.until <= now) recent.delete(key)
    if (recent.size >= 2000 && !recent.has(ip)) return false
  }
  const entry = recent.get(ip)
  if (!entry || entry.until <= now) {
    recent.set(ip, { count: 1, until: now + 60000 })
    return true
  }
  return ++entry.count <= 5
}

module.exports = async function request(req, res) {
  res.setHeader('Cache-Control','no-store')
  const reply = (status, body = {ok:false}) => res.status(status).json(body)
  const url = process.env.OJ_LEAD_WEBHOOK
  const enabled = Boolean(url && /^https:\/\/[^\s]+$/.test(url) && process.env.OJ_INTAKE === 'on')
  if (req.method === 'GET') return reply(200, {enabled})
  if (req.method !== 'POST') return reply(405)
  if (!enabled) return reply(503)
  if (req.headers.origin !== 'https://' + req.headers.host) return reply(403)
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415)
  if (!allowed(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown')) return reply(429)
  const input = req.body
  if (!input || typeof input !== 'object' || input.website || JSON.stringify(input).length > 2400) return reply(400)
  const field = key => typeof input[key] === 'string' ? input[key].trim() : ''
  const firstName = field('firstName'), zip = field('zip'), items = field('items'), window = field('window')
  const phone = field('phone').replace(/[\s().-]/g,'').replace(/^\+?1/,'')
  if (!firstName || firstName.length > 50 || !/^[2-9]\d{2}[2-9]\d{6}$/.test(phone)
    || !/^\d{5}$/.test(zip) || items.length < 3 || items.length > 450
    || !['Any time','Morning','Afternoon','Evening'].includes(window)) return reply(422)
  const id = randomUUID()
  const source = ['google','facebook','bing','nextdoor','referral'].includes(field('source')) ? field('source') : 'website'
  try {
    const result = await fetch(url, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(6500),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id, firstName, phone:'+1'+phone, zip, items, window, source,
        receivedAt:new Date().toISOString(), callbackRequested:true, smsOptIn:false})
    })
    if (result.ok) return reply(200, {ok:true,id})
  } catch { /* The browser offers a manual fallback on ambiguous delivery. */ }
  return reply(502)
}

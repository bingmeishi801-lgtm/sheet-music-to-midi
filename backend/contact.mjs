const limit = 24 * 1024;
const hour = 3600_000;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (status, error) => json({ error }, status);
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');

export async function contact(request, env, url) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const origin = request.headers.get('Origin');
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return fail(403, 'invalid_origin');
  if (Number(request.headers.get('Content-Length')) > limit) return fail(413, 'payload_too_large');
  let fields;
  try {
    const reader = request.body?.getReader();
    const decoder = new TextDecoder();
    let text = '', size = 0;
    if (reader) for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); return fail(413, 'payload_too_large'); }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const type = request.headers.get('Content-Type')?.split(';')[0];
    if (type === 'application/json') fields = JSON.parse(text);
    else if (type === 'application/x-www-form-urlencoded') fields = Object.fromEntries(new URLSearchParams(text));
    else return fail(400, 'invalid_contact');
  } catch { return fail(400, 'invalid_contact'); }
  const { name = '', email, message } = fields ?? {};
  if (typeof name !== 'string' || name.trim().length > 100 || typeof email !== 'string' || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof message !== 'string' || !message.trim() || message.trim().length > 4000) return fail(400, 'invalid_contact');
  if (!env.DB) return fail(503, 'storage_unavailable');
  const now = Date.now();
  const cutoff = new Date(now - hour).toISOString();
  const timestamp = new Date(now).toISOString();
  const id = `msg_${hex(crypto.getRandomValues(new Uint8Array(8)).buffer)}`;
  const addr = request.headers.get('CF-Connecting-IP') || 'local';
  const source = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${url.hostname}\0${addr}`)));
  try {
    await env.DB.prepare('DELETE FROM contact_submissions WHERE created_at <= ?').bind(cutoff).run();
    const [claimed] = await env.DB.batch([
      env.DB.prepare('INSERT INTO contact_submissions (id, source, created_at) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM contact_submissions WHERE source = ? AND created_at > ?) < 5').bind(id, source, timestamp, source, cutoff),
      env.DB.prepare('INSERT INTO shipsite_contact_messages (id, path, payload, created_at) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM contact_submissions WHERE id = ?)').bind(id, '/contact/', JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }), timestamp, id),
    ]);
    if (!claimed.meta.changes) return fail(429, 'rate_limited');
    return json({ ok: true });
  } catch { return fail(503, 'storage_unavailable'); }
}

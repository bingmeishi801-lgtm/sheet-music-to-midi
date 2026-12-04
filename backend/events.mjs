const names = new Set(['page_view', 'input_ready', 'task_start', 'task_complete', 'task_failure', 'result_check', 'export', 'offer_view', 'checkout', 'task_error', 'tool_job']);
const tools = new Set(['single-page', 'ordered-pages', 'score-batch']);
const formats = new Set(['midi', 'zip', 'pdf', 'png', 'jpg', 'jpeg']);
const results = new Set(['review', 'playback']);
const paths = new Set(['/', '/pricing', '/guide', '/contact', '/about', '/privacy', '/terms']);
const limits = new Map();
const minute = 60_000;
let nextPurge = 0;

function rateLimited(request, env, now) {
  const qaVisit = env.SHIPSITE_ENVIRONMENT === 'preview' && request.headers.get('X-Shipsite-QA-Visit');
  const visitor = qaVisit && /^[\w.-]{1,128}$/.test(qaVisit) ? `qa:${qaVisit}` : request.headers.get('CF-Connecting-IP') || 'unknown';
  if (limits.size >= 1024) {
    for (const [key, entry] of limits) if (entry.until <= now) limits.delete(key);
    if (!limits.has(visitor) && limits.size >= 1024) limits.delete(limits.keys().next().value);
  }
  let entry = limits.get(visitor);
  if (!entry || entry.until <= now) {
    entry = { until: now + minute, count: 0 };
    limits.set(visitor, entry);
  }
  return ++entry.count > 120;
}

export async function acceptEvent(request, env, url, ctx) {
  const json = (body, status) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  const origin = request.headers.get('Origin');
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'invalid_origin' }, 403);
  const now = Date.now();
  if (rateLimited(request, env, now)) return json({ error: 'rate_limited' }, 429);
  if (!request.body) return json({ error: 'invalid_event' }, 400);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  let body;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {
        await reader.cancel();
        return json({ error: 'event_too_large' }, 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(text + decoder.decode());
  } catch {
    return json({ error: 'invalid_event' }, 400);
  }
  if (!names.has(body?.name) || typeof body?.path !== 'string' || !body.path.startsWith('/')) return json({ error: 'invalid_event' }, 400);
  const pathname = body.path.replace(/\/$/, '') || '/';
  const path = paths.has(pathname) ? (pathname === '/' ? '/' : `${pathname}/`) : '/404/';
  const supplied = body.props ?? {};
  const props = {};
  if (body.name === 'page_view' && typeof supplied.entrance === 'boolean') props.entrance = supplied.entrance;
  if (tools.has(supplied.tool)) props.tool = supplied.tool;
  if (formats.has(supplied.format)) props.format = supplied.format;
  if (results.has(supplied.method)) props.method = supplied.method;
  if (Number.isSafeInteger(supplied.ms) && supplied.ms >= 0 && supplied.ms <= 3_600_000) props.ms = supplied.ms;
  if (body.name === 'task_error' || body.name === 'tool_job') {
    if (supplied.reason === 'recognition_failed') props.reason = supplied.reason;
  }
  if (body.name === 'tool_job') {
    if (['ok', 'error', 'stopped'].includes(supplied.outcome)) props.outcome = supplied.outcome;
    if (supplied.lane === 'device') props.lane = supplied.lane;
    if (['play', 'download', 'adjust', 'retry', 'another', 'leave'].includes(supplied.next)) props.next = supplied.next;
    if (typeof supplied.fmt === 'string' && /^(pdf|png|jpe?g)(\+(pdf|png|jpe?g)){0,4}$/.test(supplied.fmt)) props.fmt = supplied.fmt;
  }
  const id = 'evt_' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
  if (!env.DB) return json({ error: 'events_unavailable' }, 503);
  try {
    await env.DB.prepare('INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)')
      .bind(id, body.name, path, JSON.stringify(props), new Date(now).toISOString()).run();
  } catch (error) {
    console.error('site_event_insert_failed', error);
    return json({ error: 'events_unavailable' }, 503);
  }
  if (now >= nextPurge) {
    nextPurge = now + 24 * 60 * minute;
    const purge = env.DB.prepare('DELETE FROM shipsite_events WHERE occurred_at < ?')
      .bind(new Date(now - 90 * 24 * 60 * minute).toISOString()).run()
      .catch(error => { nextPurge = 0; console.error('site_event_purge_failed', error); });
    if (ctx) ctx.waitUntil(purge);
    else await purge;
  }
  return json({ ok: true }, 201);
}

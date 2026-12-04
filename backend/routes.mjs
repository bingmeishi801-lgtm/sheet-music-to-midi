import { contact } from './contact.mjs';
import { acceptEvent } from './events.mjs';

const json = (value, status = 200, extra = {}) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
const error = (code, status, headers) => json({ error: code }, status, headers);
const unavailable = () => error('payments_not_connected', 503);
const isNavigation = request => request.headers.get('Sec-Fetch-Mode') === 'navigate' || request.headers.get('Accept')?.includes('text/html');
const redirect = location => new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store' } });
const anonymous = { authenticated: false, account: null, entitlement: null };
const pausedPayments = new Map([
  ['/api/pay/config', ['GET']],
  ['/api/pay/checkout', ['GET', 'POST']],
  ['/api/pay/portal', ['GET', 'POST']],
  ['/api/pay/webhook', ['POST']],
  ['/api/pay/return', ['GET']],
]);

// This release intentionally does not transact or issue sessions. These routes
// must fail closed until the respective provider flows and entitlements are ready.
export async function apiRoute(request, env, url, ctx) {
  const { pathname } = url;
  const { method } = request;
  const allow = (...verbs) => verbs.includes(method) ? null : error('method_not_allowed', 405, { Allow: verbs.join(', ') });
  if (pathname === '/api/_site/events') return allow('POST') ?? acceptEvent(request, env, url, ctx);
  if (pathname === '/api/_site/contact') return contact(request, env, url);
  if (pathname === '/api/auth/config') return allow('GET') ?? json({ sign_in_ready: false });
  if (pathname === '/api/auth/google/start') return allow('GET') ?? (isNavigation(request) ? redirect('/') : error('google_auth_not_configured', 409));
  if (pathname === '/api/auth/google/callback') return allow('GET') ?? (isNavigation(request) ? redirect('/') : error('google_not_connected', 503));
  if (pathname === '/api/auth/me') return allow('GET') ?? json(anonymous);
  if (pathname === '/api/auth/logout') {
    const invalid = allow('POST');
    if (invalid) return invalid;
    const origin = request.headers.get('Origin');
    if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return error('invalid_origin', 403);
    return json({ ok: true });
  }
  if (pathname === '/api/pay/plan') return allow('GET') ?? json({
    paid: false, plan: null,
    limits: { pages_per_job: 1, files_per_batch: 1, max_input_mb: 15, metered_units_per_month: 0 },
    used: { pages: 0 }, remaining: null, reset_at: null,
  });
  const paymentMethods = pausedPayments.get(pathname);
  if (paymentMethods) return allow(...paymentMethods) ?? (method === 'GET' && isNavigation(request) && pathname !== '/api/pay/config' && pathname !== '/api/pay/plan' ? redirect('/pricing/') : unavailable());
  if (pathname === '/api/exports') return allow('POST') ?? error('sign_in_required', 401);
  if (/^\/api\/exports\/[^/]+\/download$/.test(pathname)) return allow('GET') ?? error('sign_in_required', 401);
  return error('not_found', 404);
}

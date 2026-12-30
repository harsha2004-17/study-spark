import type { Config } from '@netlify/functions';

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://lrkpfyzzvuwesismnmgw.supabase.co';

const PASSTHROUGH_HEADERS = [
  'content-type',
  'cookie',
  'origin',
  'referer',
  'x-forwarded-proto',
  'x-admin-csrf',
  'x-admin-bootstrap-secret',
  'user-agent',
  'x-forwarded-for',
] as const;

export default async function adminProxy(req: Request): Promise<Response> {
  const incomingUrl = new URL(req.url);
  const pathSuffix = incomingUrl.pathname
    .replace(/^\/\.netlify\/functions\/admin-proxy/, '')
    .replace(/^\/api\/admin/, '');
  const targetUrl = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/admin-api${pathSuffix}${incomingUrl.search}`;

  const forwardHeaders = new Headers();
  for (const key of PASSTHROUGH_HEADERS) {
    const val = req.headers.get(key);
    if (val) forwardHeaders.set(key, val);
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers: forwardHeaders,
    body: hasBody ? await req.text() : undefined,
  });

  const responseHeaders = new Headers();
  responseHeaders.set('Content-Type', upstream.headers.get('content-type') || 'application/json');
  responseHeaders.set('Cache-Control', 'no-store');

  // Forward only the admin session cookie; strip Cloudflare __cf_bm or Domain= attributes
  // that would cause the browser to reject or corrupt Set-Cookie on the app origin.
  const getSetCookie = (upstream.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const rawCookies: string[] = typeof getSetCookie === 'function'
    ? getSetCookie.call(upstream.headers)
    : (upstream.headers.get('set-cookie') ? [upstream.headers.get('set-cookie')!] : []);

  for (const cookie of rawCookies) {
    // Split combined Set-Cookie headers if runtime fell back to .get('set-cookie')
    const parts = cookie.split(/,(?=\s*[A-Za-z0-9_-]+=)/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith('qf_admin_session=')) {
        const cleaned = trimmed.replace(/;\s*Domain=[^;]*/gi, '');
        responseHeaders.append('Set-Cookie', cleaned);
      }
    }
  }

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const config: Config = {
  path: '/api/admin/*',
};

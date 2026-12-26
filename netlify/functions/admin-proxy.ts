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

  const setCookie = upstream.headers.get('set-cookie');
  if (setCookie) {
    responseHeaders.set('Set-Cookie', setCookie);
  }

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const config: Config = {
  path: '/api/admin/*',
};

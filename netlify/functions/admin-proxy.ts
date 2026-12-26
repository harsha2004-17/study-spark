import type { Handler } from '@netlify/functions';

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://lrkpfyzzvuwesismnmgw.supabase.co';

export const handler: Handler = async (event) => {
  const pathSuffix = event.path
    .replace(/^\/\.netlify\/functions\/admin-proxy/, '')
    .replace(/^\/api\/admin/, '');
  const queryString = event.rawQuery ? `?${event.rawQuery}` : '';
  const targetUrl = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/admin-api${pathSuffix}${queryString}`;

  const forwardHeaders: Record<string, string> = {};
  const passthroughKeys = [
    'content-type',
    'cookie',
    'origin',
    'referer',
    'x-forwarded-proto',
    'x-admin-csrf',
    'x-admin-bootstrap-secret',
    'user-agent',
    'x-forwarded-for',
  ];
  for (const k of passthroughKeys) {
    const val = event.headers[k] || event.headers[k.toLowerCase()];
    if (val) forwardHeaders[k] = val;
  }

  const upstream = await fetch(targetUrl, {
    method: event.httpMethod,
    headers: forwardHeaders,
    body: event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD' ? event.body : undefined,
  });

  const body = await upstream.text();
  const headers: Record<string, string> = {
    'Content-Type': upstream.headers.get('content-type') || 'application/json',
    'Cache-Control': 'no-store',
  };

  const setCookie = upstream.headers.get('set-cookie');
  if (setCookie) {
    headers['Set-Cookie'] = setCookie;
  }

  return {
    statusCode: upstream.status,
    headers,
    body,
  };
};

// Handles /api/* only (see run_worker_first in wrangler.jsonc); every other path is served from static assets.
//   POST /api/upload          quote photo from the contact form -> private R2 bucket (Turnstile-verified)
//   GET  /api/photo/<id>.jpg  view a stored photo (the random id in the enquiry email is the only way to find it)

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const EXPECTED_ACTION = 'contact';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/upload' && request.method === 'POST') return upload(request, env, url);
    const m = url.pathname.match(/^\/api\/photo\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/);
    if (m && request.method === 'GET') return photo(m[1], env);
    return json({ error: 'not found' }, 404);
  },
};

async function upload(request, env, url) {
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BYTES + 65536) return json({ error: 'too large' }, 413);
  let form;
  try { form = await request.formData(); } catch { return json({ error: 'bad request' }, 400); }

  if (!(await turnstileOk(form.get('cf-turnstile-response'), request, env))) return json({ error: 'verification failed' }, 403);

  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) return json({ error: 'no photo' }, 400);
  if (file.size > MAX_BYTES) return json({ error: 'too large' }, 413);
  const ext = TYPES[file.type];
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!ext || !magicOk(bytes, ext)) return json({ error: 'unsupported type' }, 415);

  const key = `${crypto.randomUUID()}.${ext}`;
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: file.type } });
  return json({ url: `${url.origin}/api/photo/${key}` });
}

async function photo(key, env) {
  const obj = await env.PHOTOS.get(key);
  if (!obj) return json({ error: 'not found' }, 404);
  return new Response(obj.body, {
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'private, max-age=3600',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function turnstileOk(token, request, env) {
  const hostnames = new Set((env.TURNSTILE_HOSTNAMES ?? '').split(',').map(h => h.trim()).filter(Boolean));
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048 || hostnames.size === 0 || !env.TURNSTILE_SECRET) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get('CF-Connecting-IP') ?? '' }),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result.success === true && result.action === EXPECTED_ACTION && hostnames.has(result.hostname);
  } catch {
    return false; // network error / non-JSON: fail closed
  }
}

// The declared type must match the file's first bytes.
function magicOk(b, ext) {
  if (ext === 'jpg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (ext === 'png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP';
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

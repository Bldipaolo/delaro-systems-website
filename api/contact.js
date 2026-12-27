export const TERMS_VERSION = '2026-12-26';
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_TRACKED_CLIENTS = 2000;
const submissions = new Map();

const json = (body, status = 200, headers = {}) => Response.json(body, {
  status,
  headers: {
    'Cache-Control': 'no-store',
    ...headers,
  },
});

const clean = (value, maxLength) => typeof value === 'string'
  ? value.trim().replace(/\0/g, '').slice(0, maxLength)
  : '';

const cleanLine = (value, maxLength) => clean(value, maxLength).replace(/[\r\n\t]+/g, ' ');

const escapeHtml = (value) => value.replace(/[&<>'"]/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;',
})[character]);

export function contactEnabled() {
  return process.env.CONTACT_ENABLED === 'true'
    && ['RESEND_API_KEY', 'CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL']
      .every(key => Boolean(process.env[key]?.trim()));
}

const allowedOrigin = (request) => {
  const origin = request.headers.get('origin');
  if (!origin) return true;

  const requestOrigin = new URL(request.url).origin;
  const configured = (process.env.CONTACT_ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const deployment = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  const allowed = new Set([...configured, requestOrigin, deployment]);
  return allowed.has(origin);
};

const rateLimited = (request) => {
  const forwarded = request.headers.get('x-vercel-forwarded-for')
    || request.headers.get('x-forwarded-for')
    || '';
  const client = forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  const now = Date.now();

  if (submissions.size >= MAX_TRACKED_CLIENTS) {
    for (const [key, timestamps] of submissions) {
      if (!timestamps.some((timestamp) => now - timestamp < WINDOW_MS)) submissions.delete(key);
    }
    if (!submissions.has(client) && submissions.size >= MAX_TRACKED_CLIENTS) return true;
  }

  const recent = (submissions.get(client) || []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  recent.push(now);
  submissions.set(client, recent);
  return false;
};

export async function POST(request) {
  if (!allowedOrigin(request)) {
    return json({ ok: false, message: 'This request could not be verified.' }, 403);
  }

  if (rateLimited(request)) {
    return json({ ok: false, message: 'Too many attempts. Please wait before trying again.' }, 429, {
      'Retry-After': String(WINDOW_MS / 1000),
    });
  }

  const contentType = request.headers.get('content-type') || '';
  if (contentType.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ ok: false, message: 'The request format was not accepted.' }, 415);
  }

  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return json({ ok: false, message: 'The request was too large.' }, 413);
  }

  let body;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return json({ ok: false, message: 'The request was too large.' }, 413);
    }
    body = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, message: 'The request could not be read.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, message: 'The request could not be read.' }, 400);
  }
  const privacy = body.topic === 'privacy';
  if (privacy && ['name', 'company', 'termsVersion'].some(key => Object.hasOwn(body, key))) {
    return json({ ok: false, message: 'Use just your email address and message for a privacy request.' }, 400);
  }
  const name = cleanLine(body.name, 100);
  const email = cleanLine(body.email, 254).toLowerCase();
  const company = cleanLine(body.company, 160);
  const challenge = clean(body.challenge, 3000);
  const website = cleanLine(body.website, 200);
  const startedAt = Number(body.startedAt);
  const elapsed = Date.now() - startedAt;

  if (website) {
    return json({ ok: true, message: 'Thank you. Your inquiry has been received.' });
  }

  if (!Number.isFinite(startedAt) || elapsed < 2500 || elapsed > 2 * 60 * 60 * 1000) {
    return json({ ok: false, message: 'Check the form and try again. If this page has been open for over two hours, reload it first.' }, 422);
  }

  const fields = {};
  if (!privacy && body.termsVersion !== TERMS_VERSION) {
    fields.termsVersion = body.termsVersion
      ? 'The terms have changed. Reload this page and review the latest version.'
      : 'Agree to the Terms of Service before sending an inquiry.';
  }
  if (!privacy && name.length < 2) fields.name = 'Enter your name.';
  else if (typeof body.name === 'string' && body.name.length > 100) fields.name = 'Keep your name under 100 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Enter a valid email address.';
  else if (typeof body.email === 'string' && body.email.length > 254) fields.email = 'Keep your email under 254 characters.';
  if (!privacy && company.length < 2) fields.company = 'Enter your company name.';
  else if (typeof body.company === 'string' && body.company.length > 160) fields.company = 'Keep your company name under 160 characters.';
  if (privacy && !challenge) fields.challenge = 'Enter your request.';
  else if (!privacy && challenge.length < 30) fields.challenge = 'Describe the operational challenge in at least 30 characters.';
  else if (typeof body.challenge === 'string' && body.challenge.length > 3000) fields.challenge = 'Keep the description under 3,000 characters.';

  if (Object.keys(fields).length) {
    return json({ ok: false, message: 'Review the highlighted fields.', fields }, 422);
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;

  if (!contactEnabled()) {
    return json({
      ok: false,
      code: 'CONTACT_NOT_CONFIGURED',
      message: 'The contact service is not configured yet. Please try again later.',
    }, 503);
  }

  const safe = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    company: escapeHtml(company),
    challenge: escapeHtml(challenge).replace(/\n/g, '<br>'),
  };

  // Record the displayed version and server receipt time with the inquiry.
  // Privacy requests are handled independently of contractual assent.
  const receipt = `Website terms accepted · version ${TERMS_VERSION} · received ${new Date().toISOString()}`;
  const content = privacy ? {
    subject: 'Privacy request — Delaro Systems',
    text: `Privacy request\n\nEmail: ${email}\n\n${challenge}`,
    html: `<h1>Privacy request</h1><p>Email: ${safe.email}</p><p>${safe.challenge}</p>`,
  } : {
    subject: `Operational inquiry — ${company}`,
    text: `New Delaro Systems inquiry\n\nName: ${name}\nWork email: ${email}\nCompany: ${company}\n\nOperational challenge:\n${challenge}\n\n${receipt}`,
    html: `<h1>New Delaro Systems inquiry</h1><p><strong>Name:</strong> ${safe.name}</p><p><strong>Work email:</strong> ${safe.email}</p><p><strong>Company:</strong> ${safe.company}</p><p><strong>Operational challenge:</strong><br>${safe.challenge}</p><p>${receipt}</p>`,
  };

  let response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        ...content,
      }),
    });
  } catch {
    console.error('Contact delivery failed because the provider could not be reached.');
    return json({ ok: false, message: 'Your message could not be delivered. Please try again.' }, 502);
  }

  const accepted = response.ok && await response.json().catch(() => null);
  if (typeof accepted?.id !== 'string' || !accepted.id.trim()) {
    console.error('Contact delivery was not confirmed.', response.status);
    return json({ ok: false, message: 'Your message could not be delivered. Please try again.' }, 502);
  }

  return json({ ok: true, message: 'Thank you. Your message has been submitted for delivery.' }, 201);
}

export function GET() {
  return json({ ok: false, message: 'Method not allowed.' }, 405, { Allow: 'POST' });
}

import crypto from 'crypto';

// Sign in with Apple. Needs APPLE_CLIENT_ID (Services ID), APPLE_TEAM_ID, APPLE_KEY_ID,
// APPLE_PRIVATE_KEY (.p8 contents). Apple wants a short-lived ES256 JWT as the client secret.
export const appleReady = () => !!(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY);

function b64u(x) { return Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url'); }

export function appleClientSecret() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u({ alg: 'ES256', kid: process.env.APPLE_KEY_ID });
  const body = b64u({ iss: process.env.APPLE_TEAM_ID, iat: now, exp: now + 3000, aud: 'https://appleid.apple.com', sub: process.env.APPLE_CLIENT_ID });
  const key = process.env.APPLE_PRIVATE_KEY.replace(/\\n/g, '\n');
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}

export function appleAuthUrl(redirect, state) {
  const u = new URL('https://appleid.apple.com/auth/authorize');
  u.search = new URLSearchParams({ client_id: process.env.APPLE_CLIENT_ID, redirect_uri: redirect, response_type: 'code', scope: 'email', response_mode: 'form_post', state }).toString();
  return u.toString();
}

export async function appleEmail(code, redirect) {
  const tok = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.APPLE_CLIENT_ID, client_secret: appleClientSecret(), code, grant_type: 'authorization_code', redirect_uri: redirect }),
  }).then((r) => r.json());
  if (!tok.id_token) return null;
  const info = JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString());
  if (info.aud !== process.env.APPLE_CLIENT_ID || !info.email) return null;
  if (info.email_verified === false || info.email_verified === 'false') return null;
  return String(info.email).toLowerCase();
}

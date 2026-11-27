import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const profile = { id: 'local-office-demo', role: 'DIRECTOR', email: 'direktur@example.test',
  name: 'Direktur Demo', referralCode: '', isEmailVerified: true };

export function demoLogin(verifier: string) {
  if (!/^[a-f0-9]{64}$/.test(verifier)) throw Error('E_DEMO_VERIFIER');
  const digest = Buffer.from(verifier, 'hex');
  let activeToken = '';
  let expires = 0;
  const hostOk = (request: IncomingMessage) => request.headers.host === '127.0.0.1:5173' &&
    (!request.headers.origin || request.headers.origin === 'http://127.0.0.1:5173');
  const authorized = (request: IncomingMessage) => hostOk(request) && Boolean(activeToken) && expires > Date.now() &&
    request.headers.authorization === 'Bearer ' + activeToken;
  const handler = async (request: IncomingMessage, response: ServerResponse) => {
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(body));
    };
    if (request.headers.host !== '127.0.0.1:5173' ||
        (request.headers.origin && request.headers.origin !== 'http://127.0.0.1:5173')) {
      return send(403, { message: 'Akses lokal diperlukan.' });
    }
    if (request.url === '/api/v1/auth/me' && request.method === 'GET') {
      if (!activeToken || expires <= Date.now() || request.headers.authorization !== 'Bearer ' + activeToken) {
        return send(401, { message: 'Silakan masuk kembali.' });
      }
      return send(200, { data: { profile } });
    }
    if (request.url !== '/api/v1/auth/login' || request.method !== 'POST') {
      return send(405, { message: 'Metode tidak tersedia.' });
    }
    if (!request.headers['content-type']?.startsWith('application/json')) return send(415, {});
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 4096) return send(413, {});
        chunks.push(Buffer.from(chunk));
      }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (body?.email !== profile.email || typeof body.password !== 'string' ||
          !timingSafeEqual(createHash('sha256').update(body.password).digest(), digest)) {
        return send(401, { message: 'Email atau password salah.' });
      }
      activeToken = randomBytes(32).toString('base64url');
      expires = Date.now() + 60 * 60 * 1000;
      return send(200, { data: { user: profile, accessToken: activeToken, refreshToken: '', officeDemo: true } });
    } catch { return send(400, { message: 'Permintaan tidak valid.' }); }
  };
  return Object.assign(handler, { authorized });
}

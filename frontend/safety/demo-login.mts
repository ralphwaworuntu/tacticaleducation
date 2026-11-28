import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DemoRole } from './demo-data.mts';

// Autentikasi MOCK lokal (SIMULASI). Bukan autentikasi produksi: hanya untuk mencoba portal pada mesin ini.
// Password tidak ada di repo; hanya digest SHA-256 dari environment proses server dev (TAI_DEMO_ACCOUNTS).
type Profile = {
  id: string; role: DemoRole; email: string; name: string; referralCode: string; isEmailVerified: boolean;
  memberArea?: { slug: string } | null;
  membership?: { isActive: boolean; packageName: string; allowTryout: boolean; allowPractice: boolean; allowCermat: boolean };
};

export const DEMO_PROFILES: Record<DemoRole, Profile> = {
  DIRECTOR: { id: 'local-office-demo', role: 'DIRECTOR', email: 'direktur@example.test', name: 'Direktur Demo', referralCode: '', isEmailVerified: true },
  TUTOR: { id: 'local-tutor-demo', role: 'TUTOR', email: 'tutor@example.test', name: 'Tutor Demo', referralCode: '', isEmailVerified: true },
  MEMBER: { id: 'local-member-demo', role: 'MEMBER', email: 'siswa@example.test', name: 'Siswa Demo', referralCode: 'DEMO-SIMULASI', isEmailVerified: true, memberArea: { slug: 'siswa-demo' }, membership: { isActive: true, packageName: 'Paket Contoh Premium', allowTryout: true, allowPractice: true, allowCermat: true } },
  ADMIN: { id: 'local-admin-demo', role: 'ADMIN', email: 'admin@example.test', name: 'Admin Demo', referralCode: '', isEmailVerified: true, memberArea: { slug: 'admin-demo' } },
};

const TTL_MS = 60 * 60 * 1000;
const MAX_SESSIONS = 32;

export type DemoSession = { role: DemoRole; profile: Profile };

export function demoLogin(verifiers: Partial<Record<DemoRole, string>>) {
  const digests = new Map<DemoRole, Buffer>();
  for (const [role, verifier] of Object.entries(verifiers) as Array<[DemoRole, string]>) {
    if (!(role in DEMO_PROFILES) || !/^[a-f0-9]{64}$/.test(verifier)) throw Error('E_DEMO_VERIFIER');
    digests.set(role, Buffer.from(verifier, 'hex'));
  }
  if (digests.size === 0) throw Error('E_DEMO_VERIFIER');

  const sessions = new Map<string, { role: DemoRole; expires: number }>();
  const prune = () => {
    const now = Date.now();
    for (const [token, item] of sessions) if (item.expires <= now) sessions.delete(token);
    while (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value as string);
  };
  const hostOk = (request: IncomingMessage) => request.headers.host === '127.0.0.1:5173' &&
    (!request.headers.origin || request.headers.origin === 'http://127.0.0.1:5173');

  /** Sesi dari header Authorization; undefined bila tidak valid/kedaluwarsa. */
  const session = (request: IncomingMessage): DemoSession | undefined => {
    if (!hostOk(request)) return undefined;
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) return undefined;
    const found = sessions.get(header.slice(7));
    if (!found || found.expires <= Date.now()) return undefined;
    return { role: found.role, profile: DEMO_PROFILES[found.role] };
  };

  const handler = async (request: IncomingMessage, response: ServerResponse) => {
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(body));
    };
    if (!hostOk(request)) return send(403, { message: 'Akses lokal diperlukan.' });
    if (request.url === '/api/v1/auth/me' && request.method === 'GET') {
      const current = session(request);
      return current ? send(200, { data: { profile: current.profile } }) : send(401, { message: 'Silakan masuk kembali.' });
    }
    if (request.url !== '/api/v1/auth/login' || request.method !== 'POST') return send(405, { message: 'Metode tidak tersedia.' });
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
      const role = (Object.keys(DEMO_PROFILES) as DemoRole[]).find(item => DEMO_PROFILES[item].email === body?.email && digests.has(item));
      const supplied = createHash('sha256').update(typeof body?.password === 'string' ? body.password : '').digest();
      const matches = role !== undefined && typeof body.password === 'string' && timingSafeEqual(supplied, digests.get(role)!);
      if (!matches || !role) return send(401, { message: 'Email atau password salah.' });
      prune();
      const token = randomBytes(32).toString('base64url');
      sessions.set(token, { role, expires: Date.now() + TTL_MS });
      return send(200, { data: { user: DEMO_PROFILES[role], accessToken: token, refreshToken: '', officeDemo: true } });
    } catch { return send(400, { message: 'Permintaan tidak valid.' }); }
  };
  return Object.assign(handler, { session });
}

import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { demoLogin } from './demo-login.mts';
import { demoData, type DemoRole } from './demo-data.mts';
import { canCallApi } from '../src/lib/roles.ts';
import type { HomeContent } from '../src/types/content';

const contact = { email: '', whatsappPrimary: '', whatsappConsult: '', companyAddress: '' };
const packages = [{
  id: 'demo-latihan', slug: 'demo-latihan', name: 'Latihan mandiri', category: 'Demo',
  price: 0, durationDays: 7, description: 'Paket contoh untuk menjelajahi katalog lokal.',
}];
const home: HomeContent = {
  hero: {
    title: 'Tactical Edukasi', subtitle: 'Jelajahi profil dan program belajar Tactical Edukasi dengan data contoh lokal.',
    ctaPrimary: { label: 'Profil lembaga', href: '/profil' },
    ctaSecondary: { label: 'Lihat paket belajar', href: '/paket-bimbel' },
    imageUrl: '/Logo_tactical.png', slides: [],
  },
  stats: [{ label: 'Paket contoh', value: packages.length }],
  reasons: ['Latihan mandiri', 'Materi terstruktur'], packages, testimonials: [], videos: [], contact,
};
const pages = new Map<string, unknown>([
  ['home', home], ['packages', packages], ['contact-info', contact],
  ['gallery', { alumni: [], activities: [] }], ['testimonials', []],
  ['profile', { title: 'Tactical Edukasi', body: 'Lingkungan demonstrasi lokal untuk program belajar dan latihan.',
    highlights: ['Belajar', 'Berlatih', 'Bertumbuh'] }],
]);

/** Akun demo dari environment proses (hanya digest SHA-256); TAI_DEMO_PASSWORD_SHA256 lama = akun Direktur. */
function demoVerifiers(): Partial<Record<DemoRole, string>> {
  const verifiers: Partial<Record<DemoRole, string>> = {};
  if (process.env.TAI_DEMO_PASSWORD_SHA256) verifiers.DIRECTOR = process.env.TAI_DEMO_PASSWORD_SHA256;
  if (process.env.TAI_DEMO_ACCOUNTS) Object.assign(verifiers, JSON.parse(process.env.TAI_DEMO_ACCOUNTS));
  return verifiers;
}

/** Rute data area siswa hanya untuk MEMBER; selebihnya mengikuti kebijakan peran (canCallApi). */
const MEMBER_ONLY = /^\/(dashboard|exams|ujian|materials|commerce|referrals)(\/|$)/;
const PUBLIC_API = /^\/(landing|contact|live|auth)(\/|$)/;

export function publicDemo(): Plugin {
  return {
    name: 'tai-public-demo', apply: 'serve',
    configureServer(server) {
      const verifiers = demoVerifiers();
      const login = Object.keys(verifiers).length > 0 ? demoLogin(verifiers) : undefined;
      const backendFile = (name: string) => fileURLToPath(new URL(`../../backend/src/modules/${name}`, import.meta.url));
      const json = (response: import('node:http').ServerResponse, status: number, body: unknown) => {
        response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        response.end(JSON.stringify(body));
      };
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://127.0.0.1:5173');
        const path = url.pathname;
        if (login && (path === '/api/v1/auth/login' || path === '/api/v1/auth/me')) {
          void login(request, response).catch(next);
          return;
        }
        const apiPath = path.startsWith('/api/v1/') ? path.slice('/api/v1'.length) : undefined;
        if (login && apiPath && !PUBLIC_API.test(apiPath)) {
          void (async () => {
            const current = login.session(request);
            if (!current) return json(response, 401, { message: 'Silakan masuk kembali.' });
            // Otorisasi di sisi server (bukan sekadar menu): peran, awalan API, dan area siswa.
            if (!canCallApi(current.role, apiPath) || (MEMBER_ONLY.test(apiPath) && current.role !== 'MEMBER')) {
              return json(response, 403, { message: 'Forbidden' });
            }
            if (request.method === 'GET' && /^\/director\/(menus|office\/snapshot)$/.test(apiPath)) {
              // Data berasal dari katalog backend (MOCK/sintetis).
              const catalog = await server.ssrLoadModule(backendFile('director/director.catalog.ts'));
              const data = apiPath.endsWith('/menus')
                ? { groups: catalog.MENU_GROUPS, menus: catalog.DIRECTOR_MENUS }
                : catalog.buildSimulatedSnapshot();
              return json(response, 200, { data });
            }
            const [live, tutor] = await Promise.all([
              server.ssrLoadModule(backendFile('live-quiz/live.settings.ts')),
              server.ssrLoadModule(backendFile('tutor/tutor.catalog.ts')),
            ]);
            const result = demoData({
              method: request.method ?? 'GET', path: apiPath, query: url.searchParams, role: current.role, userId: current.profile.id,
              backend: { liveDefaults: live.DEFAULT_QUIZ_SETTINGS, tutorPortal: tutor.buildTutorPortal() },
            });
            return json(response, result.status, result.body);
          })().catch(next);
          return;
        }
        if (!/^\/(api|uploads|socket\.io)(\/|$)/.test(path)) return next();
        const key = path.match(/^\/api\/v1\/landing\/([a-z-]+)$/)?.[1];
        const available = request.method === 'GET' && key !== undefined && pages.has(key);
        response.writeHead(available ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        response.end(JSON.stringify(available ? { data: pages.get(key!) } : { message: 'Fungsi ini memerlukan backend lokal aktif.' }));
      });
    },
  };
}
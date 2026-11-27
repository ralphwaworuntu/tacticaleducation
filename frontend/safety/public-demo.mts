import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { demoLogin } from './demo-login.mts';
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

export function publicDemo(): Plugin {
  return {
    name: 'tai-public-demo', apply: 'serve',
    configureServer(server) {
      const verifier = process.env.TAI_DEMO_PASSWORD_SHA256;
      const login = verifier ? demoLogin(verifier) : undefined;
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0] ?? '';
        if (login && (path === '/api/v1/auth/login' || path === '/api/v1/auth/me')) {
          void login(request, response).catch(next);
          return;
        }
        if (login && request.method === 'GET' && /^\/api\/v1\/director\/(menus|office\/snapshot)$/.test(path)) {
          // Rute Direktur hanya untuk sesi demo yang sudah login; data berasal dari katalog backend (MOCK/sintetis).
          void (async () => {
            if (!login.authorized(request)) {
              response.writeHead(401, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
              return response.end(JSON.stringify({ message: 'Silakan masuk kembali.' }));
            }
            const catalog = await server.ssrLoadModule(fileURLToPath(new URL('../../backend/src/modules/director/director.catalog.ts', import.meta.url)));
            const data = path.endsWith('/menus')
              ? { groups: catalog.MENU_GROUPS, menus: catalog.DIRECTOR_MENUS }
              : catalog.buildSimulatedSnapshot();
            response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            response.end(JSON.stringify({ data }));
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

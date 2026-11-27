import type { Plugin } from 'vite';
import type { HomeContent } from '../src/types/content';

const contact = { email: '', whatsappPrimary: '', whatsappConsult: '', companyAddress: '' };
const packages = [{
  id: 'demo-latihan', slug: 'demo-latihan', name: 'Latihan mandiri', category: 'Demo',
  price: 0, durationDays: 7, description: 'Paket contoh untuk menjelajahi katalog lokal.',
}];
const home: HomeContent = {
  hero: {
    title: 'Tactical Edukasi', subtitle: 'Demo lokal dengan data contoh. Jelajahi program belajar dan ruang kerja tim AI.',
    ctaPrimary: { label: 'Jelajahi Virtual AI Office', href: '/demo/kantor-ai' },
    ctaSecondary: { label: 'Lihat paket belajar', href: '/paket-bimbel' },
    imageUrl: '/Logo_tactical.png', slides: [],
  },
  stats: [{ label: 'Lantai kantor', value: 5 }, { label: 'Personel AI', value: 13 }],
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
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0] ?? '';
        if (!/^\/(api|uploads|socket\.io)(\/|$)/.test(path)) return next();
        const key = path.match(/^\/api\/v1\/landing\/([a-z-]+)$/)?.[1];
        const available = request.method === 'GET' && key !== undefined && pages.has(key);
        response.writeHead(available ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        response.end(JSON.stringify(available ? { data: pages.get(key!) } : { message: 'Fungsi ini memerlukan backend lokal aktif.' }));
      });
    },
  };
}

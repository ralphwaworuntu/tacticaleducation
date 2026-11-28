// Data contoh (SIMULASI) untuk server demo lokal. Seluruhnya fiktif: tidak ada data siswa, pengguna, transaksi
// atau rekening nyata, dan tidak disalin dari tangkapan layar website existing. Nilai dibuat deterministik
// agar tampilan stabil. Berkas ini hanya dimuat oleh plugin Vite mode serve (tai-public-demo).
import os from 'node:os';

export type DemoRole = 'DIRECTOR' | 'TUTOR' | 'MEMBER' | 'ADMIN';
export type DemoResult = { status: number; body: unknown };
export type DemoContext = {
  method: string; path: string; query: URLSearchParams; role: DemoRole; userId: string;
  backend: { liveDefaults: unknown; tutorPortal: unknown };
};

const DAY = 86_400_000;
const NOW = () => Date.now();
const ago = (days: number, hours = 0) => new Date(NOW() - days * DAY - hours * 3_600_000).toISOString();
const ahead = (days: number) => new Date(NOW() + days * DAY).toISOString();
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const LABELS = ['A', 'B', 'C', 'D', 'E'];
const question = (id: string, order: number, prompt: string, correct: number) => ({
  id, prompt, order, multipleCorrect: false, explanation: 'Pembahasan contoh (SIMULASI).', imageUrl: null,
  options: LABELS.map((label, index) => ({ id: `${id}-o${index}`, label: `Pilihan ${label}`, isCorrect: index === correct })),
});
const questions = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => question(`${prefix}-q${i + 1}`, i + 1, `Soal contoh ${i + 1} (SIMULASI)`, i % 5));

/* ---------------------------------------------------------------- konten bersama */
const materials = [
  { id: 'mat-1', title: 'Modul Kecermatan Dasar (contoh)', category: 'Kecermatan', type: 'PDF', description: 'Ringkasan teknik kecermatan.', fileUrl: '#simulasi', createdAt: ago(20) },
  { id: 'mat-2', title: 'Video Strategi Numerik (contoh)', category: 'Numerik', type: 'VIDEO', description: 'Video pembahasan contoh.', fileUrl: '#simulasi', createdAt: ago(14) },
  { id: 'mat-3', title: 'Rangkuman Verbal (contoh)', category: 'Verbal', type: 'PDF', description: 'Rangkuman materi verbal.', fileUrl: '#simulasi', createdAt: ago(9) },
  { id: 'mat-4', title: 'Tautan Latihan Mandiri (contoh)', category: 'Umum', type: 'LINK', description: 'Tautan contoh.', fileUrl: '#simulasi', createdAt: ago(3) },
];

const packages = [
  { id: 'pkg-1', name: 'Paket Contoh Dasar', slug: 'paket-contoh-dasar', category: 'Kecermatan', tagline: 'Mulai berlatih', description: 'Paket contoh untuk mencoba alur membership (SIMULASI).', price: 150000, durationDays: 30, badgeLabel: null, tryoutQuota: 5, moduleQuota: 5, allowTryout: true, allowPractice: true, allowCermat: true, features: ['5 tryout', '5 modul', 'Tes kecermatan'], materialIds: ['mat-1', 'mat-3'], materialCount: 2 },
  { id: 'pkg-2', name: 'Paket Contoh Premium', slug: 'paket-contoh-premium', category: 'Akademik', tagline: 'Paling lengkap', description: 'Paket contoh dengan seluruh materi (SIMULASI).', price: 350000, durationDays: 90, badgeLabel: 'Populer', tryoutQuota: 20, moduleQuota: 20, allowTryout: true, allowPractice: true, allowCermat: true, features: ['20 tryout', 'Seluruh modul', 'Live Quiz'], materialIds: ['mat-1', 'mat-2', 'mat-3', 'mat-4'], materialCount: 4 },
];
const addons = [{ id: 'add-1', name: 'Tambahan Tryout Contoh', slug: 'tambahan-tryout-contoh', description: 'Kuota tryout tambahan (SIMULASI).', price: 50000, tryoutBonus: 3, moduleBonus: 0, materialIds: [] }];
const payment = { bankName: 'Bank Contoh (SIMULASI)', accountNumber: '0000-0000-0000', accountHolder: 'Tactical Edukasi (contoh)' };

const memberTx = (n: number, status: 'PENDING' | 'PAID' | 'REJECTED', daysAgo: number) => ({
  id: `tx-${n}`, code: `TX-DEMO-${String(n).padStart(3, '0')}`, type: 'MEMBERSHIP', amount: n % 2 ? 350000 : 150000,
  method: 'Transfer Bank (contoh)', status, createdAt: ago(daysAgo), proofUrl: null, description: 'Transaksi contoh (SIMULASI).',
  activatedAt: status === 'PAID' ? ago(daysAgo) : null, expiresAt: status === 'PAID' ? ahead(60) : null,
  package: { name: n % 2 ? 'Paket Contoh Premium' : 'Paket Contoh Dasar', category: n % 2 ? 'Akademik' : 'Kecermatan' }, addon: null,
});
const MEMBER_TX = [memberTx(1, 'PAID', 12), memberTx(2, 'PENDING', 1)];
const ADMIN_TX = [
  ...[memberTx(1, 'PAID', 12), memberTx(2, 'PENDING', 1), memberTx(3, 'PAID', 25), memberTx(4, 'REJECTED', 30), memberTx(5, 'PAID', 40)]
    .map((tx, i) => ({ ...tx, user: { name: i === 0 || i === 1 ? 'Siswa Demo' : `Siswa Contoh ${i}`, email: i === 0 || i === 1 ? 'siswa@example.test' : `siswa${i}@example.test` } })),
];

const tryoutCategories = [
  { id: 'tc-1', name: 'Kecermatan Contoh', slug: 'kecermatan-contoh', thumbnail: null, _count: { subCategories: 1 } },
  { id: 'tc-2', name: 'Akademik Contoh', slug: 'akademik-contoh', thumbnail: null, _count: { subCategories: 1 } },
];
const tryoutSubs = [
  { id: 'ts-1', name: 'Paket Kecermatan', slug: 'paket-kecermatan', imageUrl: null, category: { id: 'tc-1', name: 'Kecermatan Contoh' }, _count: { tryouts: 2 } },
  { id: 'ts-2', name: 'Paket Akademik', slug: 'paket-akademik', imageUrl: null, category: { id: 'tc-2', name: 'Akademik Contoh' }, _count: { tryouts: 2 } },
];
const tryoutRows = [
  ['tr-1', 'Tryout Kecermatan 1', 'ts-1', 'tc-1', 1], ['tr-2', 'Tryout Kecermatan 2', 'ts-1', 'tc-1', 2],
  ['tr-3', 'Tryout Akademik 1', 'ts-2', 'tc-2', 1], ['tr-4', 'Tryout Akademik 2', 'ts-2', 'tc-2', 2],
] as const;
const adminTryouts = tryoutRows.map(([id, name, subId, catId, order]) => {
  const sub = tryoutSubs.find(item => item.id === subId)!;
  const cat = tryoutCategories.find(item => item.id === catId)!;
  return {
    id, name, slug: slug(name), summary: 'Tryout contoh (SIMULASI).', description: 'Deskripsi contoh.', coverImageUrl: null,
    durationMinutes: 60, totalQuestions: 5, isPublished: true, isFree: order === 1, freeForNewMembers: false, freePackageIds: null,
    sessionOrder: order, openAt: null, closeAt: null,
    subCategory: { id: sub.id, name: sub.name, slug: sub.slug, imageUrl: null, category: { id: cat.id, name: cat.name, slug: cat.slug, thumbnail: null } },
    questions: questions(id, 5),
  };
});
const memberTryouts = adminTryouts.map(({ questions: _ignored, isPublished: _published, ...rest }) => rest);

const practiceTree = [{
  id: 'pc-1', name: 'Latihan Numerik Contoh', slug: 'latihan-numerik-contoh', imageUrl: null,
  subCategories: [{
    id: 'ps-1', name: 'Hitung Cepat', slug: 'hitung-cepat', imageUrl: null,
    subSubs: [{
      id: 'pss-1', name: 'Penjumlahan', slug: 'penjumlahan', imageUrl: null,
      sets: [
        { id: 'set-1', title: 'Set Penjumlahan 1', slug: 'set-penjumlahan-1', level: 'Dasar', description: 'Set latihan contoh (SIMULASI).', coverImageUrl: null, durationMinutes: 20, totalQuestions: 5, isFree: true, openAt: null, closeAt: null },
        { id: 'set-2', title: 'Set Penjumlahan 2', slug: 'set-penjumlahan-2', level: 'Menengah', description: 'Set latihan contoh (SIMULASI).', coverImageUrl: null, durationMinutes: 25, totalQuestions: 5, isFree: false, openAt: null, closeAt: null },
      ],
    }],
  }],
}];
const adminPracticeSets = practiceTree[0].subCategories[0].subSubs[0].sets.map(set => ({
  ...set, questions: questions(set.id, 5),
  subSubCategory: { id: 'pss-1', name: 'Penjumlahan', subCategory: { id: 'ps-1', name: 'Hitung Cepat', category: { id: 'pc-1', name: 'Latihan Numerik Contoh' } } },
}));

const announcements = [
  { id: 'an-1', title: 'Selamat datang di lingkungan SIMULASI', body: 'Seluruh data pada lingkungan ini fiktif dan hanya untuk mencoba alur portal.', publishedAt: ago(2), imageUrl: null, targetAll: true, targetPackageIds: [] },
  { id: 'an-2', title: 'Jadwal tryout mingguan (contoh)', body: 'Tryout mingguan contoh dibuka setiap akhir pekan.', publishedAt: ago(6), imageUrl: null, targetAll: true, targetPackageIds: [] },
];
const faqs = [
  { id: 'fq-1', question: 'Apakah ini data sungguhan?', answer: 'Bukan. Ini data contoh (SIMULASI) untuk pengembangan lokal.', order: 1 },
  { id: 'fq-2', question: 'Bagaimana cara mencoba tryout?', answer: 'Buka menu Tryout, pilih kategori, lalu mulai.', order: 2 },
];
const news = [
  { id: 'nw-1', title: 'Berita contoh pertama', slug: 'berita-contoh-pertama', excerpt: 'Ringkasan berita contoh.', content: 'Isi berita contoh (SIMULASI).', coverUrl: undefined, published: ago(4), kind: 'NEWS' },
  { id: 'nw-2', title: 'Wawasan belajar contoh', slug: 'wawasan-belajar-contoh', excerpt: 'Ringkasan wawasan contoh.', content: 'Isi wawasan contoh (SIMULASI).', coverUrl: undefined, published: ago(8), kind: 'INSIGHT' },
];
const landingOverview = {
  stats: [{ id: 'st-1', label: 'Paket contoh', value: 2 }], testimonials: [], gallery: [], videos: [], announcements, faqs, news,
};

const siswa = (i: number) => ({
  id: `usr-s${i}`, name: `Siswa Contoh ${i}`, email: `siswa${i}@example.test`, phone: null, role: 'MEMBER', isActive: i % 5 !== 0,
  createdAt: ago(10 + i * 3), memberArea: { slug: `siswa-contoh-${i}` },
});
const USERS = [
  { id: 'local-office-demo', name: 'Direktur Demo', email: 'direktur@example.test', phone: null, role: 'DIRECTOR', isActive: true, createdAt: ago(90), memberArea: null },
  { id: 'local-admin-demo', name: 'Admin Demo', email: 'admin@example.test', phone: null, role: 'ADMIN', isActive: true, createdAt: ago(80), memberArea: { slug: 'admin-demo' } },
  { id: 'local-tutor-demo', name: 'Tutor Demo', email: 'tutor@example.test', phone: null, role: 'TUTOR', isActive: true, createdAt: ago(70), memberArea: null },
  { id: 'local-member-demo', name: 'Siswa Demo', email: 'siswa@example.test', phone: null, role: 'MEMBER', isActive: true, createdAt: ago(30), memberArea: { slug: 'siswa-demo' } },
  ...Array.from({ length: 8 }, (_, i) => siswa(i + 1)),
];
const members = USERS.filter(user => user.role === 'MEMBER');
const activity = members.map((user, i) => ({
  id: user.id, name: user.name, email: user.email, joinedAt: user.createdAt,
  membership: i % 3 === 2 ? null : { packageName: i % 2 ? 'Paket Contoh Premium' : 'Paket Contoh Dasar', activatedAt: ago(12), expiresAt: ahead(60) },
  latestTryout: { score: 60 + ((i * 7) % 35), createdAt: ago(2 + i), },
  latestPractice: { score: 55 + ((i * 9) % 40), createdAt: ago(1 + i) },
  latestCermat: { correctCount: 40 + i, correct: 40 + i, totalQuestions: 60, total: 60, createdAt: ago(3 + i) },
}));

const liveQuizzes = [
  { id: 'lq-1', title: 'Kuis Penguatan Numerik (contoh)', description: 'Kuis contoh SIMULASI.', subject: 'Numerik', category: 'Latihan', questionCount: 5, sessionCount: 1, createdAt: ago(10), updatedAt: ago(5) },
  { id: 'lq-2', title: 'Kuis Verbal Cepat (contoh)', description: 'Kuis contoh SIMULASI.', subject: 'Verbal', category: 'Latihan', questionCount: 4, sessionCount: 0, createdAt: ago(7), updatedAt: ago(7) },
];
const liveSessions = [
  { id: 'ls-1', title: 'Kuis Penguatan Numerik (contoh)', status: 'ENDED', pin: null, hostName: 'Tutor Demo', playerCount: 8, totalQuestions: 5, createdAt: ago(5), endedAt: ago(5, -1) },
];

const calcTree = [{
  category: { slug: 'kebugaran', label: 'Kebugaran (contoh)' }, order: 1, sections: [],
  calculators: [{ id: 'calc-1', title: 'Kalkulator Contoh', slug: 'kalkulator-contoh', description: 'Kalkulator contoh SIMULASI.', order: 1 }],
}];

const calcDetail = {
  id: 'calc-1', title: 'Kalkulator Contoh', slug: 'kalkulator-contoh', description: 'Kalkulator contoh SIMULASI.',
  category: 'kebugaran', categoryLabel: 'Kebugaran (contoh)', section: null, sectionLabel: null, order: 1, sectionOrder: 0,
  config: {
    formula: 'weighted', resultLabel: 'Nilai Akhir', resultSuffix: '',
    inputs: [{ key: 'lari', label: 'Lari (contoh)', type: 'number', unit: 'm', placeholder: '0' }, { key: 'pushup', label: 'Push-up (contoh)', type: 'number', unit: 'kali', placeholder: '0' }],
    groups: [{ key: 'jasmani', label: 'Jasmani', weight: 100, inputs: ['lari', 'pushup'], aggregator: 'average' }],
    thresholds: [],
  },
};

const ok = (data: unknown): DemoResult => ({ status: 200, body: { status: 'success', data } });
const notFound = (): DemoResult => ({ status: 404, body: { message: 'Data contoh untuk fungsi ini belum disediakan pada mode SIMULASI.' } });

const spark = (n: number) => Array.from({ length: n }, (_, i) => ({ label: ago(n - 1 - i).slice(5, 10), value: 5 + ((i * 7) % 11) }));

const tryoutHistory = [
  { id: 'rs-1', score: 78, startedAt: ago(3), completedAt: ago(3), tryout: { id: 'tr-1', name: 'Tryout Kecermatan 1', slug: 'tryout-kecermatan-1', sessionOrder: 1, subCategory: { id: 'ts-1', name: 'Paket Kecermatan', category: { id: 'tc-1', name: 'Kecermatan Contoh' } } } },
];
const practiceHistory = [
  { id: 'pr-1', score: 84, startedAt: ago(2), completedAt: ago(2), set: { id: 'set-1', title: 'Set Penjumlahan 1', slug: 'set-penjumlahan-1', subSubCategory: { id: 'pss-1', name: 'Penjumlahan', subCategory: { id: 'ps-1', name: 'Hitung Cepat', category: { id: 'pc-1', name: 'Latihan Numerik Contoh' } } } } },
];

type Route = [string, RegExp, (ctx: DemoContext, match: RegExpMatchArray) => DemoResult];

const routes: Route[] = [
  /* ------------------------------------------------------------- siswa (Member Area) */
  ['GET', /^\/dashboard\/overview$/, () => ok({
    transactions: MEMBER_TX, announcements, slides: [], summary: { tryouts: 1, materials: materials.length, pendingPayments: 1 },
    tryoutResults: tryoutHistory.map(item => ({ id: item.id, score: item.score, startedAt: item.startedAt, tryout: { name: item.tryout.name, subCategory: { name: item.tryout.subCategory.name, category: { name: item.tryout.subCategory.category.name } } } })),
  })],
  ['GET', /^\/dashboard\/announcements$/, () => ok(announcements)],
  ['GET', /^\/dashboard\/faq$/, () => ok(faqs)],
  ['GET', /^\/dashboard\/news$/, () => ok(news)],
  ['GET', /^\/dashboard\/member-background$/, () => ok({ enabled: false, imageUrl: null })],
  ['GET', /^\/dashboard\/welcome-modal$/, () => ok(null)],
  ['GET', /^\/dashboard\/exam-control$/, () => ok({ enabled: true, allowed: true, targetAll: true, targetPackageIds: [], tryoutQuota: 20, examQuota: 20, tryoutsUsed: 1, examsUsed: 1, startAt: null, endAt: null })],
  ['GET', /^\/materials$/, () => ok(materials)],
  ['GET', /^\/commerce\/packages$/, () => ok(packages)],
  ['GET', /^\/commerce\/addons$/, () => ok(addons)],
  ['GET', /^\/commerce\/payment-info$/, () => ok(payment)],
  ['GET', /^\/commerce\/transactions$/, () => ok(MEMBER_TX)],
  ['GET', /^\/commerce\/membership\/status$/, () => ok({
    isActive: true, isPremium: true, expiresAt: ahead(60), packageName: 'Paket Contoh Premium', packageId: 'pkg-2', transactionCode: 'TX-DEMO-001',
    allowTryout: true, allowPractice: true, allowCermat: true, tryoutQuota: 20, tryoutUsed: 1, tryoutRemaining: 19, moduleQuota: 20, moduleUsed: 1, moduleRemaining: 19,
    allowedMaterialIds: materials.map(item => item.id),
  })],
  ['GET', /^\/(exams|ujian)\/tryouts$/, () => ok(memberTryouts)],
  ['GET', /^\/(exams|ujian)\/tryouts-history$/, () => ok(tryoutHistory)],
  ['GET', /^\/(exams|ujian)\/practice\/categories$/, () => ok(practiceTree)],
  ['GET', /^\/(exams|ujian)\/practice-history$/, () => ok(practiceHistory)],
  ['GET', /^\/exams\/cermat\/config$/, () => ok({ questionCount: 60, durationSeconds: 60, totalSessions: 10, breakSeconds: 5 })],
  ['GET', /^\/exams\/cermat\/history$/, () => ok([{ id: 'cs-1', mode: 'NUMBER', startedAt: ago(4), finishedAt: ago(4), averageScore: 82, totalQuestions: 600, correctCount: 492, createdAt: ago(4) }])],
  ['GET', /^\/referrals\/me$/, () => ok({ referralCode: 'DEMO-SIMULASI', link: '/auth/register?ref=DEMO-SIMULASI', total: 0, list: [] })],
  ['GET', /^\/calculators$/, () => ok(calcTree)],
  ['GET', /^\/calculators\/kalkulator-contoh$/, () => ok(calcDetail)],

  /* ------------------------------------------------------------- Website Management (ADMIN/DIRECTOR; sebagian TUTOR) */
  ['GET', /^\/admin\/overview$/, () => ok({ users: USERS.length, tryouts: adminTryouts.length, practiceSets: adminPracticeSets.length, materials: materials.length, transactions: ADMIN_TX.length, transactionAmount: ADMIN_TX.filter(tx => tx.status === 'PAID').reduce((sum, tx) => sum + tx.amount, 0), chartSeries: spark(14) })],
  ['GET', /^\/admin\/landing$/, () => ok(landingOverview)],
  ['GET', /^\/admin\/site\/hero-slides$/, () => ok([])],
  ['GET', /^\/admin\/dashboard\/slides$/, () => ok([])],
  ['GET', /^\/admin\/site\/contact-config$/, () => ok({ email: '', whatsappPrimary: '', whatsappConsult: '', companyAddress: '' })],
  ['GET', /^\/admin\/site\/member-background$/, () => ok({ enabled: false, imageUrl: null })],
  ['GET', /^\/admin\/site\/welcome-modal$/, () => ok([])],
  ['GET', /^\/admin\/site\/exam-control$/, () => ok({ enabled: true, targetAll: true, targetPackageIds: [], tryoutQuota: 20, examQuota: 20, startAt: null, endAt: null })],
  ['GET', /^\/admin\/site\/exam-block-config$/, () => ok({ practiceEnabled: true, tryoutEnabled: true, examEnabled: true, cermatEnabled: true })],
  ['GET', /^\/admin\/packages$/, () => ok(packages)],
  ['GET', /^\/admin\/addons$/, () => ok(addons)],
  ['GET', /^\/admin\/transactions$/, () => ok(ADMIN_TX)],
  ['GET', /^\/admin\/payment-setting$/, () => ok(payment)],
  ['GET', /^\/admin\/materials$/, () => ok(materials)],
  ['GET', /^\/admin\/users$/, () => ok(USERS)],
  ['GET', /^\/admin\/contacts\/messages$/, ({ query }) => {
    const items = [
      { id: 'cm-1', name: 'Pengunjung Contoh', email: 'pengunjung@example.test', phone: null, message: 'Pesan kontak contoh (SIMULASI).', status: 'NEW', createdAt: ago(1) },
      { id: 'cm-2', name: 'Orang Tua Contoh', email: 'ortu@example.test', phone: null, message: 'Menanyakan jadwal contoh (SIMULASI).', status: 'READ', createdAt: ago(3) },
    ];
    return ok({ items, total: items.length, page: Number(query.get('page') ?? 1), limit: 20, pages: 1 });
  }],
  ['GET', /^\/admin\/tryouts\/categories$/, () => ok(tryoutCategories)],
  ['GET', /^\/admin\/tryouts\/sub-categories$/, () => ok(tryoutSubs)],
  ['GET', /^\/admin\/tryouts\/psiko-config$/, () => ok({ cermatMode: 'NUMBER', questionCount: 60, durationSeconds: 60, totalSessions: 10, breakSeconds: 5 })],
  ['GET', /^\/admin\/tryouts$/, () => ok(adminTryouts)],
  ['GET', /^\/admin\/practice\/categories$/, () => ok([{ id: 'pc-1', name: 'Latihan Numerik Contoh', slug: 'latihan-numerik-contoh', imageUrl: null, _count: { subCategories: 1 } }])],
  ['GET', /^\/admin\/practice\/sub-categories$/, () => ok([{ id: 'ps-1', name: 'Hitung Cepat', slug: 'hitung-cepat', imageUrl: null, category: { id: 'pc-1', name: 'Latihan Numerik Contoh' }, _count: { subSubs: 1 } }])],
  ['GET', /^\/admin\/practice\/sub-sub-categories$/, () => ok([{ id: 'pss-1', name: 'Penjumlahan', slug: 'penjumlahan', imageUrl: null, subCategory: { id: 'ps-1', name: 'Hitung Cepat', category: { id: 'pc-1', name: 'Latihan Numerik Contoh' } }, _count: { sets: 2 } }])],
  ['GET', /^\/admin\/practice\/sets$/, () => ok(adminPracticeSets)],
  ['GET', /^\/admin\/exams\/cermat-config$/, () => ok({ questionCount: 60, durationSeconds: 60, totalSessions: 10, breakSeconds: 5 })],
  ['GET', /^\/admin\/exams\/blocks$/, () => ok([])],
  ['GET', /^\/admin\/reporting\/summary$/, () => ok({ members: members.length, tryoutCategories: tryoutCategories.length, tryoutQuestions: adminTryouts.length * 5, practiceCategories: 1, practiceQuestions: adminPracticeSets.length * 5 })],
  ['GET', /^\/admin\/reporting\/members$/, () => ok(activity)],
  ['GET', /^\/admin\/reporting\/users$/, () => ok(USERS.filter(user => user.role === 'MEMBER' || user.role === 'ADMIN'))],
  ['GET', /^\/admin\/ranking$/, () => ok({
    summary: members.map((user, i) => ({ user: { id: user.id, name: user.name, email: user.email }, tryoutCount: 1 + (i % 3), tryoutAvg: 62 + ((i * 7) % 33), practiceCount: 1 + (i % 4), practiceAvg: 58 + ((i * 9) % 37), cermatCount: 1 + (i % 2), cermatAvg: 60 + ((i * 5) % 35) })),
    tryouts: members.slice(0, 4).map((user, i) => ({ id: `rt-${i}`, score: 70 + i * 4, createdAt: ago(i + 1), startedAt: ago(i + 1), completedAt: ago(i + 1), user: { id: user.id, name: user.name, email: user.email }, tryout: { name: adminTryouts[i % 4].name } })),
    practices: members.slice(0, 4).map((user, i) => ({ id: `rp-${i}`, score: 65 + i * 5, createdAt: ago(i + 1), completedAt: ago(i + 1), user: { id: user.id, name: user.name, email: user.email }, set: { title: adminPracticeSets[i % 2].title } })),
    cermat: members.slice(0, 3).map((user, i) => ({ id: `rc-${i}`, averageScore: 70 + i * 6, startedAt: ago(i + 1), finishedAt: ago(i + 1), mode: 'NUMBER', user: { id: user.id, name: user.name, email: user.email } })),
  })],
  ['GET', /^\/admin\/monitoring\/users$/, () => ok(activity)],
  ['GET', /^\/admin\/monitoring\/users\/([^/]+)$/, (_ctx, match) => {
    const user = members.find(item => item.id === match[1]);
    if (!user) return notFound();
    return ok({
      id: user.id, name: user.name, email: user.email,
      tryoutResults: [{ id: 'dt-1', score: 78, createdAt: ago(3), tryout: { name: 'Tryout Kecermatan 1' } }],
      practiceResults: [{ id: 'dp-1', score: 84, createdAt: ago(2), set: { title: 'Set Penjumlahan 1' } }],
      cermatSessions: [{ id: 'dc-1', correctCount: 492, totalQuestions: 600, createdAt: ago(4) }],
    });
  }],
  ['GET', /^\/admin\/monitoring\/system-metrics$/, () => {
    const total = os.totalmem(); const free = os.freemem();
    return ok({ memory: { total, used: total - free, free, usage: Math.round(((total - free) / total) * 100) }, cpu: os.cpus().slice(0, 4).map((cpu, i) => ({ core: i + 1, model: cpu.model, speed: cpu.speed, usage: 8 + i * 3 })), uptime: os.uptime() });
  }],
  ['GET', /^\/admin\/calculators$/, () => ok([calcDetail])],

  /* ------------------------------------------------------------- Live Quiz (ADMIN/DIRECTOR/TUTOR) */
  ['GET', /^\/admin\/live-quiz\/dashboard$/, () => ok({ quizCount: liveQuizzes.length, sessionCount: liveSessions.length, finishedSessions: 1, playerCount: 8, activeSessions: [], recentSessions: [{ id: 'ls-1', title: liveSessions[0].title, endedAt: liveSessions[0].endedAt, playerCount: 8 }] })],
  ['GET', /^\/admin\/live-quiz\/quizzes$/, () => ok(liveQuizzes)],
  ['GET', /^\/admin\/live-quiz\/quizzes\/([^/]+)$/, (_ctx, match) => {
    const quiz = liveQuizzes.find(item => item.id === match[1]);
    if (!quiz) return notFound();
    return ok({
      id: quiz.id, title: quiz.title, description: quiz.description, subject: quiz.subject, category: quiz.category, settings: null,
      questions: questions(quiz.id, quiz.questionCount).map(item => ({ id: item.id, type: 'MULTIPLE_CHOICE', prompt: item.prompt, imageUrl: null, timeLimitSec: null, weight: 'NORMAL', options: item.options.map(option => ({ id: option.id, label: option.label, imageUrl: null, isCorrect: option.isCorrect })) })),
    });
  }],
  ['GET', /^\/admin\/live-quiz\/sessions$/, ({ query }) => ok({ total: liveSessions.length, page: Number(query.get('page') ?? 1), pageSize: Number(query.get('pageSize') ?? 20), items: liveSessions })],
  ['GET', /^\/admin\/live-quiz\/settings$/, ctx => ok({ settings: ctx.backend.liveDefaults, defaults: ctx.backend.liveDefaults })],

  /* ------------------------------------------------------------- Portal Tutor */
  ['GET', /^\/tutor\/portal$/, ctx => ok(ctx.backend.tutorPortal)],
];

export function demoData(ctx: DemoContext): DemoResult {
  if (ctx.method !== 'GET') {
    return { status: 503, body: { message: 'Mode SIMULASI: perubahan tidak disimpan karena database lokal belum tersedia.' } };
  }
  for (const [method, pattern, handler] of routes) {
    if (method !== ctx.method) continue;
    const match = ctx.path.match(pattern);
    if (match) return handler(ctx, match);
  }
  return notFound();
}

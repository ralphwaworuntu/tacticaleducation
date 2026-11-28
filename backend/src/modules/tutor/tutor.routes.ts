import { Router } from 'express';
import { buildTutorPortal } from './tutor.catalog';

// Seluruh rute di bawah /tutor dilindungi authenticate + authorize(['TUTOR']) pada routes/index.ts.
// Data masih SIMULASI sampai tabel jadwal/absensi/evaluasi/laporan tersedia lewat paket migrasi tersendiri.
export const tutorRouter = Router();

tutorRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

tutorRouter.get('/portal', (_req, res) => {
  res.json({ status: 'success', data: buildTutorPortal() });
});

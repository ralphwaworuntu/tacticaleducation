import { Router } from 'express';
import { DIRECTOR_MENUS, MENU_GROUPS, buildSimulatedSnapshot } from './director.catalog';

// Seluruh rute di bawah /director dilindungi authenticate + authorize(['DIRECTOR']) pada routes/index.ts.
export const directorRouter = Router();

directorRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

directorRouter.get('/menus', (_req, res) => {
  res.json({ status: 'success', data: { groups: MENU_GROUPS, menus: DIRECTOR_MENUS } });
});

directorRouter.get('/office/snapshot', (_req, res) => {
  res.json({ status: 'success', data: buildSimulatedSnapshot() });
});

import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes';
import { contentRouter } from '../modules/content/content.routes';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes';
import { examsRouter, examUjianRouter } from '../modules/exams/exams.routes';
import { materialsRouter } from '../modules/materials/materials.routes';
import { commerceRouter } from '../modules/commerce/commerce.routes';
import { referralsRouter } from '../modules/referrals/referrals.routes';
import { contactRouter } from '../modules/contact/contact.routes';
import { adminRouter } from '../modules/admin/admin.routes';
import { calculatorsRouter } from '../modules/calculators/calculators.routes';
import { authenticate, authorize, authorizeAdminArea, authorizeLiveQuizAdmin } from '../middlewares/auth';
import { tutorRouter } from '../modules/tutor/tutor.routes';
import { directorRouter } from '../modules/director/director.routes';
import { liveQuizAdminRouter } from '../modules/live-quiz/liveQuiz.admin.routes';
import { liveQuizPublicRouter } from '../modules/live-quiz/liveQuiz.public.routes';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRouter);
router.use('/landing', contentRouter);
router.use('/dashboard', dashboardRouter);
router.use('/exams', examsRouter);
router.use('/ujian', examUjianRouter);
router.use('/materials', materialsRouter);
router.use('/commerce', commerceRouter);
router.use('/referrals', referralsRouter);
router.use('/contact', contactRouter);
router.use('/calculators', calculatorsRouter);
router.use('/live', liveQuizPublicRouter);
router.use('/director', authenticate, authorize(['DIRECTOR']), directorRouter);
router.use('/tutor', authenticate, authorize(['TUTOR']), tutorRouter);
// ADMIN existing tetap berfungsi; DIRECTOR memakai Website Management; TUTOR dibatasi (access.policy).
router.use('/admin/live-quiz', authenticate, authorizeLiveQuizAdmin, liveQuizAdminRouter);
router.use('/admin', authenticate, authorizeAdminArea, adminRouter);

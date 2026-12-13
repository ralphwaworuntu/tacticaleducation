import { Router } from 'express';
import { prisma } from '../../config/prisma';
import { HttpError } from '../../middlewares/errorHandler';
import { validateResource } from '../../middlewares/validateResource';
import { getExamBlockConfigAdminController, updateExamBlockConfigAdminController, getRankingAdminController, getRankingOptionsController, listExamBlocksAdminController, resetUserPasswordController } from '../admin/admin.controller';
import { examBlockConfigSchema, userResetPasswordSchema } from '../admin/admin.schemas';
import { liveQuizHostRouter } from '../live-quiz/liveQuiz.admin.routes';

export const mentorRouter = Router();

mentorRouter.get('/ranking', getRankingAdminController);
mentorRouter.get('/ranking/options', getRankingOptionsController);
mentorRouter.get('/exam-block-config', getExamBlockConfigAdminController);
mentorRouter.put('/exam-block-config', validateResource(examBlockConfigSchema), updateExamBlockConfigAdminController);
mentorRouter.get('/blocks', listExamBlocksAdminController);
mentorRouter.get('/students', async (_req, res) => {
  const students = await prisma.user.findMany({
    where: { role: 'MEMBER' },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, email: true },
  });
  res.json({ status: 'success', data: students });
});
mentorRouter.post('/students/:id/reset-password', validateResource(userResetPasswordSchema), resetUserPasswordController);
mentorRouter.get('/live-quiz/quizzes/:id/settings', async (req, res) => {
  const quiz = await prisma.quiz.findUnique({ where: { id: String(req.params.id) }, select: { settings: true } });
  if (!quiz) throw new HttpError('Kuis tidak ditemukan.', 404);
  res.json({ status: 'success', data: quiz });
});
mentorRouter.use('/live-quiz', liveQuizHostRouter);

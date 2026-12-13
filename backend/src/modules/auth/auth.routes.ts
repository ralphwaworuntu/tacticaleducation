import { Router } from 'express';
import { authRateLimiter } from '../../middlewares/rateLimiter';
import { authenticateAccount } from '../../middlewares/auth';
import { avatarUpload, optimizeUploadedImages } from '../../config/upload';
import { validateResource } from '../../middlewares/validateResource';
import {
  changePasswordController,
  loginController,
  logoutController,
  profileController,
  refreshController,
  registerController,
  resendVerificationController,
  updateProfileController,
  uploadAvatarController,
  verifyEmailController,
} from './auth.controller';
import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resendVerificationSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from './auth.schemas';

export const authRouter = Router();

authRouter.post('/register', authRateLimiter, validateResource(registerSchema), registerController);
authRouter.post('/verify-email', validateResource(verifyEmailSchema), verifyEmailController);
authRouter.post(
  '/resend-verification',
  authRateLimiter,
  validateResource(resendVerificationSchema),
  resendVerificationController,
);
authRouter.post('/login', authRateLimiter, validateResource(loginSchema), loginController);
authRouter.post('/refresh', validateResource(refreshSchema), refreshController);
authRouter.post('/logout', authenticateAccount, logoutController);
authRouter.get('/me', authenticateAccount, profileController);
authRouter.patch('/me', authenticateAccount, validateResource(updateProfileSchema), updateProfileController);
authRouter.post('/password', authenticateAccount, validateResource(changePasswordSchema), changePasswordController);
authRouter.post('/avatar', authenticateAccount, avatarUpload.single('avatar'), optimizeUploadedImages, uploadAvatarController);

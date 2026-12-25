import express from 'express';
import rateLimit from 'express-rate-limit';

import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';

import { AuthController } from './auth.controller';
import { AuthValidations } from './auth.validations';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Try again later',
    errorMessages: [],
  },
});

const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many refresh requests',
    errorMessages: [],
  },
});

router.post(
  '/login',
  loginLimiter,
  validateRequest(AuthValidations.loginUser),
  AuthController.loginUser,
);

router.post('/refresh-token', refreshLimiter, AuthController.refreshToken);

router.post(
  '/change-password',
  auth(),
  validateRequest(AuthValidations.changePassword),
  AuthController.changePassword,
);

router.post('/logout', AuthController.logout);

export const AuthRoutes = router;

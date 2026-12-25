import express from 'express';
import { UserRole } from '@prisma/client';

import auth, { requirePasswordChanged } from '../../middlewares/auth';

import validateRequest from '../../middlewares/validateRequest';

import { UserController } from './user.controller';
import { UserValidations } from './user.validations';

const router = express.Router();

router.post(
  '/',
  // auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  // requirePasswordChanged,
  validateRequest(UserValidations.createUser),
  UserController.createUser,
);

router.get(
  '/',
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  // requirePasswordChanged,
  validateRequest(UserValidations.getAllUsers),
  UserController.getAllUsers,
);

router.get('/me', auth(), UserController.getMyProfile);

router.patch(
  '/me',
  auth(),
  // requirePasswordChanged,
  validateRequest(UserValidations.updateProfile),
  UserController.updateMyProfile,
);

router.patch(
  '/:id/status',
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  // requirePasswordChanged,
  validateRequest(UserValidations.updateUserStatus),
  UserController.updateUserStatus,
);

router.get(
  '/:id',
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  // requirePasswordChanged,
  validateRequest(UserValidations.getSingleUser),
  UserController.getSingleUser,
);

export const UserRoutes = router;

import { UserRole, UserStatus } from '@prisma/client';

import config from '../config';
import prisma from './prisma';
import { logger, errorlogger } from './logger';
import { hashPasswordHelper } from '../helpers/hashPasswordHelper';

const seedSuperAdmin = async () => {
  const { name, email, password } = config.super_admin;

  if (!name || !email || !password) {
    throw new Error('Super admin environment variables are required');
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Super admin password exceeds 72 bytes');
  }

  const existingSuperAdmin = await prisma.user.findFirst({
    where: {
      role: UserRole.SUPER_ADMIN,
    },
  });

  if (existingSuperAdmin) {
    logger.info('Super admin already exists');
    return;
  }

  const hashedPassword = await hashPasswordHelper.hashPassword(password);

  await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      needPasswordChange: true,
    },
  });

  logger.info('Super admin created successfully');
};

seedSuperAdmin()
  .catch(error => {
    errorlogger.error('Super admin seeding failed');

    if (config.env === 'development') {
      console.error(error);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

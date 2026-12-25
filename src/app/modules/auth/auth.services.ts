import { createHash, randomUUID } from 'crypto';
import { UserRole, UserStatus } from '@prisma/client';
import httpStatus from 'http-status';

import config from '../../../config';
import ApiError from '../../../errors/ApiError';
import { jwtHelpers } from '../../../helpers/jwtHelpers';
import { hashPasswordHelper } from '../../../helpers/hashPasswordHelper';
import { IAuthUser } from '../../../interfaces/common';
import prisma from '../../../shared/prisma';
import jwt from 'jsonwebtoken';

import {
  ILoginUser,
  IChangePassword,
  ISessionMetadata,
  ITokenPayload,
} from './auth.interface';

import { userPublicSelect } from '../user/user.constant';

const hashToken = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

const createTokens = (
  user: {
    id: string;
    email: string;
    role: UserRole;
  },
  sessionId: string,
  refreshExpiresIn = config.jwt.refresh_expires_in,
) => {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    sessionId,
  };

  const accessToken = jwtHelpers.generateToken(
    {
      ...payload,
      type: 'access',
    },
    config.jwt.access_secret,
    config.jwt.access_expires_in,
  );

  const refreshToken = jwtHelpers.generateToken(
    {
      ...payload,
      type: 'refresh',
    },
    config.jwt.refresh_secret,
    refreshExpiresIn,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const loginUser = async (payload: ILoginUser, metadata: ISessionMetadata) => {
  const user = await prisma.user.findUnique({
    where: {
      email: payload.email.toLowerCase(),
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password');
  }

  const isPasswordMatched = await hashPasswordHelper.comparePassword(
    payload.password,
    user.password,
  );

  if (!isPasswordMatched || user.status !== UserStatus.ACTIVE) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password');
  }

  const sessionId = randomUUID();

  const tokens = createTokens(user, sessionId);
  const decoded = jwt.decode(tokens.accessToken);

  if (decoded && typeof decoded !== 'string') {
    console.log('LOGIN TOKEN DEBUG:', {
      sessionId,
      currentTime: new Date().toISOString(),
      issuedAt: decoded.iat ? new Date(decoded.iat * 1000).toISOString() : null,
      expiresAt: decoded.exp
        ? new Date(decoded.exp * 1000).toISOString()
        : null,
      expiresIn: config.jwt.access_expires_in,
    });
  }

  const expiresAt = new Date(Date.now() + config.jwt.refresh_expires_in * 1000);

  const publicUser = await prisma.$transaction(async tx => {
    await tx.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: hashToken(tokens.refreshToken),
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
        expiresAt,
      },
    });

    return tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        lastLoginAt: new Date(),
      },
      select: userPublicSelect,
    });
  });

  return {
    ...tokens,
    user: publicUser,
  };
};

const refreshToken = async (token: string) => {
  let decoded: ITokenPayload;

  try {
    decoded = jwtHelpers.verifyToken(token, config.jwt.refresh_secret);
  } catch {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      'Invalid or expired refresh token',
    );
  }

  if (decoded.type !== 'refresh') {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid token type');
  }

  const session = await prisma.session.findFirst({
    where: {
      id: decoded.sessionId,
      userId: decoded.userId,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: true,
    },
  });

  if (!session || session.user.status !== UserStatus.ACTIVE) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Session is unavailable');
  }

  const currentTokenHash = hashToken(token);

  if (session.refreshTokenHash !== currentTokenHash) {
    await prisma.session.updateMany({
      where: {
        id: session.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    throw new ApiError(httpStatus.UNAUTHORIZED, 'Refresh token reuse detected');
  }

  const remainingSeconds = Math.floor(
    (session.expiresAt.getTime() - Date.now()) / 1000,
  );

  if (remainingSeconds <= 0) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Session has expired');
  }

  const tokens = createTokens(session.user, session.id, remainingSeconds);

  const result = await prisma.session.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: currentTokenHash,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    data: {
      refreshTokenHash: hashToken(tokens.refreshToken),
    },
  });

  if (result.count !== 1) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      'Refresh token is no longer valid',
    );
  }

  return tokens;
};

const changePassword = async (
  authUser: IAuthUser,
  payload: IChangePassword,
) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: {
      id: authUser.userId,
    },
  });

  const isPasswordMatched = await hashPasswordHelper.comparePassword(
    payload.oldPassword,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Current password is incorrect');
  }

  const hashedPassword = await hashPasswordHelper.hashPassword(
    payload.newPassword,
  );

  await prisma.$transaction(async tx => {
    const result = await tx.user.updateMany({
      where: {
        id: user.id,
        password: user.password,
        status: UserStatus.ACTIVE,
      },
      data: {
        password: hashedPassword,
        needPasswordChange: false,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(
        httpStatus.CONFLICT,
        'Account has changed. Please log in again',
      );
    }

    await tx.session.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });
};

const logout = async (token?: string) => {
  if (!token) return;

  let decoded: ITokenPayload;

  try {
    decoded = jwtHelpers.verifyToken(token, config.jwt.refresh_secret);
  } catch {
    return;
  }

  if (decoded.type !== 'refresh') return;

  await prisma.session.updateMany({
    where: {
      id: decoded.sessionId,
      userId: decoded.userId,
      refreshTokenHash: hashToken(token),
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

export const AuthServices = {
  loginUser,
  refreshToken,
  changePassword,
  logout,
};

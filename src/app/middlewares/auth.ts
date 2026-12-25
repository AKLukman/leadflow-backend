import { UserRole, UserStatus } from '@prisma/client';
import httpStatus from 'http-status';

import config from '../../config';
import ApiError from '../../errors/ApiError';
import { jwtHelpers } from '../../helpers/jwtHelpers';
import catchAsync from '../../shared/catchAsync';
import prisma from '../../shared/prisma';
import { ITokenPayload } from '../modules/auth/auth.interface';

const auth = (...requiredRoles: UserRole[]) => {
  return catchAsync(async (req, res, next) => {
    const token = req.headers.authorization?.trim();

    // Check whether the access token exists
    if (!token) {
      throw new ApiError(httpStatus.UNAUTHORIZED, 'Authentication required');
    }

    let decoded: ITokenPayload;

    // Verify the access token
    try {
      decoded = jwtHelpers.verifyToken(token, config.jwt.access_secret);
    } catch {
      throw new ApiError(
        httpStatus.UNAUTHORIZED,
        'Invalid or expired access token',
      );
    }

    // Validate token type
    if (decoded.type !== 'access') {
      throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid token type');
    }

    // Validate the database session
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
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            needPasswordChange: true,
          },
        },
      },
    });

    // Check account and session status
    if (!session || session.user.status !== UserStatus.ACTIVE) {
      throw new ApiError(
        httpStatus.UNAUTHORIZED,
        'Account or session is unavailable',
      );
    }

    const user = session.user;

    // Role-based authorisation
    if (requiredRoles.length && !requiredRoles.includes(user.role)) {
      throw new ApiError(httpStatus.FORBIDDEN, 'You do not have permission');
    }

    // Attach authenticated user to request
    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId: session.id,
      needPasswordChange: user.needPasswordChange,
    };

    next();
  });
};

export const requirePasswordChanged = catchAsync(async (req, res, next) => {
  if (!req.user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Authentication required');
  }

  if (req.user.needPasswordChange) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      'You must change your password first',
    );
  }

  next();
});

export default auth;

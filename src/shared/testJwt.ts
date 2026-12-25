import { randomUUID } from 'crypto';
import { UserRole } from '@prisma/client';
import jwt from 'jsonwebtoken';

import config from '../config';
import { jwtHelpers } from '../helpers/jwtHelpers';

const token = jwtHelpers.generateToken(
  {
    userId: randomUUID(),
    email: 'test@leadflow.example',
    role: UserRole.SUPER_ADMIN,
    sessionId: randomUUID(),
    type: 'access',
  },
  config.jwt.access_secret,
  config.jwt.access_expires_in,
);

const verified = jwtHelpers.verifyToken(token, config.jwt.access_secret);

const decoded = jwt.decode(token) as jwt.JwtPayload;

console.log({
  tokenGenerated: true,
  tokenVerified: true,
  role: verified.role,
  type: verified.type,
  configuredExpiration: config.jwt.access_expires_in,
  actualLifetime: decoded.exp! - decoded.iat!,
  issuedAt: new Date(decoded.iat! * 1000).toISOString(),
  expiresAt: new Date(decoded.exp! * 1000).toISOString(),
  isExpired: Date.now() >= decoded.exp! * 1000,
});

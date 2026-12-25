import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { UserRole } from '@prisma/client';

import { ITokenPayload } from '../app/modules/auth/auth.interface';

const tokenPayloadSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  role: z.nativeEnum(UserRole),
  sessionId: z.string().uuid(),
  type: z.enum(['access', 'refresh']),
});

const generateToken = (
  payload: ITokenPayload,
  secret: string,
  expiresIn: number,
): string => {
  return jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn,
    issuer: 'leadflow-api',
    audience: 'leadflow-client',
    jwtid: randomUUID(),
  });
};

const verifyToken = (token: string, secret: string): ITokenPayload => {
  const decoded = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    issuer: 'leadflow-api',
    audience: 'leadflow-client',
  });

  return tokenPayloadSchema.parse(decoded);
};

export const jwtHelpers = {
  generateToken,
  verifyToken,
};

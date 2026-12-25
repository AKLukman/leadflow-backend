import { UserRole } from '@prisma/client';

export interface ILoginUser {
  email: string;
  password: string;
}

export interface IChangePassword {
  oldPassword: string;
  newPassword: string;
}

export interface ITokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  sessionId: string;
  type: 'access' | 'refresh';
}

export interface ISessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

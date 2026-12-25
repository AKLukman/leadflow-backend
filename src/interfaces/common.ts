import { UserRole } from '@prisma/client';
import { IGenericErrorMessage } from './error';

export type IGenericResponse<T> = {
  meta: {
    page: number;
    limit: number;
    total: number;
  };
  data: T;
};

export type IGenericErrorResponse = {
  statusCode: number;
  message: string;
  errorMessages: IGenericErrorMessage[];
};

export interface IAuthUser {
  userId: string;
  email: string;
  role: UserRole;
  sessionId: string;
  needPasswordChange: boolean;
}

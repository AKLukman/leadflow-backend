import { UserRole, UserStatus } from '@prisma/client';

export interface ICreateUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface IUserFilterRequest {
  searchTerm?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface IUpdateProfile {
  name?: string;
  profilePhoto?: string | null;
}

export interface IUpdateUserStatus {
  status: UserStatus;
}

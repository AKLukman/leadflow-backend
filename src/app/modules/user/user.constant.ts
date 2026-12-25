import { Prisma } from '@prisma/client';

export const userSearchableFields = ['name', 'email'];

export const userFilterableFields = ['searchTerm', 'role', 'status'];

export const userSortableFields = [
  'name',
  'email',
  'createdAt',
  'updatedAt',
  'lastLoginAt',
];

export const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  profilePhoto: true,
  role: true,
  status: true,
  needPasswordChange: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

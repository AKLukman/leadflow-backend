import { z } from 'zod';
import { UserRole, UserStatus } from '@prisma/client';

const createUser = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),

    email: z.string().trim().email().toLowerCase(),

    password: z
      .string()
      .min(6)
      .refine(
        value => Buffer.byteLength(value, 'utf8') <= 72,
        'Password must not exceed 72 bytes',
      ),

    role: z.enum([UserRole.ADMIN, UserRole.SALES_REP]),
  }),
});

const getAllUsers = z.object({
  query: z.object({
    searchTerm: z.string().trim().max(100).optional(),
    role: z.nativeEnum(UserRole).optional(),
    status: z.nativeEnum(UserStatus).optional(),

    page: z.coerce.number().int().positive().optional(),

    limit: z.coerce.number().int().positive().max(100).optional(),

    sortBy: z
      .enum(['name', 'email', 'createdAt', 'updatedAt', 'lastLoginAt'])
      .optional(),

    sortOrder: z.enum(['asc', 'desc']).optional(),
  }),
});

const updateProfile = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),

      profilePhoto: z
        .string()
        .url()
        .refine(
          value => /^https?:\/\//i.test(value),
          'Only HTTP and HTTPS URLs are allowed',
        )
        .nullable()
        .optional(),
    })
    .refine(
      data => Object.keys(data).length > 0,
      'At least one field is required',
    ),
});

const getSingleUser = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateUserStatus = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),

  body: z.object({
    status: z.nativeEnum(UserStatus),
  }),
});

export const UserValidations = {
  createUser,
  getAllUsers,
  updateProfile,
  getSingleUser,
  updateUserStatus,
};

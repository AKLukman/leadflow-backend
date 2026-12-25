import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(12, 'Password must contain at least 12 characters')
  .refine(
    value => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must not exceed 72 bytes',
  );

const loginUser = z.object({
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z
      .string()
      .min(1)
      .refine(
        value => Buffer.byteLength(value, 'utf8') <= 72,
        'Invalid password',
      ),
  }),
});

const changePassword = z.object({
  body: z
    .object({
      oldPassword: z
        .string()
        .min(1)
        .refine(
          value => Buffer.byteLength(value, 'utf8') <= 72,
          'Invalid password',
        ),
      newPassword: passwordSchema,
    })
    .refine(data => data.oldPassword !== data.newPassword, {
      message: 'New password must be different',
      path: ['newPassword'],
    }),
});

export const AuthValidations = {
  loginUser,
  changePassword,
};

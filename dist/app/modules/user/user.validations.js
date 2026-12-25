"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserValidations = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const createUser = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().trim().min(2).max(100),
        email: zod_1.z.string().trim().email().toLowerCase(),
        password: zod_1.z
            .string()
            .min(12)
            .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 bytes'),
        role: zod_1.z.enum([client_1.UserRole.ADMIN, client_1.UserRole.SALES_REP]),
    }),
});
const getAllUsers = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().trim().max(100).optional(),
        role: zod_1.z.nativeEnum(client_1.UserRole).optional(),
        status: zod_1.z.nativeEnum(client_1.UserStatus).optional(),
        page: zod_1.z.coerce.number().int().positive().optional(),
        limit: zod_1.z.coerce.number().int().positive().max(100).optional(),
        sortBy: zod_1.z
            .enum(['name', 'email', 'createdAt', 'updatedAt', 'lastLoginAt'])
            .optional(),
        sortOrder: zod_1.z.enum(['asc', 'desc']).optional(),
    }),
});
const updateProfile = zod_1.z.object({
    body: zod_1.z
        .object({
        name: zod_1.z.string().trim().min(2).max(100).optional(),
        profilePhoto: zod_1.z
            .string()
            .url()
            .refine(value => /^https?:\/\//i.test(value), 'Only HTTP and HTTPS URLs are allowed')
            .nullable()
            .optional(),
    })
        .refine(data => Object.keys(data).length > 0, 'At least one field is required'),
});
const getSingleUser = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().uuid(),
    }),
});
const updateUserStatus = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().uuid(),
    }),
    body: zod_1.z.object({
        status: zod_1.z.nativeEnum(client_1.UserStatus),
    }),
});
exports.UserValidations = {
    createUser,
    getAllUsers,
    updateProfile,
    getSingleUser,
    updateUserStatus,
};
//# sourceMappingURL=user.validations.js.map
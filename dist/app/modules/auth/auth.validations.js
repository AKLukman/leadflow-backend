"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthValidations = void 0;
const zod_1 = require("zod");
const passwordSchema = zod_1.z
    .string()
    .min(12, 'Password must contain at least 12 characters')
    .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 bytes');
const loginUser = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().trim().email().toLowerCase(),
        password: zod_1.z
            .string()
            .min(1)
            .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Invalid password'),
    }),
});
const changePassword = zod_1.z.object({
    body: zod_1.z
        .object({
        oldPassword: zod_1.z
            .string()
            .min(1)
            .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Invalid password'),
        newPassword: passwordSchema,
    })
        .refine(data => data.oldPassword !== data.newPassword, {
        message: 'New password must be different',
        path: ['newPassword'],
    }),
});
exports.AuthValidations = {
    loginUser,
    changePassword,
};
//# sourceMappingURL=auth.validations.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
dotenv_1.default.config({
    path: path_1.default.join(process.cwd(), '.env'),
});
const envSchema = zod_1.z
    .object({
    NODE_ENV: zod_1.z
        .enum(['development', 'production', 'test'])
        .default('development'),
    PORT: zod_1.z.coerce.number().int().min(1).max(65535).default(5000),
    FRONTEND_URL: zod_1.z.string().url(),
    DATABASE_URL: zod_1.z.string().min(1),
    BCRYPT_SALT_ROUNDS: zod_1.z.coerce.number().int().min(10).max(15).default(12),
    JWT_ACCESS_SECRET: zod_1.z.string().min(32),
    JWT_ACCESS_EXPIRES_IN: zod_1.z.coerce.number().int().positive().default(900),
    JWT_REFRESH_SECRET: zod_1.z.string().min(32),
    JWT_REFRESH_EXPIRES_IN: zod_1.z.coerce.number().int().positive().default(604800),
    SUPER_ADMIN_NAME: zod_1.z.string().min(2).optional(),
    SUPER_ADMIN_EMAIL: zod_1.z.string().email().optional(),
    SUPER_ADMIN_PASSWORD: zod_1.z.string().min(12).optional(),
})
    .refine(data => data.JWT_ACCESS_SECRET !== data.JWT_REFRESH_SECRET, {
    message: 'Access and refresh secrets must be different',
    path: ['JWT_REFRESH_SECRET'],
});
const parsedEnv = envSchema.safeParse(process.env);
if (!parsedEnv.success) {
    console.error('Invalid environment variables:', parsedEnv.error.flatten().fieldErrors);
    process.exit(1);
}
const env = parsedEnv.data;
exports.default = {
    env: env.NODE_ENV,
    port: env.PORT,
    frontend_url: env.FRONTEND_URL,
    database_url: env.DATABASE_URL,
    bcrypt_salt_rounds: env.BCRYPT_SALT_ROUNDS,
    jwt: {
        access_secret: env.JWT_ACCESS_SECRET,
        access_expires_in: env.JWT_ACCESS_EXPIRES_IN,
        refresh_secret: env.JWT_REFRESH_SECRET,
        refresh_expires_in: env.JWT_REFRESH_EXPIRES_IN,
    },
    super_admin: {
        name: env.SUPER_ADMIN_NAME,
        email: env.SUPER_ADMIN_EMAIL,
        password: env.SUPER_ADMIN_PASSWORD,
    },
};
//# sourceMappingURL=index.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const config_1 = __importDefault(require("../config"));
const prisma_1 = __importDefault(require("./prisma"));
const logger_1 = require("./logger");
const hashPasswordHelper_1 = require("../helpers/hashPasswordHelper");
const seedSuperAdmin = async () => {
    const { name, email, password } = config_1.default.super_admin;
    if (!name || !email || !password) {
        throw new Error('Super admin environment variables are required');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Super admin password exceeds 72 bytes');
    }
    const existingSuperAdmin = await prisma_1.default.user.findFirst({
        where: {
            role: client_1.UserRole.SUPER_ADMIN,
        },
    });
    if (existingSuperAdmin) {
        logger_1.logger.info('Super admin already exists');
        return;
    }
    const hashedPassword = await hashPasswordHelper_1.hashPasswordHelper.hashPassword(password);
    await prisma_1.default.user.create({
        data: {
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: client_1.UserRole.SUPER_ADMIN,
            status: client_1.UserStatus.ACTIVE,
            needPasswordChange: true,
        },
    });
    logger_1.logger.info('Super admin created successfully');
};
seedSuperAdmin()
    .catch(error => {
    logger_1.errorlogger.error('Super admin seeding failed');
    if (config_1.default.env === 'development') {
        console.error(error);
    }
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma_1.default.$disconnect();
});
//# sourceMappingURL=seedSuperAdmin.js.map
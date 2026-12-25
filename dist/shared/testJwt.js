"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = require("crypto");
const client_1 = require("@prisma/client");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = __importDefault(require("../config"));
const jwtHelpers_1 = require("../helpers/jwtHelpers");
const token = jwtHelpers_1.jwtHelpers.generateToken({
    userId: (0, crypto_1.randomUUID)(),
    email: 'test@leadflow.example',
    role: client_1.UserRole.SUPER_ADMIN,
    sessionId: (0, crypto_1.randomUUID)(),
    type: 'access',
}, config_1.default.jwt.access_secret, config_1.default.jwt.access_expires_in);
const verified = jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.access_secret);
const decoded = jsonwebtoken_1.default.decode(token);
console.log({
    tokenGenerated: true,
    tokenVerified: true,
    role: verified.role,
    type: verified.type,
    configuredExpiration: config_1.default.jwt.access_expires_in,
    actualLifetime: decoded.exp - decoded.iat,
    issuedAt: new Date(decoded.iat * 1000).toISOString(),
    expiresAt: new Date(decoded.exp * 1000).toISOString(),
    isExpired: Date.now() >= decoded.exp * 1000,
});
//# sourceMappingURL=testJwt.js.map
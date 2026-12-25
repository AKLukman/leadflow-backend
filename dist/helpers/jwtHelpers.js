"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.jwtHelpers = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = require("crypto");
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const tokenPayloadSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid(),
    email: zod_1.z.string().email(),
    role: zod_1.z.nativeEnum(client_1.UserRole),
    sessionId: zod_1.z.string().uuid(),
    type: zod_1.z.enum(['access', 'refresh']),
});
const generateToken = (payload, secret, expiresIn) => {
    return jsonwebtoken_1.default.sign(payload, secret, {
        algorithm: 'HS256',
        expiresIn,
        issuer: 'leadflow-api',
        audience: 'leadflow-client',
        jwtid: (0, crypto_1.randomUUID)(),
    });
};
const verifyToken = (token, secret) => {
    const decoded = jsonwebtoken_1.default.verify(token, secret, {
        algorithms: ['HS256'],
        issuer: 'leadflow-api',
        audience: 'leadflow-client',
    });
    return tokenPayloadSchema.parse(decoded);
};
exports.jwtHelpers = {
    generateToken,
    verifyToken,
};
//# sourceMappingURL=jwtHelpers.js.map
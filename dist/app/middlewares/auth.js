"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requirePasswordChanged = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const config_1 = __importDefault(require("../../config"));
const ApiError_1 = __importDefault(require("../../errors/ApiError"));
const jwtHelpers_1 = require("../../helpers/jwtHelpers");
const catchAsync_1 = __importDefault(require("../../shared/catchAsync"));
const prisma_1 = __importDefault(require("../../shared/prisma"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth = (...requiredRoles) => {
    return (0, catchAsync_1.default)(async (req, res, next) => {
        const authorization = req.headers.authorization;
        if (!authorization?.startsWith('Bearer ')) {
            throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Authentication required');
        }
        // const token = authorization.slice(7);
        const token = authorization.slice(7).trim();
        const payload = jsonwebtoken_1.default.decode(token);
        if (payload && typeof payload !== 'string') {
            console.log({
                currentTime: new Date().toISOString(),
                issuedAt: payload.iat
                    ? new Date(payload.iat * 1000).toISOString()
                    : null,
                expiresAt: payload.exp
                    ? new Date(payload.exp * 1000).toISOString()
                    : null,
                isExpired: payload.exp ? Date.now() >= payload.exp * 1000 : null,
                configuredExpiration: config_1.default.jwt.access_expires_in,
            });
        }
        let decoded;
        try {
            decoded = jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.access_secret);
        }
        catch (error) {
            if (config_1.default.env === 'development') {
                console.error('JWT verification error:', error);
            }
            throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Invalid or expired access token');
        }
        const session = await prisma_1.default.session.findFirst({
            where: {
                id: decoded.sessionId,
                userId: decoded.userId,
                revokedAt: null,
                expiresAt: {
                    gt: new Date(),
                },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                        status: true,
                        needPasswordChange: true,
                    },
                },
            },
        });
        if (!session || session.user.status !== client_1.UserStatus.ACTIVE) {
            throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Account or session is unavailable');
        }
        const user = session.user;
        if (requiredRoles.length && !requiredRoles.includes(user.role)) {
            throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You do not have permission');
        }
        req.user = {
            userId: user.id,
            email: user.email,
            role: user.role,
            sessionId: session.id,
            needPasswordChange: user.needPasswordChange,
        };
        next();
    });
};
exports.requirePasswordChanged = (0, catchAsync_1.default)(async (req, res, next) => {
    if (req.user?.needPasswordChange) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You must change your password first');
    }
    next();
});
exports.default = auth;
//# sourceMappingURL=auth.js.map
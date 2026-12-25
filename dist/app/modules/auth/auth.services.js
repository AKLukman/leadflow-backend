"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthServices = void 0;
const crypto_1 = require("crypto");
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const config_1 = __importDefault(require("../../../config"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const jwtHelpers_1 = require("../../../helpers/jwtHelpers");
const hashPasswordHelper_1 = require("../../../helpers/hashPasswordHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_constant_1 = require("../user/user.constant");
const hashToken = (token) => {
    return (0, crypto_1.createHash)('sha256').update(token).digest('hex');
};
const createTokens = (user, sessionId, refreshExpiresIn = config_1.default.jwt.refresh_expires_in) => {
    const payload = {
        userId: user.id,
        email: user.email,
        role: user.role,
        sessionId,
    };
    const accessToken = jwtHelpers_1.jwtHelpers.generateToken({
        ...payload,
        type: 'access',
    }, config_1.default.jwt.access_secret, config_1.default.jwt.access_expires_in);
    const refreshToken = jwtHelpers_1.jwtHelpers.generateToken({
        ...payload,
        type: 'refresh',
    }, config_1.default.jwt.refresh_secret, refreshExpiresIn);
    return {
        accessToken,
        refreshToken,
    };
};
const loginUser = async (payload, metadata) => {
    const user = await prisma_1.default.user.findUnique({
        where: {
            email: payload.email.toLowerCase(),
        },
    });
    if (!user) {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Invalid email or password');
    }
    const isPasswordMatched = await hashPasswordHelper_1.hashPasswordHelper.comparePassword(payload.password, user.password);
    if (!isPasswordMatched || user.status !== client_1.UserStatus.ACTIVE) {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Invalid email or password');
    }
    const sessionId = (0, crypto_1.randomUUID)();
    const tokens = createTokens(user, sessionId);
    const decoded = jsonwebtoken_1.default.decode(tokens.accessToken);
    if (decoded && typeof decoded !== 'string') {
        console.log('LOGIN TOKEN DEBUG:', {
            sessionId,
            currentTime: new Date().toISOString(),
            issuedAt: decoded.iat ? new Date(decoded.iat * 1000).toISOString() : null,
            expiresAt: decoded.exp
                ? new Date(decoded.exp * 1000).toISOString()
                : null,
            expiresIn: config_1.default.jwt.access_expires_in,
        });
    }
    const expiresAt = new Date(Date.now() + config_1.default.jwt.refresh_expires_in * 1000);
    const publicUser = await prisma_1.default.$transaction(async (tx) => {
        await tx.session.create({
            data: {
                id: sessionId,
                userId: user.id,
                refreshTokenHash: hashToken(tokens.refreshToken),
                userAgent: metadata.userAgent,
                ipAddress: metadata.ipAddress,
                expiresAt,
            },
        });
        return tx.user.update({
            where: {
                id: user.id,
            },
            data: {
                lastLoginAt: new Date(),
            },
            select: user_constant_1.userPublicSelect,
        });
    });
    return {
        ...tokens,
        user: publicUser,
    };
};
const refreshToken = async (token) => {
    let decoded;
    try {
        decoded = jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.refresh_secret);
    }
    catch {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Invalid or expired refresh token');
    }
    if (decoded.type !== 'refresh') {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Invalid token type');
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
            user: true,
        },
    });
    if (!session || session.user.status !== client_1.UserStatus.ACTIVE) {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Session is unavailable');
    }
    const currentTokenHash = hashToken(token);
    if (session.refreshTokenHash !== currentTokenHash) {
        await prisma_1.default.session.updateMany({
            where: {
                id: session.id,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Refresh token reuse detected');
    }
    const remainingSeconds = Math.floor((session.expiresAt.getTime() - Date.now()) / 1000);
    if (remainingSeconds <= 0) {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Session has expired');
    }
    const tokens = createTokens(session.user, session.id, remainingSeconds);
    const result = await prisma_1.default.session.updateMany({
        where: {
            id: session.id,
            refreshTokenHash: currentTokenHash,
            revokedAt: null,
            expiresAt: {
                gt: new Date(),
            },
        },
        data: {
            refreshTokenHash: hashToken(tokens.refreshToken),
        },
    });
    if (result.count !== 1) {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Refresh token is no longer valid');
    }
    return tokens;
};
const changePassword = async (authUser, payload) => {
    const user = await prisma_1.default.user.findUniqueOrThrow({
        where: {
            id: authUser.userId,
        },
    });
    const isPasswordMatched = await hashPasswordHelper_1.hashPasswordHelper.comparePassword(payload.oldPassword, user.password);
    if (!isPasswordMatched) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Current password is incorrect');
    }
    const hashedPassword = await hashPasswordHelper_1.hashPasswordHelper.hashPassword(payload.newPassword);
    await prisma_1.default.$transaction(async (tx) => {
        const result = await tx.user.updateMany({
            where: {
                id: user.id,
                password: user.password,
                status: client_1.UserStatus.ACTIVE,
            },
            data: {
                password: hashedPassword,
                needPasswordChange: false,
            },
        });
        if (result.count !== 1) {
            throw new ApiError_1.default(http_status_1.default.CONFLICT, 'Account has changed. Please log in again');
        }
        await tx.session.updateMany({
            where: {
                userId: user.id,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
    });
};
const logout = async (token) => {
    if (!token)
        return;
    let decoded;
    try {
        decoded = jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.refresh_secret);
    }
    catch {
        return;
    }
    if (decoded.type !== 'refresh')
        return;
    await prisma_1.default.session.updateMany({
        where: {
            id: decoded.sessionId,
            userId: decoded.userId,
            refreshTokenHash: hashToken(token),
            revokedAt: null,
        },
        data: {
            revokedAt: new Date(),
        },
    });
};
exports.AuthServices = {
    loginUser,
    refreshToken,
    changePassword,
    logout,
};
//# sourceMappingURL=auth.services.js.map
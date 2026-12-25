"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const http_status_1 = __importDefault(require("http-status"));
const config_1 = __importDefault(require("../../../config"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const auth_services_1 = require("./auth.services");
const cookieOptions = {
    httpOnly: true,
    secure: config_1.default.env === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth',
};
const loginUser = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_services_1.AuthServices.loginUser(req.body, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip,
    });
    const { refreshToken, ...responseData } = result;
    res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        maxAge: config_1.default.jwt.refresh_expires_in * 1000,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: 'Login successful',
        data: responseData,
    });
});
const refreshToken = (0, catchAsync_1.default)(async (req, res) => {
    const token = req.cookies.refreshToken;
    if (typeof token !== 'string') {
        throw new ApiError_1.default(http_status_1.default.UNAUTHORIZED, 'Refresh token is required');
    }
    const result = await auth_services_1.AuthServices.refreshToken(token);
    res.cookie('refreshToken', result.refreshToken, cookieOptions);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: 'Token refreshed successfully',
        data: {
            accessToken: result.accessToken,
        },
    });
});
const changePassword = (0, catchAsync_1.default)(async (req, res) => {
    await auth_services_1.AuthServices.changePassword(req.user, req.body);
    res.clearCookie('refreshToken', cookieOptions);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: 'Password changed. Please log in again',
        data: null,
    });
});
const logout = (0, catchAsync_1.default)(async (req, res) => {
    const token = req.cookies.refreshToken;
    await auth_services_1.AuthServices.logout(typeof token === 'string' ? token : undefined);
    res.clearCookie('refreshToken', cookieOptions);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: 'Logged out successfully',
        data: null,
    });
});
exports.AuthController = {
    loginUser,
    refreshToken,
    changePassword,
    logout,
};
//# sourceMappingURL=auth.controller.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_status_1 = __importDefault(require("http-status"));
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const config_1 = __importDefault(require("../../config"));
const ApiError_1 = __importDefault(require("../../errors/ApiError"));
const handleZodError_1 = __importDefault(require("../../errors/handleZodError"));
const handleClientError_1 = __importDefault(require("../../errors/handleClientError"));
const handleValidationError_1 = __importDefault(require("../../errors/handleValidationError"));
const logger_1 = require("../../shared/logger");
const globalErrorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }
    let statusCode = http_status_1.default.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong!';
    let errorMessages = [];
    if (error instanceof zod_1.ZodError) {
        const simplifiedError = (0, handleZodError_1.default)(error);
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
        errorMessages = simplifiedError.errorMessages;
    }
    else if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        const simplifiedError = (0, handleClientError_1.default)(error);
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
        errorMessages = simplifiedError.errorMessages;
    }
    else if (error instanceof client_1.Prisma.PrismaClientValidationError) {
        const simplifiedError = (0, handleValidationError_1.default)();
        statusCode = simplifiedError.statusCode;
        message = simplifiedError.message;
        errorMessages = simplifiedError.errorMessages;
    }
    else if (error instanceof ApiError_1.default) {
        statusCode = error.statusCode;
        message = error.message;
        errorMessages = [
            {
                path: '',
                message: error.message,
            },
        ];
    }
    else if (error?.type === 'entity.parse.failed') {
        statusCode = http_status_1.default.BAD_REQUEST;
        message = 'Invalid JSON request body';
    }
    else if (error?.type === 'entity.too.large') {
        statusCode = 413;
        message = 'Request body is too large';
    }
    else if (error instanceof Error && config_1.default.env === 'development') {
        message = error.message;
        errorMessages = [
            {
                path: '',
                message: error.message,
            },
        ];
    }
    if (statusCode >= 500) {
        logger_1.errorlogger.error(`${req.method} ${req.path} - ${statusCode}`);
        if (config_1.default.env === 'development') {
            console.error(error);
        }
    }
    res.status(statusCode).json({
        success: false,
        message,
        errorMessages,
        stack: config_1.default.env === 'development' ? error?.stack : undefined,
    });
};
exports.default = globalErrorHandler;
//# sourceMappingURL=globalErrorHandler.js.map
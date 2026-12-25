"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_status_1 = __importDefault(require("http-status"));
const handleClientError = (error) => {
    let statusCode = http_status_1.default.INTERNAL_SERVER_ERROR;
    let message = 'Database operation failed';
    switch (error.code) {
        case 'P2002':
            statusCode = http_status_1.default.CONFLICT;
            message = 'A record with this value already exists';
            break;
        case 'P2025':
            statusCode = http_status_1.default.NOT_FOUND;
            message = 'Record not found';
            break;
        case 'P2003':
            statusCode = http_status_1.default.CONFLICT;
            message = 'Related record constraint failed';
            break;
        case 'P2024':
            statusCode = http_status_1.default.SERVICE_UNAVAILABLE;
            message = 'Database temporarily unavailable';
            break;
    }
    return {
        statusCode,
        message,
        errorMessages: [
            {
                path: '',
                message,
            },
        ],
    };
};
exports.default = handleClientError;
//# sourceMappingURL=handleClientError.js.map
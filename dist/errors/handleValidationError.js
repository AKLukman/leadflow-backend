"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_status_1 = __importDefault(require("http-status"));
const handleValidationError = () => {
    return {
        statusCode: http_status_1.default.INTERNAL_SERVER_ERROR,
        message: 'Database validation failed',
        errorMessages: [
            {
                path: '',
                message: 'Unable to process database operation',
            },
        ],
    };
};
exports.default = handleValidationError;
//# sourceMappingURL=handleValidationError.js.map
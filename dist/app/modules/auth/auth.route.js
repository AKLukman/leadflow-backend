"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthRoutes = void 0;
const express_1 = __importDefault(require("express"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const auth_controller_1 = require("./auth.controller");
const auth_validations_1 = require("./auth.validations");
const router = express_1.default.Router();
const loginLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Try again later',
        errorMessages: [],
    },
});
const refreshLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many refresh requests',
        errorMessages: [],
    },
});
router.post('/login', loginLimiter, (0, validateRequest_1.default)(auth_validations_1.AuthValidations.loginUser), auth_controller_1.AuthController.loginUser);
router.post('/refresh-token', refreshLimiter, auth_controller_1.AuthController.refreshToken);
router.post('/change-password', (0, auth_1.default)(), (0, validateRequest_1.default)(auth_validations_1.AuthValidations.changePassword), auth_controller_1.AuthController.changePassword);
router.post('/logout', auth_controller_1.AuthController.logout);
exports.AuthRoutes = router;
//# sourceMappingURL=auth.route.js.map
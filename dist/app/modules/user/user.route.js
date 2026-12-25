"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRoutes = void 0;
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const user_controller_1 = require("./user.controller");
const user_validations_1 = require("./user.validations");
const router = express_1.default.Router();
router.post('/', (0, auth_1.default)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN), 
// requirePasswordChanged,
(0, validateRequest_1.default)(user_validations_1.UserValidations.createUser), user_controller_1.UserController.createUser);
router.get('/', (0, auth_1.default)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN), 
// requirePasswordChanged,
(0, validateRequest_1.default)(user_validations_1.UserValidations.getAllUsers), user_controller_1.UserController.getAllUsers);
router.get('/me', (0, auth_1.default)(), user_controller_1.UserController.getMyProfile);
router.patch('/me', (0, auth_1.default)(), 
// requirePasswordChanged,
(0, validateRequest_1.default)(user_validations_1.UserValidations.updateProfile), user_controller_1.UserController.updateMyProfile);
router.patch('/:id/status', (0, auth_1.default)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN), 
// requirePasswordChanged,
(0, validateRequest_1.default)(user_validations_1.UserValidations.updateUserStatus), user_controller_1.UserController.updateUserStatus);
router.get('/:id', (0, auth_1.default)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN), 
// requirePasswordChanged,
(0, validateRequest_1.default)(user_validations_1.UserValidations.getSingleUser), user_controller_1.UserController.getSingleUser);
exports.UserRoutes = router;
//# sourceMappingURL=user.route.js.map
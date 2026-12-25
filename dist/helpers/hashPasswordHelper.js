"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPasswordHelper = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const config_1 = __importDefault(require("../config"));
const hashPassword = async (password) => {
    return bcrypt_1.default.hash(password, config_1.default.bcrypt_salt_rounds);
};
const comparePassword = async (password, hashedPassword) => {
    return bcrypt_1.default.compare(password, hashedPassword);
};
exports.hashPasswordHelper = {
    hashPassword,
    comparePassword,
};
//# sourceMappingURL=hashPasswordHelper.js.map
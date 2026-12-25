"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userPublicSelect = exports.userSortableFields = exports.userFilterableFields = exports.userSearchableFields = void 0;
exports.userSearchableFields = ['name', 'email'];
exports.userFilterableFields = ['searchTerm', 'role', 'status'];
exports.userSortableFields = [
    'name',
    'email',
    'createdAt',
    'updatedAt',
    'lastLoginAt',
];
exports.userPublicSelect = {
    id: true,
    name: true,
    email: true,
    profilePhoto: true,
    role: true,
    status: true,
    needPasswordChange: true,
    lastLoginAt: true,
    createdAt: true,
    updatedAt: true,
};
//# sourceMappingURL=user.constant.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const hashPasswordHelper_1 = require("../../../helpers/hashPasswordHelper");
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const user_constant_1 = require("./user.constant");
const createUser = async (authUser, payload) => {
    if (authUser.role === client_1.UserRole.ADMIN && payload.role !== client_1.UserRole.SALES_REP) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Admins can only create sales representatives');
    }
    if (payload.role === client_1.UserRole.SUPER_ADMIN) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Cannot create a super admin');
    }
    const hashedPassword = await hashPasswordHelper_1.hashPasswordHelper.hashPassword(payload.password);
    return prisma_1.default.user.create({
        data: {
            name: payload.name,
            email: payload.email.toLowerCase(),
            password: hashedPassword,
            role: payload.role,
            needPasswordChange: true,
        },
        select: user_constant_1.userPublicSelect,
    });
};
const getAllUsers = async (filters, options) => {
    const { page, limit, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelpers.calculatePagination(options);
    const { searchTerm, role, status } = filters;
    const andConditions = [];
    if (searchTerm) {
        andConditions.push({
            OR: [
                {
                    name: {
                        contains: searchTerm,
                        mode: 'insensitive',
                    },
                },
                {
                    email: {
                        contains: searchTerm,
                        mode: 'insensitive',
                    },
                },
            ],
        });
    }
    if (role) {
        andConditions.push({ role });
    }
    if (status) {
        andConditions.push({ status });
    }
    else {
        andConditions.push({
            status: {
                not: client_1.UserStatus.DELETED,
            },
        });
    }
    const whereConditions = andConditions.length
        ? { AND: andConditions }
        : {};
    const safeSortBy = user_constant_1.userSortableFields.includes(sortBy) ? sortBy : 'createdAt';
    const [result, total] = await prisma_1.default.$transaction([
        prisma_1.default.user.findMany({
            where: whereConditions,
            skip,
            take: limit,
            orderBy: {
                [safeSortBy]: sortOrder,
            },
            select: user_constant_1.userPublicSelect,
        }),
        prisma_1.default.user.count({
            where: whereConditions,
        }),
    ]);
    return {
        meta: {
            page,
            limit,
            total,
        },
        data: result,
    };
};
const getSingleUser = async (id) => {
    return prisma_1.default.user.findUniqueOrThrow({
        where: {
            id,
        },
        select: user_constant_1.userPublicSelect,
    });
};
const getMyProfile = async (authUser) => {
    return prisma_1.default.user.findUniqueOrThrow({
        where: {
            id: authUser.userId,
        },
        select: user_constant_1.userPublicSelect,
    });
};
const updateMyProfile = async (authUser, payload) => {
    return prisma_1.default.user.update({
        where: {
            id: authUser.userId,
        },
        data: {
            name: payload.name,
            profilePhoto: payload.profilePhoto,
        },
        select: user_constant_1.userPublicSelect,
    });
};
const updateUserStatus = async (authUser, id, payload) => {
    const targetUser = await prisma_1.default.user.findUniqueOrThrow({
        where: {
            id,
        },
    });
    if (authUser.userId === id) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You cannot change your own account status');
    }
    if (targetUser.role === client_1.UserRole.SUPER_ADMIN) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Cannot change super admin status');
    }
    if (authUser.role === client_1.UserRole.ADMIN &&
        targetUser.role !== client_1.UserRole.SALES_REP) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Admins can only manage sales representatives');
    }
    if (targetUser.status === client_1.UserStatus.DELETED) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Deleted accounts cannot be modified');
    }
    return prisma_1.default.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
            where: {
                id,
            },
            data: {
                status: payload.status,
            },
            select: user_constant_1.userPublicSelect,
        });
        if (payload.status !== client_1.UserStatus.ACTIVE) {
            await tx.session.updateMany({
                where: {
                    userId: id,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });
        }
        return updatedUser;
    });
};
exports.UserServices = {
    createUser,
    getAllUsers,
    getSingleUser,
    getMyProfile,
    updateMyProfile,
    updateUserStatus,
};
//# sourceMappingURL=user.services.js.map
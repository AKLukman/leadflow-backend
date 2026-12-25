import { Prisma, UserRole, UserStatus } from '@prisma/client';

import httpStatus from 'http-status';

import ApiError from '../../../errors/ApiError';
import { hashPasswordHelper } from '../../../helpers/hashPasswordHelper';
import { paginationHelpers } from '../../../helpers/paginationHelper';

import { IAuthUser } from '../../../interfaces/common';
import { IPaginationOptions } from '../../../interfaces/pagination';

import prisma from '../../../shared/prisma';

import {
  ICreateUser,
  IUserFilterRequest,
  IUpdateProfile,
  IUpdateUserStatus,
} from './user.interface';

import { userPublicSelect, userSortableFields } from './user.constant';

const createUser = async (authUser: IAuthUser, payload: ICreateUser) => {
  if (authUser.role === UserRole.ADMIN && payload.role !== UserRole.SALES_REP) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      'Admins can only create sales representatives',
    );
  }

  if (payload.role === UserRole.SUPER_ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Cannot create a super admin');
  }

  const hashedPassword = await hashPasswordHelper.hashPassword(
    payload.password,
  );

  return prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email.toLowerCase(),
      password: hashedPassword,
      role: payload.role,
      needPasswordChange: true,
    },
    select: userPublicSelect,
  });
};

const getAllUsers = async (
  filters: IUserFilterRequest,
  options: IPaginationOptions,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelpers.calculatePagination(options);

  const { searchTerm, role, status } = filters;

  const andConditions: Prisma.UserWhereInput[] = [];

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
  } else {
    andConditions.push({
      status: {
        not: UserStatus.DELETED,
      },
    });
  }

  const whereConditions: Prisma.UserWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const safeSortBy = userSortableFields.includes(sortBy) ? sortBy : 'createdAt';

  const [result, total] = await prisma.$transaction([
    prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: {
        [safeSortBy]: sortOrder,
      },
      select: userPublicSelect,
    }),

    prisma.user.count({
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

const getSingleUser = async (id: string) => {
  return prisma.user.findUniqueOrThrow({
    where: {
      id,
    },
    select: userPublicSelect,
  });
};

const getMyProfile = async (authUser: IAuthUser) => {
  return prisma.user.findUniqueOrThrow({
    where: {
      id: authUser.userId,
    },
    select: userPublicSelect,
  });
};

const updateMyProfile = async (
  authUser: IAuthUser,
  payload: IUpdateProfile,
) => {
  return prisma.user.update({
    where: {
      id: authUser.userId,
    },
    data: {
      name: payload.name,
      profilePhoto: payload.profilePhoto,
    },
    select: userPublicSelect,
  });
};

const updateUserStatus = async (
  authUser: IAuthUser,
  id: string,
  payload: IUpdateUserStatus,
) => {
  const targetUser = await prisma.user.findUniqueOrThrow({
    where: {
      id,
    },
  });

  if (authUser.userId === id) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      'You cannot change your own account status',
    );
  }

  if (targetUser.role === UserRole.SUPER_ADMIN) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      'Cannot change super admin status',
    );
  }

  if (
    authUser.role === UserRole.ADMIN &&
    targetUser.role !== UserRole.SALES_REP
  ) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      'Admins can only manage sales representatives',
    );
  }

  if (targetUser.status === UserStatus.DELETED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      'Deleted accounts cannot be modified',
    );
  }

  return prisma.$transaction(async tx => {
    const updatedUser = await tx.user.update({
      where: {
        id,
      },
      data: {
        status: payload.status,
      },
      select: userPublicSelect,
    });

    if (payload.status !== UserStatus.ACTIVE) {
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

export const UserServices = {
  createUser,
  getAllUsers,
  getSingleUser,
  getMyProfile,
  updateMyProfile,
  updateUserStatus,
};

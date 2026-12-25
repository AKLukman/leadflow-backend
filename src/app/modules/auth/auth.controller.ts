import { CookieOptions } from 'express';
import httpStatus from 'http-status';

import config from '../../../config';
import ApiError from '../../../errors/ApiError';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';

import { AuthServices } from './auth.services';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.env === 'production',
  sameSite: 'lax',
  path: '/api/v1/auth',
};

const loginUser = catchAsync(async (req, res) => {
  const result = await AuthServices.loginUser(req.body, {
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  const { refreshToken, ...responseData } = result;

  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: config.jwt.refresh_expires_in * 1000,
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Login successful',
    data: responseData,
  });
});

const refreshToken = catchAsync(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (typeof token !== 'string') {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Refresh token is required');
  }

  const result = await AuthServices.refreshToken(token);

  res.cookie('refreshToken', result.refreshToken, cookieOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Token refreshed successfully',
    data: {
      accessToken: result.accessToken,
    },
  });
});

const changePassword = catchAsync(async (req, res) => {
  await AuthServices.changePassword(req.user!, req.body);

  res.clearCookie('refreshToken', cookieOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Password changed. Please log in again',
    data: null,
  });
});

const logout = catchAsync(async (req, res) => {
  const token = req.cookies.refreshToken;

  await AuthServices.logout(typeof token === 'string' ? token : undefined);

  res.clearCookie('refreshToken', cookieOptions);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Logged out successfully',
    data: null,
  });
});

export const AuthController = {
  loginUser,
  refreshToken,
  changePassword,
  logout,
};

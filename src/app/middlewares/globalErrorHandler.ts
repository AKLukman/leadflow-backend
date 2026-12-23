import { ErrorRequestHandler, NextFunction, Request, Response } from 'express';

import httpStatus from 'http-status';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

import config from '../../config';
import ApiError from '../../errors/ApiError';
import handleZodError from '../../errors/handleZodError';
import handleClientError from '../../errors/handleClientError';
import handleValidationError from '../../errors/handleValidationError';

import { IGenericErrorMessage } from '../../interfaces/error';
import { errorlogger } from '../../shared/logger';

const globalErrorHandler: ErrorRequestHandler = (
  error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;

  let message = 'Something went wrong!';

  let errorMessages: IGenericErrorMessage[] = [];

  if (error instanceof ZodError) {
    const simplifiedError = handleZodError(error);

    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const simplifiedError = handleClientError(error);

    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (error instanceof Prisma.PrismaClientValidationError) {
    const simplifiedError = handleValidationError();

    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;

    errorMessages = [
      {
        path: '',
        message: error.message,
      },
    ];
  } else if (error?.type === 'entity.parse.failed') {
    statusCode = httpStatus.BAD_REQUEST;
    message = 'Invalid JSON request body';
  } else if (error?.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (error instanceof Error && config.env === 'development') {
    message = error.message;

    errorMessages = [
      {
        path: '',
        message: error.message,
      },
    ];
  }

  if (statusCode >= 500) {
    errorlogger.error(`${req.method} ${req.path} - ${statusCode}`);

    if (config.env === 'development') {
      console.error(error);
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorMessages,
    stack: config.env === 'development' ? error?.stack : undefined,
  });
};

export default globalErrorHandler;

import { Prisma } from '@prisma/client';
import httpStatus from 'http-status';
import { IGenericErrorResponse } from '../interfaces/common';

const handleClientError = (
  error: Prisma.PrismaClientKnownRequestError,
): IGenericErrorResponse => {
  let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;

  let message = 'Database operation failed';

  switch (error.code) {
    case 'P2002':
      statusCode = httpStatus.CONFLICT;
      message = 'A record with this value already exists';
      break;

    case 'P2025':
      statusCode = httpStatus.NOT_FOUND;
      message = 'Record not found';
      break;

    case 'P2003':
      statusCode = httpStatus.CONFLICT;
      message = 'Related record constraint failed';
      break;

    case 'P2024':
      statusCode = httpStatus.SERVICE_UNAVAILABLE;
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

export default handleClientError;

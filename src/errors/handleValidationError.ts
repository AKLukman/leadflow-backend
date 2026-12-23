import httpStatus from 'http-status';
import { IGenericErrorResponse } from '../interfaces/common';

const handleValidationError = (): IGenericErrorResponse => {
  return {
    statusCode: httpStatus.INTERNAL_SERVER_ERROR,
    message: 'Database validation failed',
    errorMessages: [
      {
        path: '',
        message: 'Unable to process database operation',
      },
    ],
  };
};

export default handleValidationError;

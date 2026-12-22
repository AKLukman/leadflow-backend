import cors from 'cors';
import express, { Application, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import httpStatus from 'http-status';

import config from './config';
import routes from './app/routes';
import globalErrorHandler from './app/middlewares/globalErrorHandler';
import notFound from './app/middlewares/notFound';
import sendResponse from './shared/sendResponse';

const app: Application = express();

// Security
app.use(helmet());

app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
  }),
);

// Parsers
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Application routes
app.use('/api/v1', routes);

// Health check
app.get('/test', (req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'LeadFlow AI server is running!',
  });
});

// Handle not found
app.use(notFound);

// Global error handler
app.use(globalErrorHandler);

export default app;

import { Server } from 'http';

import app from './app';
import config from './config';
import prisma from './shared/prisma';
import { logger, errorlogger } from './shared/logger';

async function bootstrap() {
  await prisma.$connect();

  logger.info('Database connected successfully');

  const server: Server = app.listen(config.port, () => {
    logger.info(`LeadFlow AI server running on port ${config.port}`);
  });

  let isShuttingDown = false;

  const exitHandler = (exitCode: number) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    const timeout = setTimeout(() => {
      process.exit(1);
    }, 10000);

    timeout.unref();

    server.close(async error => {
      try {
        await prisma.$disconnect();

        if (error) {
          errorlogger.error('Failed to close server');
          process.exit(1);
        }

        logger.info('Database disconnected');
        logger.info('Server closed');

        clearTimeout(timeout);

        process.exit(exitCode);
      } catch {
        errorlogger.error('Failed to disconnect database');

        process.exit(1);
      }
    });
  };

  const unexpectedErrorHandler = (error: unknown) => {
    errorlogger.error('Unexpected server error');

    if (config.env === 'development') {
      console.error(error);
    }

    exitHandler(1);
  };

  process.on('uncaughtException', unexpectedErrorHandler);

  process.on('unhandledRejection', unexpectedErrorHandler);

  process.on('SIGTERM', () => exitHandler(0));
  process.on('SIGINT', () => exitHandler(0));
}

bootstrap().catch(async error => {
  errorlogger.error('Failed to start server');

  if (config.env === 'development') {
    console.error(error);
  }

  await prisma.$disconnect().catch(() => undefined);

  process.exit(1);
});

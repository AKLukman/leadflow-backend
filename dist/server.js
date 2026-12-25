"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const config_1 = __importDefault(require("./config"));
const prisma_1 = __importDefault(require("./shared/prisma"));
const logger_1 = require("./shared/logger");
async function bootstrap() {
    await prisma_1.default.$connect();
    logger_1.logger.info('Database connected successfully');
    const server = app_1.default.listen(config_1.default.port, () => {
        logger_1.logger.info(`LeadFlow AI server running on port ${config_1.default.port}`);
    });
    let isShuttingDown = false;
    const exitHandler = (exitCode) => {
        if (isShuttingDown)
            return;
        isShuttingDown = true;
        const timeout = setTimeout(() => {
            process.exit(1);
        }, 10000);
        timeout.unref();
        server.close(async (error) => {
            try {
                await prisma_1.default.$disconnect();
                if (error) {
                    logger_1.errorlogger.error('Failed to close server');
                    process.exit(1);
                }
                logger_1.logger.info('Database disconnected');
                logger_1.logger.info('Server closed');
                clearTimeout(timeout);
                process.exit(exitCode);
            }
            catch {
                logger_1.errorlogger.error('Failed to disconnect database');
                process.exit(1);
            }
        });
    };
    const unexpectedErrorHandler = (error) => {
        logger_1.errorlogger.error('Unexpected server error');
        if (config_1.default.env === 'development') {
            console.error(error);
        }
        exitHandler(1);
    };
    process.on('uncaughtException', unexpectedErrorHandler);
    process.on('unhandledRejection', unexpectedErrorHandler);
    process.on('SIGTERM', () => exitHandler(0));
    process.on('SIGINT', () => exitHandler(0));
}
bootstrap().catch(async (error) => {
    logger_1.errorlogger.error('Failed to start server');
    if (config_1.default.env === 'development') {
        console.error(error);
    }
    await prisma_1.default.$disconnect().catch(() => undefined);
    process.exit(1);
});
//# sourceMappingURL=server.js.map
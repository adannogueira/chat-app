import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { LokiLoggerService } from '@/logger/loki-logger.service';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LokiLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : exception instanceof Error
        ? exception.message
        : 'Internal server error';

    const stack =
      exception instanceof Error ? exception.stack : undefined;

    if (status >= 400) {
      const errorContext = {
        path: request.url,
        method: request.method,
        statusCode: status,
        user: (request as any).user?.id,
      };

      if (status >= 500) {
        this.logger.error(
          `${request.method} ${request.url} - ${message}`,
          stack,
          JSON.stringify(errorContext),
        );
      } else if (status >= 400) {
        this.logger.warn(
          `${request.method} ${request.url} - ${message} (${status})`,
          JSON.stringify(errorContext),
        );
      }
    }

    response.status(status).json({
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}

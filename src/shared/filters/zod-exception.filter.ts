import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
} from '@nestjs/common';
import { ZodError } from 'zod';
import type { Response } from 'express';

@Catch(ZodError)
export class ZodExceptionFilter implements ExceptionFilter {
  catch(exception: ZodError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const errors = exception.issues.map((error) => ({
      path: error.path.join('.'),
      message: error.message,
    }));
    response.status(422).json({
      errors,
      message: 'Validation failed.',
      statusCode: 422,
    });
  }
}

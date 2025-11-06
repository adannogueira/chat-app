import { HttpStatus } from '@nestjs/common';
import { ApplicationError } from '@shared/application.error';

export class UnauthorizedError extends ApplicationError {
  constructor(message: string) {
    super({
      code: HttpStatus.UNAUTHORIZED,
      message,
    });
  }
}
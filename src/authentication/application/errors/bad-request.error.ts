import { HttpStatus } from '@nestjs/common';
import { ApplicationError } from '@shared/application.error';

export class BadRequestError extends ApplicationError {
  constructor(message: string) {
    super({
      code: HttpStatus.BAD_REQUEST,
      message,
    });
  }
}
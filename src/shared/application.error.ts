import { HttpException } from '@nestjs/common';

export class ApplicationError extends HttpException {
  readonly code: number;
  readonly error: unknown;

  constructor({
    message,
    code,
    originalError,
  }: {
    message: string;
    code: number;
    originalError?: unknown;
  }) {
    super(message, code);
    this.message = message;
    this.code = code;
    this.error = originalError;
  }
}

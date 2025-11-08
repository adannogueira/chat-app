import type { UserDTO } from '@/authentication/application/authentication.service';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export const AuthUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest() as AuthenticatedRequest;
    return request.user;
  },
);

export interface AuthenticatedRequest extends Request {
  user: UserDTO;
}

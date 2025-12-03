import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const UserRole = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();

    if (request['userRole']) {
      return request['userRole'];
    }

    if (request.user && (request.user as any).role) {
      return (request.user as any).role;
    }

    return 'anonymous';
  },
);

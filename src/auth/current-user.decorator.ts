import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestConusuario } from './auth.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestConusuario>().user,
);

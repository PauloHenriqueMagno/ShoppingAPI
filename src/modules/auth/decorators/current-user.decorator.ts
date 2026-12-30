import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserEntity } from '@/modules/user/infra/persistence/entities/user.orm.entity';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserEntity => {
    const request = context.switchToHttp().getRequest<{ user: UserEntity }>();
    return request.user;
  },
);

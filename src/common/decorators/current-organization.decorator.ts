import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedOrganization {
  id: string;
  email: string;
  name: string;
}

/**
 * Extracts the authenticated organization attached by JwtStrategy from req.user.
 */
export const CurrentOrganization = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedOrganization => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthenticatedOrganization }>();
    return request.user;
  },
);

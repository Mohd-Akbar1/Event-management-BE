import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedOrganization } from '../../common/decorators/current-organization.decorator';
import { OrganizationsService } from '../../organizations/organizations.service';

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly organizationsService: OrganizationsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedOrganization> {
    const org = await this.organizationsService.findById(payload.sub);
    if (!org) {
      throw new UnauthorizedException(
        'Organization account no longer exists or token is invalid.',
      );
    }

    return {
      id: org.id,
      email: org.email,
      name: org.name,
    };
  }
}

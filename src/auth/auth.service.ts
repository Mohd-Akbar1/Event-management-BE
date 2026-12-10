import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Organization } from '../organizations/entities/organization.entity';
import {
  OrganizationsService,
  SanitizedOrganization,
} from '../organizations/organizations.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthSessionResponse {
  token: string;
  expiresAt: string;
  rememberMe: boolean;
  organization: SanitizedOrganization;
}

const SALT_ROUNDS = 10;
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;
const ONE_DAY_SECONDS = 24 * 60 * 60;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
    private readonly organizationsService: OrganizationsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private parseDurationSeconds(rawDuration: string): number {
    const trimmed = rawDuration.trim().toLowerCase();
    const match = /^(\d+)([smhd]?)$/.exec(trimmed);
    if (!match) {
      return ONE_DAY_SECONDS;
    }
    const value = Number(match[1]);
    const unit = match[2] || 's';
    switch (unit) {
      case 'd':
        return value * 24 * 60 * 60;
      case 'h':
        return value * 60 * 60;
      case 'm':
        return value * 60;
      default:
        return value;
    }
  }

  private createSessionResponse(
    org: Organization,
    rememberMe: boolean,
  ): AuthSessionResponse {
    const defaultExpiry = this.configService.get<string>(
      'JWT_EXPIRES_IN',
      '1d',
    );
    const expiresInSeconds = rememberMe
      ? THIRTY_DAYS_SECONDS
      : this.parseDurationSeconds(defaultExpiry);

    const token = this.jwtService.sign(
      { sub: org.id, email: org.email },
      { expiresIn: expiresInSeconds },
    );

    const expiresAt = new Date(
      Date.now() + expiresInSeconds * 1000,
    ).toISOString();

    return {
      token,
      expiresAt,
      rememberMe,
      organization: this.organizationsService.sanitize(org),
    };
  }

  async register(
    dto: RegisterDto,
    uploadedLogoUrl?: string,
  ): Promise<AuthSessionResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.organizationRepo
      .createQueryBuilder('org')
      .where('LOWER(org.email) = :email', { email: normalizedEmail })
      .getOne();

    if (existing) {
      throw new ConflictException(
        'An organization with this email address already exists.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const newOrg = this.organizationRepo.create({
      name: dto.name.trim(),
      email: normalizedEmail,
      phone: dto.phone.trim(),
      passwordHash,
      logoUrl: uploadedLogoUrl || dto.logoUrl || null,
      description: dto.description.trim(),
    });

    const saved = await this.organizationRepo.save(newOrg);
    return this.createSessionResponse(saved, true);
  }

  async login(dto: LoginDto): Promise<AuthSessionResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const org =
      await this.organizationsService.findByEmailWithPassword(normalizedEmail);

    if (!org) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      org.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.createSessionResponse(org, Boolean(dto.rememberMe));
  }

  async getMe(organizationId: string): Promise<SanitizedOrganization> {
    return this.organizationsService.getMyProfile(organizationId);
  }
}

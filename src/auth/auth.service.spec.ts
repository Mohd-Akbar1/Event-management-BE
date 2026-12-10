import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Organization } from '../organizations/entities/organization.entity';
import { OrganizationsService } from '../organizations/organizations.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };

  const mockOrgRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
    create: jest.fn((data: Partial<Organization>) => ({
      id: 'org-uuid-1',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    })),
    save: jest.fn((org: Organization) => Promise.resolve(org)),
  };

  const mockOrganizationsService = {
    sanitize: jest.fn((org: Organization) => ({
      id: org.id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      logoUrl: org.logoUrl,
      description: org.description,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
    })),
    findByEmailWithPassword: jest.fn(),
    getMyProfile: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(() => 'signed-jwt-token'),
  };

  const mockConfigService = {
    get: jest.fn((_key: string, defaultValue?: string) => defaultValue),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(Organization), useValue: mockOrgRepo },
        { provide: OrganizationsService, useValue: mockOrganizationsService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  it('registers a new organization with hashed password and returns sanitized session', async () => {
    mockQueryBuilder.getOne.mockResolvedValue(null);

    const res = await authService.register({
      name: 'Horizon Tech',
      email: 'Team@Horizon.io ',
      phone: '+1 415 555 0100',
      password: 'Password123!',
      description: 'Developer conferences and technical workshops.',
    });

    expect(res.token).toBe('signed-jwt-token');
    expect(res.organization.email).toBe('team@horizon.io');
    expect(
      (res.organization as unknown as Record<string, unknown>).passwordHash,
    ).toBeUndefined();

    const createdArg = mockOrgRepo.create.mock.calls[0][0];
    expect(createdArg.passwordHash).toBeDefined();
    expect(createdArg.passwordHash).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', createdArg.passwordHash!)).toBe(
      true,
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    mockQueryBuilder.getOne.mockResolvedValue({ id: 'existing-org' });

    await expect(
      authService.register({
        name: 'Horizon Tech',
        email: 'demo@eventflow.io',
        phone: '+1 415 555 0100',
        password: 'Password123!',
        description: 'Developer conferences and technical workshops.',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid login password with UnauthorizedException', async () => {
    const passwordHash = await bcrypt.hash('CorrectPass123', 10);
    mockOrganizationsService.findByEmailWithPassword.mockResolvedValue({
      id: 'org-1',
      email: 'demo@eventflow.io',
      passwordHash,
    });

    await expect(
      authService.login({
        email: 'demo@eventflow.io',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('logs in valid organization and respects rememberMe expiry', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    mockOrganizationsService.findByEmailWithPassword.mockResolvedValue({
      id: 'org-1',
      name: 'Acme Tech',
      email: 'demo@eventflow.io',
      phone: '+1 415 890 4410',
      logoUrl: null,
      description: 'Tech events',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const session = await authService.login({
      email: 'demo@eventflow.io',
      password: 'Password123!',
      rememberMe: true,
    });

    expect(session.token).toBe('signed-jwt-token');
    expect(session.rememberMe).toBe(true);
    expect(mockJwtService.sign).toHaveBeenCalledWith(
      { sub: 'org-1', email: 'demo@eventflow.io' },
      { expiresIn: 30 * 24 * 60 * 60 },
    );
  });
});

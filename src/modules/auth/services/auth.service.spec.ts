import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthIdentityEntity } from '@/modules/user/infra/persistence/entities/auth-identity.orm.entity';
import { UserEntity } from '@/modules/user/infra/persistence/entities/user.orm.entity';
import { RefreshTokenEntity } from '../domain/entities/refresh-token.orm.entity';
import { AppleTokenVerifier } from './apple-token.verifier';
import { AuthService } from './auth.service';
import { GoogleTokenVerifier } from './google-token.verifier';

describe('AuthService', () => {
  const usersRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const identitiesRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const refreshTokensRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };
  const googleTokenVerifier = { verify: jest.fn() };
  const appleTokenVerifier = { verify: jest.fn() };
  const jwtService = { signAsync: jest.fn() };

  let service: AuthService;

  const user: UserEntity = {
    id: 'user-1',
    name: 'Paulo',
    email: 'paulo@example.com',
    identities: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    jwtService.signAsync.mockResolvedValue('access-token');
    refreshTokensRepository.create.mockImplementation(value => value);
    refreshTokensRepository.save.mockImplementation(async value => value);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('7d') },
        },
        { provide: GoogleTokenVerifier, useValue: googleTokenVerifier },
        { provide: AppleTokenVerifier, useValue: appleTokenVerifier },
        { provide: getRepositoryToken(UserEntity), useValue: usersRepository },
        { provide: getRepositoryToken(AuthIdentityEntity), useValue: identitiesRepository },
        { provide: getRepositoryToken(RefreshTokenEntity), useValue: refreshTokensRepository },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('creates a user on the first Google login', async () => {
    googleTokenVerifier.verify.mockResolvedValue({
      subject: 'google-sub',
      email: 'paulo@example.com',
      name: 'Paulo',
    });
    identitiesRepository.findOne.mockResolvedValue(null);
    usersRepository.findOne.mockResolvedValue(null);
    usersRepository.create.mockImplementation(value => value);
    usersRepository.save.mockResolvedValue(user);
    identitiesRepository.create.mockImplementation(value => value);
    identitiesRepository.save.mockResolvedValue({});

    const result = await service.loginWithGoogle('google-id-token');

    expect(usersRepository.create).toHaveBeenCalledWith({
      name: 'Paulo',
      email: 'paulo@example.com',
    });
    expect(result.accessToken).toBe('access-token');
    expect(result.user).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
    });
    expect(typeof result.refreshToken).toBe('string');
  });

  it('keeps the stored profile on a later Google login', async () => {
    googleTokenVerifier.verify.mockResolvedValue({
      subject: 'google-sub',
      email: 'other@example.com',
      name: 'Other Name',
    });
    identitiesRepository.findOne.mockResolvedValue({ user });

    const result = await service.loginWithGoogle('google-id-token');

    expect(usersRepository.save).not.toHaveBeenCalled();
    expect(result.user.email).toBe('paulo@example.com');
    expect(result.user.name).toBe('Paulo');
  });

  it('does not copy an email already used by another account', async () => {
    appleTokenVerifier.verify.mockResolvedValue({
      subject: 'apple-sub',
      email: 'paulo@example.com',
    });
    identitiesRepository.findOne.mockResolvedValue(null);
    usersRepository.findOne.mockResolvedValue(user);
    usersRepository.create.mockImplementation(value => value);
    usersRepository.save.mockImplementation(async value => ({ ...user, ...value, id: 'user-2' }));
    identitiesRepository.create.mockImplementation(value => value);
    identitiesRepository.save.mockResolvedValue({});

    await service.loginWithApple('apple-identity-token', 'Paulo', 'paulo@example.com');

    expect(usersRepository.create).toHaveBeenCalledWith({
      name: 'Paulo',
      email: null,
    });
  });

  it('rejects an expired refresh token', async () => {
    refreshTokensRepository.findOne.mockResolvedValue({
      userId: user.id,
      revoked: false,
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(service.refresh('refresh-token')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

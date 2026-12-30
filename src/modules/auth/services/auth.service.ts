import { createHash, randomBytes } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuthIdentityEntity,
  AuthProvider,
} from '@/modules/user/infra/persistence/entities/auth-identity.orm.entity';
import { UserResponseDto } from '@/modules/user/presentation/dto/user-response.dto';
import { UserEntity } from '@/modules/user/infra/persistence/entities/user.orm.entity';
import { AuthResponseDto } from '../domain/dto/auth-response.dto';
import { RefreshTokenEntity } from '../domain/entities/refresh-token.orm.entity';
import { AppleTokenVerifier } from './apple-token.verifier';
import { GoogleTokenVerifier } from './google-token.verifier';
import { expiresAtFromNow } from './token-duration';

type ProviderProfile = {
  provider: AuthProvider;
  subject: string;
  email: string | null;
  name: string | null;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly googleTokenVerifier: GoogleTokenVerifier,
    private readonly appleTokenVerifier: AppleTokenVerifier,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(AuthIdentityEntity)
    private readonly identitiesRepository: Repository<AuthIdentityEntity>,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokensRepository: Repository<RefreshTokenEntity>,
  ) {}

  async loginWithGoogle(idToken: string): Promise<AuthResponseDto> {
    const identity = await this.googleTokenVerifier.verify(idToken);

    return this.loginWithIdentity({
      provider: 'google',
      subject: identity.subject,
      email: identity.email,
      name: identity.name,
    });
  }

  async loginWithApple(
    identityToken: string,
    name?: string,
    email?: string,
  ): Promise<AuthResponseDto> {
    const identity = await this.appleTokenVerifier.verify(identityToken);

    return this.loginWithIdentity({
      provider: 'apple',
      subject: identity.subject,
      email: email || identity.email,
      name: name || null,
    });
  }

  async refresh(refreshToken: string): Promise<AuthResponseDto> {
    const stored = await this.findActiveRefreshToken(refreshToken);
    stored.revoked = true;
    await this.refreshTokensRepository.save(stored);

    const user = await this.usersRepository.findOne({ where: { id: stored.userId } });

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<void> {
    const stored = await this.refreshTokensRepository.findOne({
      where: { tokenHash: this.hashToken(refreshToken) },
    });

    if (!stored || stored.revoked) {
      return;
    }

    stored.revoked = true;
    await this.refreshTokensRepository.save(stored);
  }

  private async loginWithIdentity(profile: ProviderProfile): Promise<AuthResponseDto> {
    const existingIdentity = await this.identitiesRepository.findOne({
      where: { provider: profile.provider, providerSubject: profile.subject },
      relations: ['user'],
    });

    if (existingIdentity?.user) {
      // Later logins keep the stored profile name and email.
      return this.issueTokens(existingIdentity.user);
    }

    const user = this.usersRepository.create({
      name: profile.name,
      email: await this.availableEmail(profile.email),
    });
    const savedUser = await this.usersRepository.save(user);

    const identity = this.identitiesRepository.create({
      userId: savedUser.id,
      provider: profile.provider,
      providerSubject: profile.subject,
    });
    await this.identitiesRepository.save(identity);

    return this.issueTokens(savedUser);
  }

  private async availableEmail(email: string | null): Promise<string | null> {
    if (!email) {
      return null;
    }

    const existing = await this.usersRepository.findOne({ where: { email } });
    // Keep Google and Apple accounts separate when they share an email.
    return existing ? null : email;
  }

  private async issueTokens(user: UserEntity): Promise<AuthResponseDto> {
    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    const refreshToken = randomBytes(48).toString('hex');
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn') || '7d';

    const stored = this.refreshTokensRepository.create({
      userId: user.id,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: expiresAtFromNow(refreshExpiresIn),
      revoked: false,
    });
    await this.refreshTokensRepository.save(stored);

    return {
      accessToken,
      refreshToken,
      user: UserResponseDto.fromEntity(user),
    };
  }

  private async findActiveRefreshToken(refreshToken: string): Promise<RefreshTokenEntity> {
    const stored = await this.refreshTokensRepository.findOne({
      where: { tokenHash: this.hashToken(refreshToken) },
    });

    if (!stored || stored.revoked || stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return stored;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}

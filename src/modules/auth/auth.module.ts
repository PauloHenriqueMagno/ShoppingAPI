import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthIdentityEntity } from '@/modules/user/infra/persistence/entities/auth-identity.orm.entity';
import { UserEntity } from '@/modules/user/infra/persistence/entities/user.orm.entity';
import { AuthController } from './controllers/auth.controller';
import { RefreshTokenEntity } from './domain/entities/refresh-token.orm.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AppleTokenVerifier } from './services/apple-token.verifier';
import { AuthService } from './services/auth.service';
import { GoogleTokenVerifier } from './services/google-token.verifier';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule,
    ConfigModule,
    TypeOrmModule.forFeature([UserEntity, AuthIdentityEntity, RefreshTokenEntity]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('jwt.secret'),
        signOptions: {
          expiresIn: configService.get<string>('jwt.expiresIn') || '24h',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, GoogleTokenVerifier, AppleTokenVerifier, JwtStrategy, JwtAuthGuard],
  exports: [JwtAuthGuard, JwtModule, PassportModule],
})
export class AuthModule {}

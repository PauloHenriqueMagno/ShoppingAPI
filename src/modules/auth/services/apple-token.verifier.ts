import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type AppleIdentity = {
  subject: string;
  email: string | null;
};

// jose is ESM-only. Load it at runtime so Jest can import this file as CommonJS.
const loadJose = () => import('jose');

let appleJwks: ReturnType<typeof import('jose').createRemoteJWKSet> | undefined;

@Injectable()
export class AppleTokenVerifier {
  constructor(private readonly configService: ConfigService) {}

  async verify(identityToken: string): Promise<AppleIdentity> {
    const audience = this.configService.get<string[]>('apple.clientIds') || [];

    try {
      const { createRemoteJWKSet, jwtVerify } = await loadJose();
      appleJwks ??= createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

      const { payload } = await jwtVerify(identityToken, appleJwks, {
        issuer: 'https://appleid.apple.com',
        audience,
      });

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new UnauthorizedException('Invalid Apple token');
      }

      const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : null;

      return {
        subject: payload.sub,
        email: email || null,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException('Invalid Apple token');
    }
  }
}

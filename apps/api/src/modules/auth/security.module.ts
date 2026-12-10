import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { JwtAuthGuard } from './jwt-auth.guard';
import { PasswordService } from './password.service';
import { RefreshTokenService } from './refresh-token.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          issuer: 'learnit-api',
          audience: 'learnit-client',
        },
        verifyOptions: {
          issuer: 'learnit-api',
          audience: 'learnit-client',
        },
      }),
    }),
  ],
  providers: [JwtAuthGuard, PasswordService, RefreshTokenService],
  exports: [JwtModule, JwtAuthGuard, PasswordService, RefreshTokenService],
})
export class SecurityModule {}

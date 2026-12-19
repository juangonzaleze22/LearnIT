import { Module } from '@nestjs/common';

import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleAuthController } from './google-auth.controller';
import { GoogleOAuthService } from './google-oauth.service';
import { LoginAttemptService } from './login-attempt.service';

@Module({
  imports: [UsersModule],
  controllers: [AuthController, GoogleAuthController],
  providers: [AuthService, GoogleOAuthService, LoginAttemptService],
})
export class AuthModule {}

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppThrottlerGuard } from './common/security/app-throttler.guard';
import { UsageModule } from './common/usage/usage.module';
import { WsRateLimitModule } from './common/websocket/ws-rate-limit.module';
import { validateEnvironment } from './config/env.validation';
import { ArenaModule } from './modules/arena/arena.module';
import { AuthModule } from './modules/auth/auth.module';
import { SecurityModule } from './modules/auth/security.module';
import { CurriculumModule } from './modules/curriculum/curriculum.module';
import { HealthModule } from './modules/health/health.module';
import { LibraryModule } from './modules/library/library.module';
import { PlacementModule } from './modules/placement/placement.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { ScenePracticeModule } from './modules/scene-practice/scene-practice.module';
import { SpeakingArenaModule } from './modules/speaking-arena/speaking-arena.module';
import { ScenesModule } from './modules/scenes/scenes.module';
import { UsersModule } from './modules/users/users.module';
import { VocabularyModule } from './modules/vocabulary/vocabulary.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env'],
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: 'default',
          ttl: 60_000,
          limit: config.get<number>('THROTTLE_DEFAULT_LIMIT', 180),
        },
        {
          name: 'hourly',
          ttl: 60 * 60 * 1000,
          limit: 100_000,
        },
      ],
    }),
    UsageModule,
    WsRateLimitModule,
    PrismaModule,
    SecurityModule,
    UsersModule,
    AuthModule,
    CurriculumModule,
    LibraryModule,
    PlacementModule,
    ReviewsModule,
    ScenesModule,
    ScenePracticeModule,
    VocabularyModule,
    ArenaModule,
    SpeakingArenaModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
  ],
})
export class AppModule {}

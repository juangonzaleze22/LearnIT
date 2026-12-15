import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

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
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 120,
      },
    ]),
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
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

import { plainToInstance, Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

class EnvironmentVariables {
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  @IsNotEmpty()
  APP_VERSION = '0.1.0';

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  CLIENT_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173';

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(60)
  @Max(3600)
  ACCESS_TOKEN_TTL_SECONDS = 900;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(90)
  REFRESH_TOKEN_TTL_DAYS = 30;

  @IsOptional()
  @IsString()
  COOKIE_DOMAIN?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  @IsString()
  GOOGLE_REDIRECT_URI = 'http://localhost:5173/api/auth/google/callback';

  @IsString()
  WEB_APP_URL = 'http://localhost:5173';

  @IsOptional()
  @IsString()
  CARTESIA_API_KEY?: string;

  @IsOptional()
  @IsString()
  AZURE_SPEECH_REGION?: string;

  @IsIn(['auto', 'real', 'mock'])
  VOICE_PROVIDER_MODE: 'auto' | 'real' | 'mock' = 'auto';

  @IsIn(['gemini', 'cartesia'])
  TTS_PROVIDER: 'gemini' | 'cartesia' = 'gemini';

  @IsString()
  GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

  @IsString()
  GEMINI_TTS_VOICE = 'Sulafat';

  @IsString()
  GEMINI_TTS_STYLE = 'warm and friendly';

  @IsString()
  GEMINI_CHAT_MODEL = 'gemini-3.5-flash-lite';

  @IsString()
  GEMINI_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

  @IsString()
  GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

  @IsString()
  CARTESIA_TTS_MODEL = 'sonic-3.6';

  @IsOptional()
  @IsString()
  CARTESIA_VOICE_ID?: string;

  @IsString()
  CARTESIA_ENGLISH_LOCALE = 'en-US';

  @IsString()
  CARTESIA_SPANISH_LOCALE = 'es-MX';

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(5000)
  TTS_CACHE_MAX_ENTRIES = 200;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(10080)
  TTS_CACHE_TTL_MINUTES = 720;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(5)
  @Max(720)
  ARENA_ROOM_TTL_MINUTES = 120;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(2)
  @Max(8)
  ARENA_MAX_PLAYERS = 8;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(2)
  @Max(4)
  SPEAKING_ARENA_MAX_PLAYERS = 4;

  @IsOptional()
  @IsString()
  SPEAKING_AUDIO_DIR?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(5)
  TRUST_PROXY?: number;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(5000)
  THROTTLE_DEFAULT_LIMIT = 180;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(1000)
  THROTTLE_LIMIT_MULTIPLIER = 1;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(120)
  LOGIN_MAX_FAILURES = 5;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(120)
  LOGIN_LOCK_MINUTES = 15;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(10000)
  AI_DAILY_CALL_LIMIT = 150;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(10000000)
  TTS_DAILY_CHAR_LIMIT = 30000;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(86400)
  TRANSCRIBE_DAILY_SECONDS = 1800;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  return validatedConfig;
}

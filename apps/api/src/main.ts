import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { ConfiguredIoAdapter } from './common/configured-io.adapter';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { NodeEnvironment } from './config/env.validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, bodyParser: false });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  const nodeEnv = config.get<NodeEnvironment>('NODE_ENV', NodeEnvironment.Development);
  const port = config.get<number>('PORT', 3000);
  const allowedOrigins = config
    .get<string>('CLIENT_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const trustProxy =
    config.get<number>('TRUST_PROXY') ??
    (nodeEnv === NodeEnvironment.Production ? 1 : 0);
  const httpAdapter = app.getHttpAdapter().getInstance();

  httpAdapter.set('trust proxy', trustProxy);
  httpAdapter.disable('x-powered-by');
  app.use(json({ limit: '100kb' }));
  app.use(urlencoded({ extended: true, limit: '100kb', parameterLimit: 100 }));
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Client-Platform', 'X-Device-Id'],
  });
  app.use(cookieParser());
  app.useWebSocketAdapter(new ConfiguredIoAdapter(app, allowedOrigins));
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  if (nodeEnv !== NodeEnvironment.Production) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('LearnIt API')
      .setDescription('API de aprendizaje de ingles con conversacion y pronunciacion')
      .setVersion(config.get<string>('APP_VERSION', '0.1.0'))
      .addBearerAuth()
      .addCookieAuth('learnit_refresh')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);

    SwaggerModule.setup('api/docs', app, document, {
      customSiteTitle: 'LearnIt API',
    });
  }

  await app.listen(port, '0.0.0.0');
  logger.log(`API listening on http://localhost:${port}/api`);
}

void bootstrap();

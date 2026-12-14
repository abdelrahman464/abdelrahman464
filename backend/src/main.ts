import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import 'reflect-metadata';
import { configureApp } from './app.setup';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  await configureApp(app);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  const secret = config.getOrThrow<string>('JWT_SECRET');
  if (secret.includes('not-for-production')) {
    logger.warn('JWT_SECRET is a local development value. Set a unique secret before a shared deployment.');
  }
  const port = Number(config.get('PORT') ?? 3000);
  await app.listen(port, '0.0.0.0');
  logger.log(`Listening on port ${port}`);
}

if (require.main === module) {
  void bootstrap();
}

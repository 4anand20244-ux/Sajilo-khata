import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { OFFLINE, dataDir, spaFallback } from './common/offline';

async function bootstrap() {
  if (OFFLINE) {
    // Desktop .exe: local data dir holds DB + license + uploads.
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.mkdirSync(`${dataDir()}/uploads`, { recursive: true });
  }

  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (OFFLINE) {
    // Offline .exe: same-origin API under /api, frontend served statically.
    // Single PC only — bind to localhost.
    app.setGlobalPrefix('api');
    const clientDir = process.env.OFFLINE_CLIENT_DIR || path.join(__dirname, '..', 'client');
    app.use(spaFallback(clientDir));
    const port = Number(process.env.PORT || 3355);
    await app.listen(port, '127.0.0.1');
    console.log(`Sajilo Pharmacy (offline) running on 127.0.0.1:${port}`);
    return;
  }

  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:5173',
  ].filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  })

  await app.listen(process.env.PORT || 3000);

  console.log(`Server running on port ${process.env.PORT || 3000}`);
}
bootstrap();

import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { types } from 'pg';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { getJwtSecret } from './config/security.config';

// BIGINT ids come back from pg as strings; keep them numeric to match the Spring API's JSON.
types.setTypeParser(20, (value: string) => parseInt(value, 10));

async function bootstrap() {
  getJwtSecret(); // fail fast if JWT_SECRET is missing or weak

  const app = await NestFactory.create(AppModule);

  // Security headers. Same set as the Spring API: CSP, nosniff, frame-ancestors/X-Frame-Options DENY,
  // HSTS, Referrer-Policy no-referrer, COOP/CORP same-origin. X-Powered-By is removed.
  app.use(
    helmet({
      // Keep identical to CONTENT_SECURITY_POLICY in the Spring API's SecurityConfig.
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          objectSrc: ["'none'"],
          imgSrc: ["'self'", 'data:'],
          styleSrc: ["'self'", "'unsafe-inline'"], // Swagger UI
          frameAncestors: ["'none'"],
        },
      },
      frameguard: { action: 'deny' },
      strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true, preload: false },
    }),
  );
  // Same values Spring Security sends by default, so both APIs answer identically.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/docs')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  // Set SWAGGER_ENABLED=false to hide the API docs (same switch in the Spring API).
  if (process.env.SWAGGER_ENABLED !== 'false') {
    const config = new DocumentBuilder()
      .setTitle('TaskFlow Lite API (Nest.js)')
      .setDescription('API documentation for project and task management')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          in: 'header',
        },
        'bearerAuth',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(process.env.PORT || 3000);
}
bootstrap();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import methodOverride from 'method-override';
import { join } from 'node:path';
import { engine } from 'express-handlebars';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service';
import { UnauthorizedExceptionFilter } from './common/filters/unautorized.filter';
import { BookNotAvailableFilter } from './common/filters/book-not-available.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const port = process.env.PORT ?? 3000;

  app.use(cookieParser());
  app.use(methodOverride('_method'));
  app.use(require('express').urlencoded({ extended: true }));
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const jwtService = app.get(JwtService, { strict: false });
  const configService = app.get(ConfigService, { strict: false });
  const prismaService = app.get(PrismaService, { strict: false });
  app.use(async (req: any, res: any, next: any) => {
    res.locals.currentYear = new Date().getFullYear();
    const token = req.cookies?.accessToken;
    if (token) {
      try {
        const payload = await jwtService.verifyAsync(token, {
          secret: configService.get('JWT_ACCESS_SECRET'),
        });
        const u = await prismaService.user.findUnique({
          where: { id: payload.id },
          select: { id: true, fullName: true, email: true, role: true },
        });
        if (u) res.locals.user = u;
      } catch {}
    }
    next();
  });

  app.engine(
    'hbs',
    engine({
      extname: '.hbs',
      defaultLayout: 'main',
      layoutsDir: join(process.cwd(), 'views', 'layouts'),
      partialsDir: join(process.cwd(), 'views', 'partials'),
      helpers: {
        eq: (a: any, b: any) => a === b,
        gt: (a: any, b: any) => a > b,
      },
    }),
  );
  app.useGlobalFilters(
    new UnauthorizedExceptionFilter(),
    new BookNotAvailableFilter(),
  );

  app.setBaseViewsDir(join(process.cwd(), 'views'));
  app.setViewEngine('hbs');

  const config = new DocumentBuilder()
    .setTitle('Smart Library API')
    .setDescription('Smart Library Management System API')
    .setVersion('1.0')
    .addCookieAuth('accessToken')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port, () => {
    console.log(`listening on http://localhost:${port}`);
    console.log(`Swagger: http://localhost:${port}/api/docs`);
  });
}
bootstrap();

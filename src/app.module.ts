import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { BooksModule } from './modules/books/books.module';
import { BorrowsModule } from './modules/borrows/borrows.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { MailModule } from './modules/mail/mail.module';
import { TelegramModule } from './telegram/telegram.module';
import { MinioModule } from './common/minio/minio.module';
import { FilesModule } from './files/files.module';
import { AppController } from './app.controller';
import { CacheModule } from '@nestjs/cache-manager';
import {redisStore} from 'cache-manager-ioredis-yet'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => ({
        store: await redisStore({
          host: config.get('REDIS_HOST'),
          port: parseInt(config.get('REDIS_PORT') || '6379'),
        }),
        ttl: 60 * 1000,
      }),
    }),
    AuthModule,
    UsersModule,
    BooksModule,
    BorrowsModule,
    PrismaModule,
    MailModule,
    TelegramModule,
    MinioModule,
    FilesModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}

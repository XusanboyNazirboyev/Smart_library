import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { ConfigService } from '@nestjs/config';
import { TelegramService } from './telegram.service';
import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '@/modules/mail/mail.module';

@Module({
  imports: [
    TelegrafModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        token: config.get('TELEGRAM_BOT_TOKEN')!,
      }),
    }),
    PrismaModule,
    MailModule
  ],
  providers: [TelegramService],
})
export class TelegramModule {}

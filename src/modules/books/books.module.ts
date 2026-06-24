import { Module } from '@nestjs/common';
import { BooksService } from './books.service';
import { BooksController } from './books.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { MinioModule } from '@/common/minio/minio.module';

@Module({
  imports: [PrismaModule,MinioModule],
  providers: [BooksService],
  controllers: [BooksController],
})
export class BooksModule {}

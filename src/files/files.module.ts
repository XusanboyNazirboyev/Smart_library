import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { MinioModule } from '@/common/minio/minio.module';

@Module({
  imports: [PrismaModule,MinioModule],
  providers: [FilesService],
  controllers: [FilesController],
  exports: [FilesService],
})
export class FilesModule {}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../common/minio/minio.service';

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private minioService: MinioService,
  ) {}

  async upload(file: Express.Multer.File) {
    const { filename } = await this.minioService.upload(file);
    const newFile = await this.prisma.file.create({
      data: { filename },
    });
    return newFile;
  }

  async delete(fileId: number) {
    const file = await this.prisma.file.findUnique({ where: { id: fileId } });
    if (!file) throw new NotFoundException('File not found');
    await this.minioService.delete(file.filename);
    await this.prisma.file.delete({ where: { id: fileId } });
  }

  async getOne(fileId: number) {
    const file = await this.prisma.file.findUnique({ where: { id: fileId } });
    if (!file) throw new NotFoundException('File not found');
    const url = await this.minioService.getPresignedUrl(file.filename);
    return { presignedUrl: url };
  }
}

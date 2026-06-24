import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import { randomUUID } from 'node:crypto';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly minioClient: Client;
  private readonly bucketName: string;
  constructor(private readonly config: ConfigService) {
    this.minioClient = new Client({
      endPoint: this.config.getOrThrow<string>('MINIO_HOST'),
      port: this.config.getOrThrow<number>('MINIO_PORT'),
      accessKey: this.config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: this.config.getOrThrow<string>('MINIO_SECRET_KEY'),
      useSSL: false,
    });
    this.bucketName = this.config.getOrThrow<string>('MINIO_BUCKET');
  }

  async onModuleInit() {
    const isExists = await this.minioClient.bucketExists(this.bucketName);
    if (!isExists) {
      await this.minioClient.makeBucket(this.bucketName);
    }

    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: '*',
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${this.bucketName}/*`],
        },
      ],
    };

    await this.minioClient.setBucketPolicy(
      this.bucketName,
      JSON.stringify(policy),
    );
  }

  async upload(file: Express.Multer.File) {
    const filename = `${randomUUID()}.${file.originalname.split('.').at(-1)}`;
    await this.minioClient.putObject(this.bucketName, filename, file.buffer);

    const url = `http://localhost:9000/${this.bucketName}/${filename}`;
    return { filename, url };
  }

  async delete(filename: string) {
    try {
      await this.minioClient.removeObject(this.bucketName, filename);
    } catch (error) {
      console.log('Eroor while deleting object from MINIO❌');
    }
  }

  async getPresignedUrl(filename: string) {
    try {
      const url = await this.minioClient.presignedUrl(
        'GET',
        this.bucketName,
        filename,
        60 * 60,
      );
      return url;
    } catch (error) {
      console.log('Error while getting presignedUrl from MINIO❌');
    }
  }
}

import { Module } from '@nestjs/common';
import { NestMinioModule } from 'nestjs-minio';
import { MinioService } from './minio.service';
import { minioConfig } from './minio.config';

@Module({
  imports: [NestMinioModule.register(minioConfig)],
  providers: [MinioService],
  exports: [MinioService],
})
export class MinioModule {}

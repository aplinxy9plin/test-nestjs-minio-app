import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MinioModule } from './minio';
import { MinioController } from './minio/minio.controller';

@Module({
  imports: [MinioModule],
  controllers: [AppController, MinioController],
  providers: [AppService],
})
export class AppModule {}

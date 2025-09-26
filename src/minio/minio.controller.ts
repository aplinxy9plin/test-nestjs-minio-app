import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Get,
  Param,
  Res,
  Delete,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { MinioService } from './minio.service';

@Controller('files')
export class MinioController {
  constructor(private readonly minioService: MinioService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('bucket') bucket: string = 'default',
    @Query('key') key?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (!bucket) {
      throw new BadRequestException('Bucket name is required');
    }

    const fileKey = key || `${Date.now()}-${file.originalname}`;

    return this.minioService.uploadFile(file, {
      bucket,
      key: fileKey,
      contentType: file.mimetype,
    });
  }

  @Get(':bucket/:key')
  async getFile(
    @Param('bucket') bucket: string,
    @Param('key') key: string,
    @Res() res: Response,
  ) {
    try {
      const stream = await this.minioService.getFile(bucket, key);
      const metadata = await this.minioService.getFileMetadata(bucket, key);
      
      res.set({
        'Content-Type': metadata.metaData['content-type'] || 'application/octet-stream',
        'Content-Length': metadata.size.toString(),
      });

      stream.pipe(res);
    } catch (error) {
      res.status(404).json({ message: 'File not found' });
    }
  }

  @Get(':bucket/:key/url')
  async getFileUrl(
    @Param('bucket') bucket: string,
    @Param('key') key: string,
  ) {
    const url = await this.minioService.getFileUrl(bucket, key);
    return { url };
  }

  @Delete(':bucket/:key')
  async deleteFile(
    @Param('bucket') bucket: string,
    @Param('key') key: string,
  ) {
    await this.minioService.deleteFile(bucket, key);
    return { message: 'File deleted successfully' };
  }

  @Get(':bucket')
  async listFiles(
    @Param('bucket') bucket: string,
    @Query('prefix') prefix?: string,
  ) {
    const files = await this.minioService.listFiles(bucket, prefix);
    return { files };
  }

  @Get(':bucket/:key/exists')
  async fileExists(
    @Param('bucket') bucket: string,
    @Param('key') key: string,
  ) {
    const exists = await this.minioService.fileExists(bucket, key);
    return { exists };
  }
}

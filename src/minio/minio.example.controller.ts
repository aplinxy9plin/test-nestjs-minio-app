import { Controller, Post, UploadedFile, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MinioService } from './minio.service';

@Controller('example')
export class MinioExampleController {
  constructor(private readonly minioService: MinioService) {}

  @Post('upload-with-metadata')
  @UseInterceptors(FileInterceptor('file'))
  async uploadWithMetadata(
    @UploadedFile() file: Express.Multer.File,
    @Body('description') description?: string,
    @Body('category') category?: string,
  ) {
    const result = await this.minioService.uploadFile(file, {
      bucket: 'documents',
      key: `uploads/${Date.now()}-${file.originalname}`,
      contentType: file.mimetype,
      metadata: {
        description: description || '',
        category: category || 'general',
        originalName: file.originalname,
      },
    });

    return {
      ...result,
      message: 'File uploaded successfully with metadata',
    };
  }

  @Post('upload-stream')
  async uploadStream(@Body() data: { content: string; filename: string }) {
    const stream = require('stream');
    const buffer = Buffer.from(data.content, 'utf8');
    const readable = new stream.Readable();
    readable.push(buffer);
    readable.push(null);

    const result = await this.minioService.uploadStream(readable, {
      bucket: 'text-files',
      key: `text/${Date.now()}-${data.filename}`,
      size: buffer.length,
      contentType: 'text/plain',
      metadata: {
        type: 'text-upload',
      },
    });

    return {
      ...result,
      message: 'Text file uploaded successfully',
    };
  }
}

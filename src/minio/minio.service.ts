import { Injectable, Logger } from '@nestjs/common';
import { InjectMinio } from 'nestjs-minio';
import { Readable } from 'stream';

export interface UploadResult {
  url: string;
  bucket: string;
  key: string;
  size: number;
  etag: string;
}

export interface UploadOptions {
  bucket: string;
  key: string;
  contentType?: string;
  metadata?: Record<string, string>;
}

@Injectable()
export class MinioService {
  private readonly logger = new Logger(MinioService.name);

  constructor(@InjectMinio() private readonly minioClient: any) {}

  /**
   * Создает bucket если он не существует
   */
  async ensureBucketExists(bucketName: string): Promise<void> {
    try {
      const exists = await this.minioClient.bucketExists(bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(bucketName);
        this.logger.log(`Bucket '${bucketName}' created successfully`);
      }
    } catch (error) {
      this.logger.error(`Error creating bucket '${bucketName}':`, error);
      throw error;
    }
  }

  /**
   * Загружает файл в MinIO
   */
  async uploadFile(
    file: Express.Multer.File,
    options: UploadOptions,
  ): Promise<UploadResult> {
    try {
      await this.ensureBucketExists(options.bucket);

      const stream = Readable.from(file.buffer);
      const metaData = {
        'Content-Type': options.contentType || file.mimetype,
        ...options.metadata,
      };

      const result = await this.minioClient.putObject(
        options.bucket,
        options.key,
        stream,
        file.size,
        metaData,
      );

      const url = await this.getFileUrl(options.bucket, options.key);

      this.logger.log(`File uploaded successfully: ${options.bucket}/${options.key}`);

      return {
        url,
        bucket: options.bucket,
        key: options.key,
        size: file.size,
        etag: result.etag,
      };
    } catch (error) {
      this.logger.error(`Error uploading file:`, error);
      throw error;
    }
  }

  /**
   * Загружает файл из потока
   */
  async uploadStream(
    stream: Readable,
    options: UploadOptions & { size: number },
  ): Promise<UploadResult> {
    try {
      await this.ensureBucketExists(options.bucket);

      const metaData = {
        'Content-Type': options.contentType || 'application/octet-stream',
        ...options.metadata,
      };

      const result = await this.minioClient.putObject(
        options.bucket,
        options.key,
        stream,
        options.size,
        metaData,
      );

      const url = await this.getFileUrl(options.bucket, options.key);

      this.logger.log(`Stream uploaded successfully: ${options.bucket}/${options.key}`);

      return {
        url,
        bucket: options.bucket,
        key: options.key,
        size: options.size,
        etag: result.etag,
      };
    } catch (error) {
      this.logger.error(`Error uploading stream:`, error);
      throw error;
    }
  }

  /**
   * Получает URL файла
   */
  async getFileUrl(bucket: string, key: string): Promise<string> {
    try {
      return await this.minioClient.presignedGetObject(bucket, key, 24 * 60 * 60); // 24 часа
    } catch (error) {
      this.logger.error(`Error getting file URL:`, error);
      throw error;
    }
  }

  /**
   * Получает файл как поток
   */
  async getFile(bucket: string, key: string): Promise<Readable> {
    try {
      return await this.minioClient.getObject(bucket, key);
    } catch (error) {
      this.logger.error(`Error getting file:`, error);
      throw error;
    }
  }

  /**
   * Удаляет файл
   */
  async deleteFile(bucket: string, key: string): Promise<void> {
    try {
      await this.minioClient.removeObject(bucket, key);
      this.logger.log(`File deleted successfully: ${bucket}/${key}`);
    } catch (error) {
      this.logger.error(`Error deleting file:`, error);
      throw error;
    }
  }

  /**
   * Проверяет существование файла
   */
  async fileExists(bucket: string, key: string): Promise<boolean> {
    try {
      await this.minioClient.statObject(bucket, key);
      return true;
    } catch (error) {
      if (error.code === 'NotFound') {
        return false;
      }
      throw error;
    }
  }

  /**
   * Получает список файлов в bucket
   */
  async listFiles(bucket: string, prefix?: string): Promise<string[]> {
    try {
      const files: string[] = [];
      const stream = this.minioClient.listObjects(bucket, prefix, true);
      
      return new Promise((resolve, reject) => {
        stream.on('data', (obj) => {
          files.push(obj.name);
        });
        
        stream.on('end', () => {
          resolve(files);
        });
        
        stream.on('error', (err) => {
          reject(err);
        });
      });
    } catch (error) {
      this.logger.error(`Error listing files:`, error);
      throw error;
    }
  }

  /**
   * Получает метаданные файла
   */
  async getFileMetadata(bucket: string, key: string) {
    try {
      return await this.minioClient.statObject(bucket, key);
    } catch (error) {
      this.logger.error(`Error getting file metadata:`, error);
      throw error;
    }
  }
}

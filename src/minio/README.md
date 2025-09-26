# MinIO Module

Модуль-обертка для работы с MinIO в NestJS приложении.

## Установка

```bash
pnpm add nestjs-minio @types/multer multer
```

## Конфигурация

Создайте файл `.env` с настройками MinIO:

```env
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
```

## Использование

### 1. Импорт модуля

```typescript
import { MinioModule } from './minio';

@Module({
  imports: [MinioModule],
})
export class AppModule {}
```

### 2. Использование сервиса

```typescript
import { MinioService } from './minio';

@Injectable()
export class MyService {
  constructor(private readonly minioService: MinioService) {}

  async uploadFile(file: Express.Multer.File) {
    return this.minioService.uploadFile(file, {
      bucket: 'my-bucket',
      key: 'path/to/file.jpg',
      contentType: 'image/jpeg',
      metadata: {
        description: 'My image file',
      },
    });
  }
}
```

## API Endpoints

### Загрузка файла
```
POST /files/upload?bucket=my-bucket&key=optional-key
Content-Type: multipart/form-data
```

### Получение файла
```
GET /files/:bucket/:key
```

### Получение URL файла
```
GET /files/:bucket/:key/url
```

### Удаление файла
```
DELETE /files/:bucket/:key
```

### Список файлов
```
GET /files/:bucket?prefix=optional-prefix
```

### Проверка существования файла
```
GET /files/:bucket/:key/exists
```

## Методы сервиса

### uploadFile(file, options)
Загружает файл из Express.Multer.File

### uploadStream(stream, options)
Загружает файл из потока

### getFile(bucket, key)
Получает файл как поток

### getFileUrl(bucket, key)
Получает presigned URL для файла

### deleteFile(bucket, key)
Удаляет файл

### fileExists(bucket, key)
Проверяет существование файла

### listFiles(bucket, prefix?)
Получает список файлов в bucket

### getFileMetadata(bucket, key)
Получает метаданные файла

## Примеры использования

### Загрузка с метаданными
```typescript
const result = await minioService.uploadFile(file, {
  bucket: 'documents',
  key: `uploads/${Date.now()}-${file.originalname}`,
  contentType: file.mimetype,
  metadata: {
    description: 'Document upload',
    category: 'legal',
  },
});
```

### Загрузка потока
```typescript
const stream = Readable.from(buffer);
const result = await minioService.uploadStream(stream, {
  bucket: 'data',
  key: 'processed-data.json',
  size: buffer.length,
  contentType: 'application/json',
});
```

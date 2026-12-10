import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { memoryStorage } from 'multer';

export type UploadFolder = 'logos' | 'banners' | 'avatars' | 'general';

const ALLOWED_FOLDERS = new Set<string>([
  'logos',
  'banners',
  'avatars',
  'general',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function resolveUploadFolder(rawFolder?: string): UploadFolder {
  if (rawFolder && ALLOWED_FOLDERS.has(rawFolder)) {
    return rawFolder as UploadFolder;
  }
  return 'general';
}

export function createImageUploadOptions(): MulterOptions {
  return {
    storage: memoryStorage(),
    limits: {
      fileSize: MAX_FILE_SIZE_BYTES,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
        cb(
          new BadRequestException(
            'Unsupported file type. Only PNG, JPEG, WEBP, and GIF images are allowed.',
          ),
          false,
        );
        return;
      }
      cb(null, true);
    },
  };
}

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { UploadFolder } from './multer.config';

export interface UploadedImageResult {
  url: string;
  publicId: string;
  filename: string;
  mimeType: string;
  size: number;
}

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly isConfigured: boolean;
  private readonly rootFolder: string;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService
      .get<string>('CLOUDINARY_CLOUD_NAME')
      ?.trim();
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY')?.trim();
    const apiSecret = this.configService
      .get<string>('CLOUDINARY_API_SECRET')
      ?.trim();

    this.rootFolder =
      this.configService.get<string>('CLOUDINARY_FOLDER')?.trim() ||
      'eventflow';

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      this.isConfigured = true;
    } else {
      this.isConfigured = false;
      this.logger.warn(
        'Cloudinary credentials are not configured in .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).',
      );
    }
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: UploadFolder = 'general',
  ): Promise<UploadedImageResult> {
    if (!file || !file.buffer) {
      throw new BadRequestException('Please attach a valid image file.');
    }

    if (!this.isConfigured) {
      throw new InternalServerErrorException(
        'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.',
      );
    }

    const targetFolder = `${this.rootFolder}/${folder}`;

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: 'image',
          use_filename: true,
          unique_filename: true,
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(
              new InternalServerErrorException(
                error?.message || 'Failed to upload image to Cloudinary.',
              ),
            );
            return;
          }
          resolve(uploadResult);
        },
      );
      stream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }
}

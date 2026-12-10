import {
  BadRequestException,
  Controller,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { createImageUploadOptions, resolveUploadFolder } from './multer.config';
import { UploadedImageResult, UploadsService } from './uploads.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', createImageUploadOptions()))
  async uploadImage(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('folder') folderQuery?: string,
  ): Promise<UploadedImageResult> {
    if (!file) {
      throw new BadRequestException('Please attach an image file.');
    }

    const folder = resolveUploadFolder(folderQuery);
    return this.uploadsService.uploadImage(file, folder);
  }
}

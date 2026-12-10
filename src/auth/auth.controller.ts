import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SanitizedOrganization } from '../organizations/organizations.service';
import { createImageUploadOptions } from '../uploads/multer.config';
import { UploadsService } from '../uploads/uploads.service';
import { AuthService, AuthSessionResponse } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly uploadsService: UploadsService,
  ) {}

  @Post('register')
  @UseInterceptors(FileInterceptor('logo', createImageUploadOptions()))
  async register(
    @Body() dto: RegisterDto,
    @UploadedFile() logoFile?: Express.Multer.File,
  ): Promise<AuthSessionResponse> {
    let uploadedLogoUrl: string | undefined;
    if (logoFile) {
      const uploaded = await this.uploadsService.uploadImage(logoFile, 'logos');
      uploadedLogoUrl = uploaded.url;
    }
    return this.authService.register(dto, uploadedLogoUrl);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<AuthSessionResponse> {
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
  ): Promise<{ organization: SanitizedOrganization }> {
    const organization = await this.authService.getMe(currentOrg.id);
    return { organization };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  logout(): { message: string } {
    return { message: 'Logged out successfully.' };
  }
}

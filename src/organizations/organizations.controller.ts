import {
  Body,
  Controller,
  Get,
  Patch,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { createImageUploadOptions } from '../uploads/multer.config';
import { UploadsService } from '../uploads/uploads.service';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import {
  OrganizationsService,
  SanitizedOrganization,
} from './organizations.service';

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly uploadsService: UploadsService,
  ) {}

  @Get('me')
  async getMe(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
  ): Promise<{ organization: SanitizedOrganization }> {
    const organization = await this.organizationsService.getMyProfile(
      currentOrg.id,
    );
    return { organization };
  }

  @Patch('me')
  @UseInterceptors(FileInterceptor('logo', createImageUploadOptions()))
  async updateMe(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Body() dto: UpdateOrganizationDto,
    @UploadedFile() logoFile?: Express.Multer.File,
  ): Promise<{ organization: SanitizedOrganization }> {
    let uploadedLogoUrl: string | undefined;
    if (logoFile) {
      const uploaded = await this.uploadsService.uploadImage(logoFile, 'logos');
      uploadedLogoUrl = uploaded.url;
    }

    const organization = await this.organizationsService.updateMyProfile(
      currentOrg.id,
      dto,
      uploadedLogoUrl,
    );
    return { organization };
  }
}

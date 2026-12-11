import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CreateSectionDto,
  ReorderSectionsDto,
  SaveLandingPageDto,
  UpdateAppearanceDto,
  UpdateSectionDto,
} from './dto/landing-page.dto';
import {
  LandingPagesService,
  SerializedLandingPage,
  SerializedLandingSection,
} from './landing-pages.service';

@Controller('events/:eventId/landing-page')
@UseGuards(JwtAuthGuard)
export class LandingPagesController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Get()
  async getConfig(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<SerializedLandingPage> {
    return this.landingPagesService.getByEventId(eventId, currentOrg.id);
  }

  @Post()
  async createConfig(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveLandingPageDto,
  ): Promise<SerializedLandingPage> {
    return this.landingPagesService.createOrInitialize(
      eventId,
      currentOrg.id,
      dto,
    );
  }

  @Put()
  async replaceConfig(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveLandingPageDto,
  ): Promise<SerializedLandingPage> {
    return this.landingPagesService.saveLandingPage(
      eventId,
      currentOrg.id,
      dto,
    );
  }

  @Patch()
  async patchConfig(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveLandingPageDto,
  ): Promise<SerializedLandingPage> {
    return this.landingPagesService.saveLandingPage(
      eventId,
      currentOrg.id,
      dto,
    );
  }

  @Get('preview')
  async getPreview(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ) {
    return this.landingPagesService.getPreview(eventId, currentOrg.id);
  }

  @Patch('appearance')
  async updateAppearance(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: UpdateAppearanceDto,
  ): Promise<SerializedLandingPage> {
    return this.landingPagesService.updateAppearance(
      eventId,
      currentOrg.id,
      dto,
    );
  }

  @Post('sections')
  async addSection(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: CreateSectionDto,
  ): Promise<{ section: SerializedLandingSection }> {
    const section = await this.landingPagesService.addSection(
      eventId,
      currentOrg.id,
      dto,
    );
    return { section };
  }

  @Patch('sections/reorder')
  async reorderSections(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: ReorderSectionsDto,
  ): Promise<{ sections: SerializedLandingSection[] }> {
    const sections = await this.landingPagesService.reorderSections(
      eventId,
      currentOrg.id,
      dto.sectionIds,
    );
    return { sections };
  }

  @Patch('sections/:sectionId')
  async updateSection(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sectionId', ParseUUIDPipe) sectionId: string,
    @Body() dto: UpdateSectionDto,
  ): Promise<{ section: SerializedLandingSection }> {
    const section = await this.landingPagesService.updateSection(
      eventId,
      currentOrg.id,
      sectionId,
      dto,
    );
    return { section };
  }

  @Delete('sections/:sectionId')
  async deleteSection(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('sectionId', ParseUUIDPipe) sectionId: string,
  ): Promise<{ deleted: true; id: string }> {
    return this.landingPagesService.deleteSection(
      eventId,
      currentOrg.id,
      sectionId,
    );
  }
}

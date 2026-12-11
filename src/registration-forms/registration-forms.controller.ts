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
  CreateFormFieldDto,
  ReorderFormFieldsDto,
  SaveRegistrationFormDto,
  UpdateFormFieldDto,
} from './dto/registration-form.dto';
import {
  RegistrationFormsService,
  SerializedFormField,
  SerializedRegistrationForm,
} from './registration-forms.service';

@Controller('events/:eventId/form')
@UseGuards(JwtAuthGuard)
export class RegistrationFormsController {
  constructor(private readonly formService: RegistrationFormsService) {}

  @Get()
  async getForm(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<SerializedRegistrationForm> {
    return this.formService.getByEventId(eventId, currentOrg.id);
  }

  @Post()
  async createForm(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveRegistrationFormDto,
  ): Promise<SerializedRegistrationForm> {
    return this.formService.saveForm(eventId, currentOrg.id, dto);
  }

  @Put()
  async replaceForm(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveRegistrationFormDto,
  ): Promise<SerializedRegistrationForm> {
    return this.formService.saveForm(eventId, currentOrg.id, dto);
  }

  @Patch()
  async updateForm(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: SaveRegistrationFormDto,
  ): Promise<SerializedRegistrationForm> {
    return this.formService.saveForm(eventId, currentOrg.id, dto);
  }

  @Post('fields')
  async addField(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: CreateFormFieldDto,
  ): Promise<{ field: SerializedFormField }> {
    const field = await this.formService.addField(eventId, currentOrg.id, dto);
    return { field };
  }

  @Patch('fields/reorder')
  async reorderFields(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: ReorderFormFieldsDto,
  ): Promise<{ fields: SerializedFormField[] }> {
    const fields = await this.formService.reorderFields(
      eventId,
      currentOrg.id,
      dto.fieldIds,
    );
    return { fields };
  }

  @Patch('fields/:fieldId')
  async updateField(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('fieldId', ParseUUIDPipe) fieldId: string,
    @Body() dto: UpdateFormFieldDto,
  ): Promise<{ field: SerializedFormField }> {
    const field = await this.formService.updateField(
      eventId,
      currentOrg.id,
      fieldId,
      dto,
    );
    return { field };
  }

  @Delete('fields/:fieldId')
  async deleteField(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('fieldId', ParseUUIDPipe) fieldId: string,
  ): Promise<{ deleted: true; id: string }> {
    return this.formService.removeField(eventId, currentOrg.id, fieldId);
  }
}

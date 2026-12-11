import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { QueryRegistrationsDto } from './dto/query-registrations.dto';
import {
  RegistrationsService,
  SerializedRegistration,
} from './registrations.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class RegistrationsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Get('events/:eventId/registrations')
  async listByEvent(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Query() query: QueryRegistrationsDto,
  ) {
    return this.registrationsService.listByEvent(eventId, currentOrg.id, query);
  }

  @Get('events/:eventId/registrations/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportEventCsv(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Query() query: QueryRegistrationsDto,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, csv } = await this.registrationsService.exportCsvForEvent(
      eventId,
      currentOrg.id,
      query,
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }

  @Get('events/:eventId/registrations/:registrationId')
  async getEventRegistrationDetail(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('registrationId', ParseUUIDPipe) registrationId: string,
  ): Promise<{ registration: SerializedRegistration }> {
    const registration =
      await this.registrationsService.getEventRegistrationDetail(
        eventId,
        registrationId,
        currentOrg.id,
      );
    return { registration };
  }

  @Get('registrations')
  async listAll(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Query() query: QueryRegistrationsDto,
  ) {
    return this.registrationsService.listByOrganization(currentOrg.id, query);
  }

  @Get('registrations/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportAllCsv(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Query() query: QueryRegistrationsDto,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, csv } =
      await this.registrationsService.exportCsvForOrganization(
        currentOrg.id,
        query,
      );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}

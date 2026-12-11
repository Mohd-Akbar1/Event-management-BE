import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CreateTicketCategoryDto,
  UpdateTicketCategoryDto,
} from './dto/ticket-category.dto';
import {
  SerializedTicketCategory,
  TicketCategoriesService,
} from './ticket-categories.service';

@Controller('events/:eventId/tickets')
@UseGuards(JwtAuthGuard)
export class TicketCategoriesController {
  constructor(private readonly ticketService: TicketCategoriesService) {}

  @Get()
  async list(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ): Promise<{ items: SerializedTicketCategory[] }> {
    const items = await this.ticketService.listByEvent(eventId, currentOrg.id);
    return { items };
  }

  @Post()
  async create(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: CreateTicketCategoryDto,
  ): Promise<{ ticket: SerializedTicketCategory }> {
    const ticket = await this.ticketService.create(eventId, currentOrg.id, dto);
    return { ticket };
  }

  @Patch(':ticketId')
  async update(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @Body() dto: UpdateTicketCategoryDto,
  ): Promise<{ ticket: SerializedTicketCategory }> {
    const ticket = await this.ticketService.update(
      eventId,
      ticketId,
      currentOrg.id,
      dto,
    );
    return { ticket };
  }

  @Delete(':ticketId')
  async remove(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
  ): Promise<{ deleted: true; id: string }> {
    return this.ticketService.remove(eventId, ticketId, currentOrg.id);
  }
}

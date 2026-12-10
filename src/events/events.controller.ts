import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedOrganization } from '../common/decorators/current-organization.decorator';
import { CurrentOrganization } from '../common/decorators/current-organization.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventStatus } from './entities/event.entity';
import { EventsService, EventWithCount } from './events.service';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  async list(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Query() query: QueryEventsDto,
  ): Promise<{ items: EventWithCount[] }> {
    const items = await this.eventsService.listByOrganization(
      currentOrg.id,
      query,
    );
    return { items };
  }

  @Post()
  async create(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Body() dto: CreateEventDto,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.createEvent(currentOrg.id, dto);
    return { event };
  }

  @Get(':id')
  async getOne(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.getById(id, currentOrg.id);
    return { event };
  }

  @Patch(':id')
  async update(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.updateEvent(id, currentOrg.id, dto);
    return { event };
  }

  @Patch(':id/publish')
  async publish(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.updateStatus(
      id,
      currentOrg.id,
      EventStatus.PUBLISHED,
    );
    return { event };
  }

  @Patch(':id/unpublish')
  async unpublish(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.updateStatus(
      id,
      currentOrg.id,
      EventStatus.DRAFT,
    );
    return { event };
  }

  @Patch(':id/close')
  async close(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.updateStatus(
      id,
      currentOrg.id,
      EventStatus.CLOSED,
    );
    return { event };
  }

  @Patch(':id/cancel')
  async cancel(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ event: EventWithCount }> {
    const event = await this.eventsService.updateStatus(
      id,
      currentOrg.id,
      EventStatus.CANCELLED,
    );
    return { event };
  }

  @Delete(':id')
  async remove(
    @CurrentOrganization() currentOrg: AuthenticatedOrganization,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: true; id: string }> {
    return this.eventsService.deleteEvent(id, currentOrg.id);
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventsService } from '../events/events.service';
import {
  CreateTicketCategoryDto,
  UpdateTicketCategoryDto,
} from './dto/ticket-category.dto';
import { TicketCategory } from './entities/ticket-category.entity';

export interface TicketAvailability {
  available: boolean;
  reason?: string;
}

export interface SerializedTicketCategory {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  registrationStartDate: string | null;
  registrationEndDate: string | null;
  isActive: boolean;
  availability: TicketAvailability;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class TicketCategoriesService {
  constructor(
    @InjectRepository(TicketCategory)
    private readonly ticketRepo: Repository<TicketCategory>,
    private readonly eventsService: EventsService,
  ) {}

  evaluateAvailability(ticket: TicketCategory): TicketAvailability {
    if (!ticket.isActive) {
      return { available: false, reason: 'Inactive' };
    }
    if (ticket.registeredCount >= ticket.quantity) {
      return { available: false, reason: 'Sold Out' };
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    if (
      ticket.registrationStartDate &&
      todayStr < ticket.registrationStartDate
    ) {
      return { available: false, reason: 'Opens soon' };
    }
    if (ticket.registrationEndDate && todayStr > ticket.registrationEndDate) {
      return { available: false, reason: 'Registration ended' };
    }

    return { available: true };
  }

  serializeTicket(ticket: TicketCategory): SerializedTicketCategory {
    return {
      id: ticket.id,
      eventId: ticket.eventId,
      name: ticket.name,
      description: ticket.description,
      quantity: ticket.quantity,
      registeredCount: ticket.registeredCount,
      remainingSeats: Math.max(0, ticket.quantity - ticket.registeredCount),
      registrationStartDate: ticket.registrationStartDate,
      registrationEndDate: ticket.registrationEndDate,
      isActive: ticket.isActive,
      availability: this.evaluateAvailability(ticket),
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private validateDateWindow(
    startDate?: string | null,
    endDate?: string | null,
  ): void {
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'Registration start date cannot be after registration end date.',
      );
    }
  }

  async listByEvent(
    eventId: string,
    organizationId: string,
  ): Promise<SerializedTicketCategory[]> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const tickets = await this.ticketRepo.find({
      where: { eventId },
      order: { createdAt: 'ASC' },
    });
    return tickets.map((t) => this.serializeTicket(t));
  }

  async listPublicByEventId(
    eventId: string,
  ): Promise<SerializedTicketCategory[]> {
    const tickets = await this.ticketRepo.find({
      where: { eventId },
      order: { createdAt: 'ASC' },
    });
    return tickets.map((t) => this.serializeTicket(t));
  }

  async create(
    eventId: string,
    organizationId: string,
    dto: CreateTicketCategoryDto,
  ): Promise<SerializedTicketCategory> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );

    const startDate =
      dto.registrationStartDate ?? new Date().toISOString().slice(0, 10);
    const endDate = dto.registrationEndDate ?? event.date;
    this.validateDateWindow(startDate, endDate);

    const created = await this.ticketRepo.save(
      this.ticketRepo.create({
        eventId: event.id,
        name: dto.name.trim(),
        description: dto.description?.trim() || '',
        quantity: Number(dto.quantity),
        registeredCount: 0,
        registrationStartDate: startDate,
        registrationEndDate: endDate,
        isActive: dto.isActive ?? true,
      }),
    );

    return this.serializeTicket(created);
  }

  async update(
    eventId: string,
    ticketId: string,
    organizationId: string,
    dto: UpdateTicketCategoryDto,
  ): Promise<SerializedTicketCategory> {
    await this.eventsService.verifyOwnership(eventId, organizationId);

    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId, eventId },
    });
    if (!ticket) {
      throw new NotFoundException('Ticket category not found.');
    }

    if (dto.quantity !== undefined && dto.quantity < ticket.registeredCount) {
      throw new BadRequestException(
        `Capacity cannot be lower than existing registrations (${ticket.registeredCount}).`,
      );
    }

    const nextStart =
      dto.registrationStartDate !== undefined
        ? dto.registrationStartDate
        : ticket.registrationStartDate;
    const nextEnd =
      dto.registrationEndDate !== undefined
        ? dto.registrationEndDate
        : ticket.registrationEndDate;
    this.validateDateWindow(nextStart, nextEnd);

    if (dto.name !== undefined) ticket.name = dto.name.trim();
    if (dto.description !== undefined)
      ticket.description = dto.description.trim();
    if (dto.quantity !== undefined) ticket.quantity = Number(dto.quantity);
    if (dto.registrationStartDate !== undefined)
      ticket.registrationStartDate = dto.registrationStartDate;
    if (dto.registrationEndDate !== undefined)
      ticket.registrationEndDate = dto.registrationEndDate;
    if (dto.isActive !== undefined) ticket.isActive = dto.isActive;

    const saved = await this.ticketRepo.save(ticket);
    return this.serializeTicket(saved);
  }

  async remove(
    eventId: string,
    ticketId: string,
    organizationId: string,
  ): Promise<{ deleted: true; id: string }> {
    await this.eventsService.verifyOwnership(eventId, organizationId);

    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId, eventId },
    });
    if (!ticket) {
      throw new NotFoundException('Ticket category not found.');
    }
    if (ticket.registeredCount > 0) {
      throw new BadRequestException(
        'Cannot delete a ticket category that already has registered participants.',
      );
    }

    await this.ticketRepo.remove(ticket);
    return { deleted: true, id: ticketId };
  }
}

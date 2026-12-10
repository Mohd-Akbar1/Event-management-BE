import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  createDefaultFormFields,
  createDefaultLandingSections,
  createDefaultTickets,
  resolveTemplateAccentColor,
} from '../common/utils/default-event-presets.util';
import { generateUniqueEventSlug, slugify } from '../common/utils/slug.util';
import { LandingPageSection } from '../landing-pages/entities/landing-page-section.entity';
import { LandingPage } from '../landing-pages/entities/landing-page.entity';
import { FormField } from '../registration-forms/entities/form-field.entity';
import { RegistrationForm } from '../registration-forms/entities/registration-form.entity';
import {
  Registration,
  RegistrationStatus,
} from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { Event, EventStatus } from './entities/event.entity';

export type EventWithCount = Event & { registeredCount: number };

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    private readonly dataSource: DataSource,
  ) {}

  async verifyOwnership(
    eventId: string,
    organizationId: string,
  ): Promise<Event> {
    const event = await this.eventRepo.findOne({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundException('Event not found.');
    }
    if (event.organizationId !== organizationId) {
      throw new ForbiddenException(
        'You do not have permission to access or modify this event.',
      );
    }
    return event;
  }

  private async getConfirmedCountsByEventIds(
    eventIds: string[],
  ): Promise<Map<string, number>> {
    const countsMap = new Map<string, number>();
    if (eventIds.length === 0) return countsMap;

    const rows = await this.registrationRepo
      .createQueryBuilder('reg')
      .select('reg.eventId', 'eventId')
      .addSelect('COUNT(reg.id)', 'count')
      .where('reg.eventId IN (:...eventIds)', { eventIds })
      .andWhere('reg.status = :status', {
        status: RegistrationStatus.CONFIRMED,
      })
      .groupBy('reg.eventId')
      .getRawMany<{ eventId: string; count: string }>();

    for (const row of rows) {
      countsMap.set(row.eventId, Number(row.count));
    }
    return countsMap;
  }

  async listByOrganization(
    organizationId: string,
    query: QueryEventsDto,
  ): Promise<EventWithCount[]> {
    const qb = this.eventRepo
      .createQueryBuilder('event')
      .where('event.organizationId = :organizationId', { organizationId })
      .orderBy('event.createdAt', 'DESC');

    if (query.status) {
      qb.andWhere('event.status = :status', { status: query.status });
    }

    if (query.category && query.category !== 'all') {
      qb.andWhere('event.category = :category', { category: query.category });
    }

    if (query.q?.trim()) {
      const search = `%${query.q.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(event.name) LIKE :search OR LOWER(event.venue) LIKE :search OR LOWER(event.category) LIKE :search)',
        { search },
      );
    }

    const events = await qb.getMany();
    const counts = await this.getConfirmedCountsByEventIds(
      events.map((e) => e.id),
    );

    return events.map((evt) => ({
      ...evt,
      registeredCount: counts.get(evt.id) || 0,
    }));
  }

  async getById(
    eventId: string,
    organizationId: string,
  ): Promise<EventWithCount> {
    const event = await this.verifyOwnership(eventId, organizationId);
    const counts = await this.getConfirmedCountsByEventIds([event.id]);
    return {
      ...event,
      registeredCount: counts.get(event.id) || 0,
    };
  }

  async createEvent(
    organizationId: string,
    dto: CreateEventDto,
  ): Promise<EventWithCount> {
    const template = dto.template || 'modern-tech';
    const primaryColor =
      dto.primaryColor || resolveTemplateAccentColor(template);

    const createdEvent = await this.dataSource.transaction(async (manager) => {
      const txEventRepo = manager.getRepository(Event);
      const slug = await generateUniqueEventSlug(dto.name, txEventRepo);

      const ticketInputs =
        dto.tickets && dto.tickets.length > 0
          ? dto.tickets
          : createDefaultTickets(dto.date);

      const calculatedMax = ticketInputs.reduce(
        (acc, t) => acc + Number(t.quantity || 0),
        0,
      );

      const event = txEventRepo.create({
        organizationId,
        slug,
        name: dto.name.trim(),
        description: dto.description.trim(),
        category: dto.category.trim(),
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        mode: dto.mode,
        venue: dto.venue.trim(),
        meetingLink: dto.meetingLink?.trim() || null,
        organizerName: dto.organizerName.trim(),
        contactEmail: dto.contactEmail.trim(),
        contactPhone: dto.contactPhone?.trim() || '',
        bannerUrl: dto.bannerUrl || null,
        logoUrl: dto.logoUrl || null,
        status: dto.status || EventStatus.DRAFT,
        maxRegistrations: dto.maxRegistrations || calculatedMax || 200,
      });

      const savedEvent = await txEventRepo.save(event);

      // 1. Default Landing Page & Sections
      const landingPageRepo = manager.getRepository(LandingPage);
      const sectionRepo = manager.getRepository(LandingPageSection);

      const landingPage = await landingPageRepo.save(
        landingPageRepo.create({
          eventId: savedEvent.id,
          template,
          primaryColor,
          fontFamily: 'Plus Jakarta Sans',
        }),
      );

      const defaultSections = createDefaultLandingSections(
        savedEvent,
        primaryColor,
      );
      await sectionRepo.save(
        defaultSections.map((sec) =>
          sectionRepo.create({
            ...sec,
            landingPageId: landingPage.id,
          }),
        ),
      );

      // 2. Default or Custom Registration Form & Fields
      const formRepo = manager.getRepository(RegistrationForm);
      const fieldRepo = manager.getRepository(FormField);

      const form = await formRepo.save(
        formRepo.create({
          eventId: savedEvent.id,
          title: 'Participant Registration',
          description: 'Complete your details below to reserve your free seat.',
        }),
      );

      const fieldsInput =
        dto.customFields && dto.customFields.length > 0
          ? dto.customFields.map((f, index) => ({
              type: f.type,
              label: f.label.trim(),
              name:
                f.name?.trim() ||
                slugify(f.label).replace(/-/g, '_') ||
                `field_${index + 1}`,
              placeholder: f.placeholder ?? '',
              required: Boolean(f.required),
              optionsJson: f.options ?? null,
              displayOrder: index,
            }))
          : createDefaultFormFields();

      await fieldRepo.save(
        fieldsInput.map((f) =>
          fieldRepo.create({
            ...f,
            registrationFormId: form.id,
          }),
        ),
      );

      // 3. Ticket Categories
      const ticketRepo = manager.getRepository(TicketCategory);
      await ticketRepo.save(
        ticketInputs.map((t) =>
          ticketRepo.create({
            eventId: savedEvent.id,
            name: t.name.trim(),
            description: t.description?.trim() || '',
            quantity: Number(t.quantity),
            registeredCount: 0,
            registrationStartDate:
              t.registrationStartDate || new Date().toISOString().slice(0, 10),
            registrationEndDate: t.registrationEndDate || savedEvent.date,
            isActive: t.isActive ?? true,
          }),
        ),
      );

      return savedEvent;
    });

    return {
      ...createdEvent,
      registeredCount: 0,
    };
  }

  async updateEvent(
    eventId: string,
    organizationId: string,
    dto: UpdateEventDto,
  ): Promise<EventWithCount> {
    const existing = await this.verifyOwnership(eventId, organizationId);

    if (dto.slug && dto.slug !== existing.slug) {
      existing.slug = await generateUniqueEventSlug(
        dto.slug,
        this.eventRepo,
        existing.id,
      );
    } else if (dto.name && dto.name.trim() !== existing.name) {
      existing.slug = await generateUniqueEventSlug(
        dto.name,
        this.eventRepo,
        existing.id,
      );
    }

    if (dto.name !== undefined) existing.name = dto.name.trim();
    if (dto.description !== undefined)
      existing.description = dto.description.trim();
    if (dto.category !== undefined) existing.category = dto.category.trim();
    if (dto.date !== undefined) existing.date = dto.date;
    if (dto.startTime !== undefined) existing.startTime = dto.startTime;
    if (dto.endTime !== undefined) existing.endTime = dto.endTime;
    if (dto.mode !== undefined) existing.mode = dto.mode;
    if (dto.venue !== undefined) existing.venue = dto.venue.trim();
    if (dto.meetingLink !== undefined)
      existing.meetingLink = dto.meetingLink?.trim() || null;
    if (dto.organizerName !== undefined)
      existing.organizerName = dto.organizerName.trim();
    if (dto.contactEmail !== undefined)
      existing.contactEmail = dto.contactEmail.trim();
    if (dto.contactPhone !== undefined)
      existing.contactPhone = dto.contactPhone.trim();
    if (dto.bannerUrl !== undefined) existing.bannerUrl = dto.bannerUrl || null;
    if (dto.logoUrl !== undefined) existing.logoUrl = dto.logoUrl || null;
    if (dto.status !== undefined) existing.status = dto.status;
    if (dto.maxRegistrations !== undefined)
      existing.maxRegistrations = dto.maxRegistrations;

    const saved = await this.eventRepo.save(existing);
    const counts = await this.getConfirmedCountsByEventIds([saved.id]);
    return {
      ...saved,
      registeredCount: counts.get(saved.id) || 0,
    };
  }

  async updateStatus(
    eventId: string,
    organizationId: string,
    status: EventStatus,
  ): Promise<EventWithCount> {
    const existing = await this.verifyOwnership(eventId, organizationId);
    existing.status = status;
    const saved = await this.eventRepo.save(existing);
    const counts = await this.getConfirmedCountsByEventIds([saved.id]);
    return {
      ...saved,
      registeredCount: counts.get(saved.id) || 0,
    };
  }

  async deleteEvent(
    eventId: string,
    organizationId: string,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await this.verifyOwnership(eventId, organizationId);
    await this.eventRepo.remove(existing);
    return { deleted: true, id: eventId };
  }
}

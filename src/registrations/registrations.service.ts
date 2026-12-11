import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Event, EventStatus } from '../events/entities/event.entity';
import { EventsService } from '../events/events.service';
import {
  LandingPagesService,
  SerializedLandingPage,
} from '../landing-pages/landing-pages.service';
import { MailService } from '../mail/mail.service';
import {
  FormField,
  FormFieldType,
} from '../registration-forms/entities/form-field.entity';
import { RegistrationForm } from '../registration-forms/entities/registration-form.entity';
import {
  RegistrationFormsService,
  SerializedRegistrationForm,
} from '../registration-forms/registration-forms.service';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import {
  SerializedTicketCategory,
  TicketCategoriesService,
} from '../ticket-categories/ticket-categories.service';
import { PublicRegisterDto } from './dto/public-register.dto';
import { QueryRegistrationsDto } from './dto/query-registrations.dto';
import { RegistrationAnswer } from './entities/registration-answer.entity';
import {
  Registration,
  RegistrationStatus,
} from './entities/registration.entity';

export interface SerializedRegistration {
  id: string;
  registrationId: string;
  registrationCode: string;
  eventId: string;
  eventName?: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  status: RegistrationStatus;
  registeredAt: Date;
  answers: Record<string, unknown>;
}

@Injectable()
export class RegistrationsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    private readonly eventsService: EventsService,
    private readonly landingPagesService: LandingPagesService,
    private readonly registrationFormsService: RegistrationFormsService,
    private readonly ticketCategoriesService: TicketCategoriesService,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,
  ) {}

  serializeRegistration(
    reg: Registration,
    eventName?: string,
  ): SerializedRegistration {
    const answersObj: Record<string, unknown> = {};
    for (const ans of reg.answers || []) {
      answersObj[ans.fieldName] = ans.valueJson;
    }

    return {
      id: reg.id,
      registrationId: reg.registrationCode,
      registrationCode: reg.registrationCode,
      eventId: reg.eventId,
      eventName: eventName || reg.event?.name,
      ticketCategoryId: reg.ticketCategoryId,
      ticketCategoryName: reg.ticketCategoryName,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      participantPhone: reg.participantPhone,
      status: reg.status,
      registeredAt: reg.registeredAt,
      answers: answersObj,
    };
  }

  private async generateUniqueRegistrationCode(
    manager: EntityManager,
  ): Promise<string> {
    const repo = manager.getRepository(Registration);
    const year = new Date().getFullYear();

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const code = `EF-${year}-${randomNum}`;
      const existing = await repo.findOne({
        where: { registrationCode: code },
        select: ['id'],
      });
      if (!existing) {
        return code;
      }
    }
    return `EF-${year}-${Date.now().toString().slice(-6)}`;
  }

  private extractParticipantIdentity(
    dto: PublicRegisterDto,
    fields: FormField[],
  ): { name: string; email: string; phone: string } {
    const findAnswer = (predicate: (f: FormField) => boolean): string => {
      const match = fields.find(predicate);
      if (!match) return '';
      const raw = dto.answers?.[match.name];
      return typeof raw === 'string' || typeof raw === 'number'
        ? String(raw).trim()
        : '';
    };

    const name =
      dto.participantName?.trim() ||
      findAnswer(
        (f) =>
          f.name.toLowerCase().includes('name') ||
          f.label.toLowerCase().includes('name'),
      ) ||
      findAnswer((f) => f.type === FormFieldType.SHORT_TEXT);

    const email = (
      dto.participantEmail?.trim() ||
      findAnswer((f) => f.type === FormFieldType.EMAIL) ||
      findAnswer((f) => f.label.toLowerCase().includes('email'))
    ).toLowerCase();

    const phone =
      dto.participantPhone?.trim() ||
      findAnswer((f) => f.type === FormFieldType.PHONE) ||
      findAnswer((f) => f.label.toLowerCase().includes('phone')) ||
      'N/A';

    if (!name) {
      throw new BadRequestException('Participant name is required.');
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid participant email is required.');
    }

    return { name, email, phone };
  }

  private async getPublicVisibleEventOrThrow(slug: string): Promise<Event> {
    const event = await this.eventRepo.findOne({ where: { slug } });
    if (
      !event ||
      event.status === EventStatus.DRAFT ||
      event.status === EventStatus.CANCELLED
    ) {
      throw new NotFoundException('Event not found or not publicly active.');
    }
    return event;
  }

  async getPublicEventOverview(slug: string): Promise<{
    event: Event;
    landingPage: SerializedLandingPage;
    tickets: SerializedTicketCategory[];
  }> {
    const event = await this.getPublicVisibleEventOrThrow(slug);
    const [landingPage, tickets] = await Promise.all([
      this.landingPagesService.getPublicLandingPageByEvent(event),
      this.ticketCategoriesService.listPublicByEventId(event.id),
    ]);
    return { event, landingPage, tickets };
  }

  async getPublicLandingPage(slug: string): Promise<SerializedLandingPage> {
    const event = await this.getPublicVisibleEventOrThrow(slug);
    return this.landingPagesService.getPublicLandingPageByEvent(event);
  }

  async getPublicForm(slug: string): Promise<SerializedRegistrationForm> {
    const event = await this.getPublicVisibleEventOrThrow(slug);
    return this.registrationFormsService.getPublicByEventId(event.id);
  }

  async getPublicTickets(slug: string): Promise<SerializedTicketCategory[]> {
    const event = await this.getPublicVisibleEventOrThrow(slug);
    return this.ticketCategoriesService.listPublicByEventId(event.id);
  }

  async getPublicRegistrationByCode(
    slug: string,
    registrationCode: string,
  ): Promise<{ event: Event; registration: SerializedRegistration }> {
    const event = await this.getPublicVisibleEventOrThrow(slug);
    const reg = await this.registrationRepo.findOne({
      where: {
        eventId: event.id,
        registrationCode: registrationCode.trim(),
      },
      relations: ['answers'],
    });
    if (!reg) {
      throw new NotFoundException('Registration record not found.');
    }
    return {
      event,
      registration: this.serializeRegistration(reg, event.name),
    };
  }

  async submitPublicRegistration(
    slug: string,
    dto: PublicRegisterDto,
  ): Promise<SerializedRegistration> {
    const { savedRegistration, event } = await this.dataSource.transaction(
      async (manager) => {
        const txEventRepo = manager.getRepository(Event);
        const txTicketRepo = manager.getRepository(TicketCategory);
        const txFormRepo = manager.getRepository(RegistrationForm);
        const txRegRepo = manager.getRepository(Registration);
        const txAnswerRepo = manager.getRepository(RegistrationAnswer);

        const evt = await txEventRepo.findOne({ where: { slug } });
        if (!evt) {
          throw new NotFoundException('Event could not be found.');
        }
        if (evt.status !== EventStatus.PUBLISHED) {
          throw new BadRequestException(
            'Registrations are currently closed or unavailable for this event.',
          );
        }

        // Row-level pessimistic write lock prevents overbooking under concurrent requests.
        const selectedTicket = await txTicketRepo.findOne({
          where: { id: dto.ticketCategoryId, eventId: evt.id },
          lock: { mode: 'pessimistic_write' },
        });
        if (!selectedTicket) {
          throw new NotFoundException(
            'Selected ticket category was not found.',
          );
        }

        const availability =
          this.ticketCategoriesService.evaluateAvailability(selectedTicket);
        if (!availability.available) {
          throw new BadRequestException(
            `Ticket "${selectedTicket.name}" is unavailable (${availability.reason}).`,
          );
        }

        const totalConfirmed = await txRegRepo.count({
          where: { eventId: evt.id, status: RegistrationStatus.CONFIRMED },
        });
        if (totalConfirmed >= evt.maxRegistrations) {
          throw new BadRequestException(
            'This event has reached its maximum registration capacity.',
          );
        }

        const form = await txFormRepo.findOne({
          where: { eventId: evt.id },
          relations: ['fields'],
        });
        const sortedFields = [...(form?.fields || [])].sort(
          (a, b) => a.displayOrder - b.displayOrder,
        );

        this.registrationFormsService.validateSubmittedAnswers(
          sortedFields,
          dto.answers || {},
        );

        const identity = this.extractParticipantIdentity(dto, sortedFields);

        const duplicate = await txRegRepo
          .createQueryBuilder('reg')
          .where('reg.eventId = :eventId', { eventId: evt.id })
          .andWhere('reg.status = :status', {
            status: RegistrationStatus.CONFIRMED,
          })
          .andWhere('LOWER(reg.participantEmail) = :email', {
            email: identity.email,
          })
          .getOne();

        if (duplicate) {
          throw new ConflictException(
            'This email address is already registered for this event.',
          );
        }

        selectedTicket.registeredCount += 1;
        await txTicketRepo.save(selectedTicket);

        const registrationCode =
          await this.generateUniqueRegistrationCode(manager);

        const reg = await txRegRepo.save(
          txRegRepo.create({
            registrationCode,
            eventId: evt.id,
            ticketCategoryId: selectedTicket.id,
            ticketCategoryName: selectedTicket.name,
            participantName: identity.name,
            participantEmail: identity.email,
            participantPhone: identity.phone,
            status: RegistrationStatus.CONFIRMED,
            registeredAt: new Date(),
          }),
        );

        const fieldByName = new Map(sortedFields.map((f) => [f.name, f]));
        const answerEntities = Object.entries(dto.answers || {}).map(
          ([fieldName, value]) => {
            const matchedField = fieldByName.get(fieldName);
            return txAnswerRepo.create({
              registrationId: reg.id,
              formFieldId: matchedField?.id || null,
              fieldName,
              fieldLabel: matchedField?.label || fieldName,
              valueJson: value ?? '',
            });
          },
        );

        reg.answers =
          answerEntities.length > 0
            ? await txAnswerRepo.save(answerEntities)
            : [];

        return { savedRegistration: reg, event: evt };
      },
    );

    await this.mailService.sendRegistrationConfirmation({
      to: savedRegistration.participantEmail,
      participantName: savedRegistration.participantName,
      eventName: event.name,
      registrationCode: savedRegistration.registrationCode,
      ticketCategoryName: savedRegistration.ticketCategoryName,
      eventDate: event.date,
      eventTime: `${event.startTime} – ${event.endTime}`,
      venue: event.venue,
    });

    return this.serializeRegistration(savedRegistration, event.name);
  }

  private async queryEventRegistrations(
    eventId: string,
    query: QueryRegistrationsDto,
    paginate: boolean,
  ): Promise<{
    items: Registration[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 25;

    const qb = this.registrationRepo
      .createQueryBuilder('reg')
      .leftJoinAndSelect('reg.answers', 'answers')
      .where('reg.eventId = :eventId', { eventId })
      .orderBy('reg.registeredAt', 'DESC');

    if (query.ticketCategoryId) {
      qb.andWhere('reg.ticketCategoryId = :ticketCategoryId', {
        ticketCategoryId: query.ticketCategoryId,
      });
    }

    if (query.date) {
      qb.andWhere("TO_CHAR(reg.registeredAt, 'YYYY-MM-DD') = :regDate", {
        regDate: query.date,
      });
    }

    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(reg.participantName) LIKE :s OR LOWER(reg.participantEmail) LIKE :s OR LOWER(reg.participantPhone) LIKE :s OR LOWER(reg.registrationCode) LIKE :s)',
        { s },
      );
    }

    if (paginate) {
      qb.skip((page - 1) * limit).take(limit);
    }

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  async listByEvent(
    eventId: string,
    organizationId: string,
    query: QueryRegistrationsDto,
  ): Promise<{
    items: SerializedRegistration[];
    total: number;
    page: number;
    limit: number;
  }> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const result = await this.queryEventRegistrations(eventId, query, true);

    return {
      items: result.items.map((r) => this.serializeRegistration(r, event.name)),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  async getEventRegistrationDetail(
    eventId: string,
    registrationId: string,
    organizationId: string,
  ): Promise<SerializedRegistration> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );

    const reg = await this.registrationRepo.findOne({
      where: { id: registrationId, eventId },
      relations: ['answers'],
    });
    if (!reg) {
      throw new NotFoundException('Registration not found.');
    }
    return this.serializeRegistration(reg, event.name);
  }

  private async queryOrganizationRegistrations(
    organizationId: string,
    query: QueryRegistrationsDto,
    paginate: boolean,
  ): Promise<{
    items: Registration[];
    total: number;
    page: number;
    limit: number;
    eventMap: Map<string, string>;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 25;

    if (query.eventId) {
      await this.eventsService.verifyOwnership(query.eventId, organizationId);
    }

    const orgEvents = await this.eventRepo.find({
      where: { organizationId },
      select: ['id', 'name'],
    });
    const eventMap = new Map(orgEvents.map((e) => [e.id, e.name]));

    if (orgEvents.length === 0) {
      return { items: [], total: 0, page, limit, eventMap };
    }

    const qb = this.registrationRepo
      .createQueryBuilder('reg')
      .leftJoinAndSelect('reg.answers', 'answers')
      .where('reg.eventId IN (:...eventIds)', {
        eventIds: orgEvents.map((e) => e.id),
      })
      .orderBy('reg.registeredAt', 'DESC');

    if (query.eventId) {
      qb.andWhere('reg.eventId = :eventId', { eventId: query.eventId });
    }

    if (query.date) {
      qb.andWhere("TO_CHAR(reg.registeredAt, 'YYYY-MM-DD') = :regDate", {
        regDate: query.date,
      });
    }

    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(reg.participantName) LIKE :s OR LOWER(reg.participantEmail) LIKE :s OR LOWER(reg.participantPhone) LIKE :s OR LOWER(reg.registrationCode) LIKE :s)',
        { s },
      );
    }

    if (paginate) {
      qb.skip((page - 1) * limit).take(limit);
    }

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit, eventMap };
  }

  async listByOrganization(
    organizationId: string,
    query: QueryRegistrationsDto,
  ): Promise<{
    items: SerializedRegistration[];
    total: number;
    page: number;
    limit: number;
  }> {
    const result = await this.queryOrganizationRegistrations(
      organizationId,
      query,
      true,
    );

    return {
      items: result.items.map((r) =>
        this.serializeRegistration(r, result.eventMap.get(r.eventId)),
      ),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  private escapeCsvCell(value: unknown): string {
    let str = '';
    if (Array.isArray(value)) {
      str = value.join('; ');
    } else if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      str = String(value);
    } else if (value && typeof value === 'object') {
      str = JSON.stringify(value);
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  private buildCsvContent(
    participants: SerializedRegistration[],
    includeEventColumn: boolean,
  ): string {
    const dynamicKeys = Array.from(
      new Set(participants.flatMap((p) => Object.keys(p.answers || {}))),
    );

    const headers = [
      'Registration ID',
      ...(includeEventColumn ? ['Event'] : []),
      'Participant Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registered At',
      ...dynamicKeys,
    ];

    const rows = participants.map((p) => [
      p.registrationCode,
      ...(includeEventColumn ? [p.eventName || ''] : []),
      p.participantName,
      p.participantEmail,
      p.participantPhone,
      p.ticketCategoryName,
      p.status,
      new Date(p.registeredAt).toISOString(),
      ...dynamicKeys.map((k) => p.answers?.[k] ?? ''),
    ]);

    return [
      headers.map((h) => this.escapeCsvCell(h)).join(','),
      ...rows.map((row) => row.map((c) => this.escapeCsvCell(c)).join(',')),
    ].join('\n');
  }

  async exportCsvForEvent(
    eventId: string,
    organizationId: string,
    query: QueryRegistrationsDto,
  ): Promise<{ filename: string; csv: string }> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const result = await this.queryEventRegistrations(eventId, query, false);
    const serialized = result.items.map((r) =>
      this.serializeRegistration(r, event.name),
    );
    const safeName = event.slug || 'event';

    return {
      filename: `${safeName}-participants.csv`,
      csv: this.buildCsvContent(serialized, false),
    };
  }

  async exportCsvForOrganization(
    organizationId: string,
    query: QueryRegistrationsDto,
  ): Promise<{ filename: string; csv: string }> {
    const result = await this.queryOrganizationRegistrations(
      organizationId,
      query,
      false,
    );
    const serialized = result.items.map((r) =>
      this.serializeRegistration(r, result.eventMap.get(r.eventId)),
    );

    return {
      filename: 'organization-participants.csv',
      csv: this.buildCsvContent(serialized, true),
    };
  }
}

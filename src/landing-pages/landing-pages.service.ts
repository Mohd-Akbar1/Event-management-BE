import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  createDefaultLandingSections,
  createSectionPresetInput,
  resolveTemplateAccentColor,
} from '../common/utils/default-event-presets.util';
import { Event } from '../events/entities/event.entity';
import { EventsService } from '../events/events.service';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import {
  CreateSectionDto,
  SaveLandingPageDto,
  SectionInputDto,
  UpdateAppearanceDto,
  UpdateSectionDto,
} from './dto/landing-page.dto';
import { LandingPageSection } from './entities/landing-page-section.entity';
import { LandingPage } from './entities/landing-page.entity';

export interface SerializedLandingSection {
  id: string;
  landingPageId: string;
  type: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  enabled: boolean;
  displayOrder: number;
  order: number;
  contentJson: Record<string, unknown>;
  styleJson: Record<string, unknown>;
  style: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SerializedLandingPage {
  id: string;
  eventId: string;
  template: string;
  primaryColor: string;
  fontFamily: string;
  sections: SerializedLandingSection[];
  updatedAt: Date;
}

@Injectable()
export class LandingPagesService {
  constructor(
    @InjectRepository(LandingPage)
    private readonly landingPageRepo: Repository<LandingPage>,
    @InjectRepository(LandingPageSection)
    private readonly sectionRepo: Repository<LandingPageSection>,
    @InjectRepository(TicketCategory)
    private readonly ticketRepo: Repository<TicketCategory>,
    private readonly eventsService: EventsService,
    private readonly dataSource: DataSource,
  ) {}

  serializeSection(sec: LandingPageSection): SerializedLandingSection {
    const content = sec.contentJson || {};
    const style = sec.styleJson || {};
    return {
      id: sec.id,
      landingPageId: sec.landingPageId,
      type: sec.type,
      title: sec.title,
      subtitle: sec.subtitle,
      description: sec.description,
      enabled: sec.enabled,
      displayOrder: sec.displayOrder,
      order: sec.displayOrder,
      contentJson: content,
      styleJson: style,
      style,
      ...content,
    };
  }

  serializeLandingPage(lp: LandingPage): SerializedLandingPage {
    const sorted = [...(lp.sections || [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    return {
      id: lp.id,
      eventId: lp.eventId,
      template: lp.template,
      primaryColor: lp.primaryColor,
      fontFamily: lp.fontFamily,
      sections: sorted.map((s) => this.serializeSection(s)),
      updatedAt: lp.updatedAt,
    };
  }

  private extractContentJson(
    input: Partial<SectionInputDto | UpdateSectionDto>,
    existing: Record<string, unknown> = {},
  ): Record<string, unknown> {
    const next: Record<string, unknown> = {
      ...existing,
      ...(input.contentJson || {}),
    };

    const contentKeys = [
      'ctaText',
      'bannerImage',
      'highlights',
      'scheduleItems',
      'speakers',
      'sponsors',
      'venueDetails',
      'faqs',
      'contactInfo',
    ] as const;

    for (const key of contentKeys) {
      if (input[key] !== undefined) {
        next[key] = input[key];
      }
    }
    return next;
  }

  private extractStyleJson(
    input: Partial<SectionInputDto | UpdateSectionDto>,
    existing: Record<string, unknown> = {},
  ): Record<string, unknown> {
    return {
      ...existing,
      ...(input.style || {}),
      ...(input.styleJson || {}),
    };
  }

  private async loadOrCreateEntity(event: Event): Promise<LandingPage> {
    const existing = await this.landingPageRepo.findOne({
      where: { eventId: event.id },
      relations: ['sections'],
    });
    if (existing) {
      return existing;
    }

    const landingPage = await this.landingPageRepo.save(
      this.landingPageRepo.create({
        eventId: event.id,
        template: 'modern-tech',
        primaryColor: '#6758E8',
        fontFamily: 'Plus Jakarta Sans',
      }),
    );

    const defaults = createDefaultLandingSections(event, '#6758E8');
    landingPage.sections = await this.sectionRepo.save(
      defaults.map((d) =>
        this.sectionRepo.create({
          ...d,
          landingPageId: landingPage.id,
        }),
      ),
    );
    return landingPage;
  }

  async getByEventId(
    eventId: string,
    organizationId: string,
  ): Promise<SerializedLandingPage> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);
    return this.serializeLandingPage(lp);
  }

  async createOrInitialize(
    eventId: string,
    organizationId: string,
    dto: SaveLandingPageDto,
  ): Promise<SerializedLandingPage> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const existing = await this.landingPageRepo.findOne({
      where: { eventId: event.id },
      relations: ['sections'],
    });

    if (existing && (!dto.sections || dto.sections.length === 0)) {
      return this.serializeLandingPage(existing);
    }

    return this.saveLandingPage(eventId, organizationId, dto);
  }

  async saveLandingPage(
    eventId: string,
    organizationId: string,
    dto: SaveLandingPageDto,
  ): Promise<SerializedLandingPage> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );

    const updated = await this.dataSource.transaction(async (manager) => {
      const txLpRepo = manager.getRepository(LandingPage);
      const txSecRepo = manager.getRepository(LandingPageSection);

      let lp = await txLpRepo.findOne({
        where: { eventId: event.id },
        relations: ['sections'],
      });

      const template = dto.template ?? lp?.template ?? 'modern-tech';
      const primaryColor =
        dto.primaryColor ??
        lp?.primaryColor ??
        resolveTemplateAccentColor(template);
      const fontFamily =
        dto.fontFamily ?? lp?.fontFamily ?? 'Plus Jakarta Sans';

      if (!lp) {
        lp = await txLpRepo.save(
          txLpRepo.create({
            eventId: event.id,
            template,
            primaryColor,
            fontFamily,
          }),
        );
      } else {
        lp.template = template;
        lp.primaryColor = primaryColor;
        lp.fontFamily = fontFamily;
        lp = await txLpRepo.save(lp);
      }

      if (dto.sections) {
        await txSecRepo.delete({ landingPageId: lp.id });
        const sectionsToInsert = dto.sections.map((sec, idx) =>
          txSecRepo.create({
            landingPageId: lp.id,
            type: sec.type,
            title: sec.title.trim(),
            subtitle: sec.subtitle ?? null,
            description: sec.description ?? null,
            enabled: sec.enabled ?? true,
            displayOrder: idx,
            contentJson: this.extractContentJson(sec),
            styleJson: this.extractStyleJson(sec),
          }),
        );
        lp.sections = await txSecRepo.save(sectionsToInsert);
      } else if (!lp.sections || lp.sections.length === 0) {
        const defaults = createDefaultLandingSections(event, primaryColor);
        lp.sections = await txSecRepo.save(
          defaults.map((d) =>
            txSecRepo.create({
              ...d,
              landingPageId: lp.id,
            }),
          ),
        );
      }

      return lp;
    });

    return this.serializeLandingPage(updated);
  }

  async addSection(
    eventId: string,
    organizationId: string,
    dto: CreateSectionDto,
  ): Promise<SerializedLandingSection> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);
    const nextOrder = dto.displayOrder ?? lp.sections.length;

    const preset = createSectionPresetInput(
      dto.type,
      event,
      nextOrder,
      lp.primaryColor,
    );

    const created = await this.sectionRepo.save(
      this.sectionRepo.create({
        landingPageId: lp.id,
        type: dto.type,
        title: dto.title?.trim() || preset.title,
        subtitle: dto.subtitle ?? preset.subtitle,
        description: dto.description ?? preset.description,
        enabled: dto.enabled ?? true,
        displayOrder: nextOrder,
        contentJson: {
          ...preset.contentJson,
          ...(dto.contentJson || {}),
        },
        styleJson: {
          ...preset.styleJson,
          ...(dto.style || {}),
          ...(dto.styleJson || {}),
        },
      }),
    );

    return this.serializeSection(created);
  }

  async updateSection(
    eventId: string,
    organizationId: string,
    sectionId: string,
    dto: UpdateSectionDto,
  ): Promise<SerializedLandingSection> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);

    const section = await this.sectionRepo.findOne({
      where: { id: sectionId, landingPageId: lp.id },
    });
    if (!section) {
      throw new NotFoundException('Landing page section not found.');
    }

    if (dto.title !== undefined) section.title = dto.title.trim();
    if (dto.subtitle !== undefined) section.subtitle = dto.subtitle;
    if (dto.description !== undefined) section.description = dto.description;
    if (dto.enabled !== undefined) section.enabled = dto.enabled;
    if (dto.displayOrder !== undefined) {
      section.displayOrder = dto.displayOrder;
    } else if (dto.order !== undefined) {
      section.displayOrder = dto.order;
    }

    section.contentJson = this.extractContentJson(dto, section.contentJson);
    section.styleJson = this.extractStyleJson(dto, section.styleJson);

    const saved = await this.sectionRepo.save(section);
    return this.serializeSection(saved);
  }

  async deleteSection(
    eventId: string,
    organizationId: string,
    sectionId: string,
  ): Promise<{ deleted: true; id: string }> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);

    const target = lp.sections.find((s) => s.id === sectionId);
    if (!target) {
      throw new NotFoundException('Landing page section not found.');
    }
    if (lp.sections.length <= 1) {
      throw new BadRequestException(
        'Landing page must contain at least one section.',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const txSecRepo = manager.getRepository(LandingPageSection);
      await txSecRepo.delete({ id: sectionId, landingPageId: lp.id });

      const remaining = await txSecRepo.find({
        where: { landingPageId: lp.id },
        order: { displayOrder: 'ASC' },
      });
      await txSecRepo.save(
        remaining.map((sec, idx) => ({ ...sec, displayOrder: idx })),
      );
    });

    return { deleted: true, id: sectionId };
  }

  async reorderSections(
    eventId: string,
    organizationId: string,
    sectionIds: string[],
  ): Promise<SerializedLandingSection[]> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);

    const sectionMap = new Map(lp.sections.map((s) => [s.id, s]));
    for (const sid of sectionIds) {
      if (!sectionMap.has(sid)) {
        throw new BadRequestException(
          `Section ${sid} does not belong to this event landing page.`,
        );
      }
    }

    const orderedSet = new Set(sectionIds);
    const remaining = lp.sections
      .filter((s) => !orderedSet.has(s.id))
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((s) => s.id);

    const finalOrderIds = [...sectionIds, ...remaining];

    const updatedSections = await this.dataSource.transaction(
      async (manager) => {
        const txSecRepo = manager.getRepository(LandingPageSection);
        const entities = finalOrderIds.map((sid, idx) => {
          const sec = sectionMap.get(sid)!;
          sec.displayOrder = idx;
          return sec;
        });
        return txSecRepo.save(entities);
      },
    );

    return updatedSections
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((s) => this.serializeSection(s));
  }

  async updateAppearance(
    eventId: string,
    organizationId: string,
    dto: UpdateAppearanceDto,
  ): Promise<SerializedLandingPage> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);

    if (dto.template !== undefined) lp.template = dto.template;
    if (dto.primaryColor !== undefined) lp.primaryColor = dto.primaryColor;
    if (dto.fontFamily !== undefined) lp.fontFamily = dto.fontFamily;

    await this.landingPageRepo.save(lp);

    if (dto.primaryColor && dto.applyAccentToSections !== false) {
      lp.sections = await this.sectionRepo.save(
        lp.sections.map((sec) => ({
          ...sec,
          styleJson: {
            ...(sec.styleJson || {}),
            accentColor: dto.primaryColor,
          },
        })),
      );
    }

    return this.serializeLandingPage(lp);
  }

  async getPreview(
    eventId: string,
    organizationId: string,
  ): Promise<{
    event: Event;
    landingPage: SerializedLandingPage;
    tickets: Array<TicketCategory & { remainingSeats: number }>;
  }> {
    const event = await this.eventsService.verifyOwnership(
      eventId,
      organizationId,
    );
    const lp = await this.loadOrCreateEntity(event);
    const tickets = await this.ticketRepo.find({
      where: { eventId: event.id },
      order: { createdAt: 'ASC' },
    });

    return {
      event,
      landingPage: this.serializeLandingPage(lp),
      tickets: tickets.map((t) => ({
        ...t,
        remainingSeats: Math.max(0, t.quantity - t.registeredCount),
      })),
    };
  }

  async getPublicLandingPageByEvent(
    event: Event,
  ): Promise<SerializedLandingPage> {
    const lp = await this.loadOrCreateEntity(event);
    return this.serializeLandingPage(lp);
  }
}

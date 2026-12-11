import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event, EventStatus } from '../events/entities/event.entity';
import { EventsService, EventWithCount } from '../events/events.service';
import {
  Registration,
  RegistrationStatus,
} from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';

export interface DashboardOverTimePoint {
  sortKey: string;
  label: string;
  registrations: number;
}

export interface RecentRegistrationSummary {
  id: string;
  registrationId: string;
  registrationCode: string;
  eventId: string;
  eventName: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  status: RegistrationStatus;
  registeredAt: Date;
}

export interface OrganizationDashboardStats {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEventsCount: number;
  pastEventsCount: number;
  upcomingEvents: EventWithCount[];
  pastEvents: EventWithCount[];
  registrationsOverTime: DashboardOverTimePoint[];
  recentRegistrations: RecentRegistrationSummary[];
}

export interface EventStatsResponse {
  eventId: string;
  totalRegistrations: number;
  totalCapacity: number;
  totalRemainingSeats: number;
  fillRate: number;
  ticketBreakdown: Array<{
    id: string;
    name: string;
    quantity: number;
    registeredCount: number;
    remainingSeats: number;
    isActive: boolean;
  }>;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatShortDateLabel(isoDate: string): string {
  const [, monthStr, dayStr] = isoDate.split('-');
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  const monthName = MONTH_NAMES[monthIdx] || monthStr;
  return `${monthName} ${day}`;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectRepository(Registration)
    private readonly registrationRepo: Repository<Registration>,
    @InjectRepository(TicketCategory)
    private readonly ticketRepo: Repository<TicketCategory>,
    private readonly eventsService: EventsService,
  ) {}

  async getOrganizationDashboard(
    organizationId: string,
  ): Promise<OrganizationDashboardStats> {
    const events = await this.eventsService.listByOrganization(
      organizationId,
      {},
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingEvents = events.filter((e) => e.date >= todayStr);
    const pastEvents = events.filter((e) => e.date < todayStr);
    const activeEvents = events.filter(
      (e) => e.status === EventStatus.PUBLISHED,
    ).length;

    const eventNameMap = new Map(events.map((e) => [e.id, e.name]));

    let totalRegistrations = 0;
    let recentRegs: Registration[] = [];
    let dailyRows: Array<{ day: string; count: string }> = [];

    if (events.length > 0) {
      const eventIds = events.map((e) => e.id);

      totalRegistrations = await this.registrationRepo
        .createQueryBuilder('reg')
        .where('reg.eventId IN (:...eventIds)', { eventIds })
        .andWhere('reg.status = :status', {
          status: RegistrationStatus.CONFIRMED,
        })
        .getCount();

      recentRegs = await this.registrationRepo
        .createQueryBuilder('reg')
        .where('reg.eventId IN (:...eventIds)', { eventIds })
        .orderBy('reg.registeredAt', 'DESC')
        .limit(10)
        .getMany();

      dailyRows = await this.registrationRepo
        .createQueryBuilder('reg')
        .select("TO_CHAR(reg.registeredAt, 'YYYY-MM-DD')", 'day')
        .addSelect('COUNT(reg.id)', 'count')
        .where('reg.eventId IN (:...eventIds)', { eventIds })
        .andWhere('reg.status = :status', {
          status: RegistrationStatus.CONFIRMED,
        })
        .groupBy("TO_CHAR(reg.registeredAt, 'YYYY-MM-DD')")
        .orderBy('day', 'ASC')
        .getRawMany<{ day: string; count: string }>();
    }

    const registrationsOverTime: DashboardOverTimePoint[] = dailyRows
      .slice(-10)
      .map((row) => ({
        sortKey: row.day,
        label: formatShortDateLabel(row.day),
        registrations: Number(row.count),
      }));

    const recentRegistrations: RecentRegistrationSummary[] = recentRegs.map(
      (r) => ({
        id: r.id,
        registrationId: r.registrationCode,
        registrationCode: r.registrationCode,
        eventId: r.eventId,
        eventName: eventNameMap.get(r.eventId) || 'Event',
        ticketCategoryId: r.ticketCategoryId,
        ticketCategoryName: r.ticketCategoryName,
        participantName: r.participantName,
        participantEmail: r.participantEmail,
        participantPhone: r.participantPhone,
        status: r.status,
        registeredAt: r.registeredAt,
      }),
    );

    return {
      totalEvents: events.length,
      activeEvents,
      totalRegistrations,
      upcomingEventsCount: upcomingEvents.length,
      pastEventsCount: pastEvents.length,
      upcomingEvents,
      pastEvents,
      registrationsOverTime,
      recentRegistrations,
    };
  }

  async getEventStats(
    eventId: string,
    organizationId: string,
  ): Promise<EventStatsResponse> {
    await this.eventsService.verifyOwnership(eventId, organizationId);

    const [tickets, totalRegistrations] = await Promise.all([
      this.ticketRepo.find({
        where: { eventId },
        order: { createdAt: 'ASC' },
      }),
      this.registrationRepo.count({
        where: { eventId, status: RegistrationStatus.CONFIRMED },
      }),
    ]);

    const ticketBreakdown = tickets.map((t) => ({
      id: t.id,
      name: t.name,
      quantity: t.quantity,
      registeredCount: t.registeredCount,
      remainingSeats: Math.max(0, t.quantity - t.registeredCount),
      isActive: t.isActive,
    }));

    const totalCapacity = ticketBreakdown.reduce(
      (acc, t) => acc + t.quantity,
      0,
    );
    const totalRemainingSeats = ticketBreakdown.reduce(
      (acc, t) => acc + t.remainingSeats,
      0,
    );
    const claimed = Math.max(0, totalCapacity - totalRemainingSeats);
    const fillRate =
      totalCapacity > 0 ? Math.round((claimed / totalCapacity) * 100) : 0;

    return {
      eventId,
      totalRegistrations,
      totalCapacity,
      totalRemainingSeats,
      fillRate,
      ticketBreakdown,
    };
  }
}

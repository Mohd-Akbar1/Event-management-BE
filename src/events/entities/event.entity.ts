import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import { LandingPage } from '../../landing-pages/entities/landing-page.entity';
import { RegistrationForm } from '../../registration-forms/entities/registration-form.entity';
import { TicketCategory } from '../../ticket-categories/entities/ticket-category.entity';
import { Registration } from '../../registrations/entities/registration.entity';

export enum EventMode {
  OFFLINE = 'offline',
  ONLINE = 'online',
  HYBRID = 'hybrid',
}

export enum EventStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  CLOSED = 'closed',
  CANCELLED = 'cancelled',
}

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_events_organization_id')
  @Column({ type: 'uuid' })
  organizationId: string;

  @ManyToOne(() => Organization, (org) => org.events, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @Index('IDX_events_slug', { unique: true })
  @Column({ type: 'varchar', length: 180, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 60 })
  category: string;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', length: 10 })
  startTime: string;

  @Column({ type: 'varchar', length: 10 })
  endTime: string;

  @Column({
    type: 'enum',
    enum: EventMode,
    default: EventMode.OFFLINE,
  })
  mode: EventMode;

  @Column({ type: 'varchar', length: 255 })
  venue: string;

  @Column({ type: 'text', nullable: true })
  meetingLink: string | null;

  @Column({ type: 'varchar', length: 150 })
  organizerName: string;

  @Column({ type: 'varchar', length: 180 })
  contactEmail: string;

  @Column({ type: 'varchar', length: 30 })
  contactPhone: string;

  @Column({ type: 'text', nullable: true })
  bannerUrl: string | null;

  @Column({ type: 'text', nullable: true })
  logoUrl: string | null;

  @Index('IDX_events_status')
  @Column({
    type: 'enum',
    enum: EventStatus,
    default: EventStatus.DRAFT,
  })
  status: EventStatus;

  @Column({ type: 'int', default: 200 })
  maxRegistrations: number;

  @OneToOne(() => LandingPage, (landingPage) => landingPage.event)
  landingPage: LandingPage;

  @OneToOne(() => RegistrationForm, (form) => form.event)
  registrationForm: RegistrationForm;

  @OneToMany(() => TicketCategory, (ticket) => ticket.event)
  ticketCategories: TicketCategory[];

  @OneToMany(() => Registration, (registration) => registration.event)
  registrations: Registration[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

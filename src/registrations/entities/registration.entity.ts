import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity';
import { TicketCategory } from '../../ticket-categories/entities/ticket-category.entity';
import { RegistrationAnswer } from './registration-answer.entity';

export enum RegistrationStatus {
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

@Index('IDX_registrations_event_email', ['eventId', 'participantEmail'])
@Entity('registrations')
export class Registration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_registrations_code', { unique: true })
  @Column({ type: 'varchar', length: 30, unique: true })
  registrationCode: string;

  @Index('IDX_registrations_event_id')
  @Column({ type: 'uuid' })
  eventId: string;

  @ManyToOne(() => Event, (event) => event.registrations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'eventId' })
  event: Event;

  @Index('IDX_registrations_ticket_category_id')
  @Column({ type: 'uuid' })
  ticketCategoryId: string;

  @ManyToOne(() => TicketCategory, (ticket) => ticket.registrations, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'ticketCategoryId' })
  ticketCategory: TicketCategory;

  @Column({ type: 'varchar', length: 120 })
  ticketCategoryName: string;

  @Column({ type: 'varchar', length: 150 })
  participantName: string;

  @Column({ type: 'varchar', length: 180 })
  participantEmail: string;

  @Column({ type: 'varchar', length: 30 })
  participantPhone: string;

  @Column({
    type: 'enum',
    enum: RegistrationStatus,
    default: RegistrationStatus.CONFIRMED,
  })
  status: RegistrationStatus;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  registeredAt: Date;

  @OneToMany(() => RegistrationAnswer, (answer) => answer.registration, {
    cascade: true,
  })
  answers: RegistrationAnswer[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity';
import { LandingPageSection } from './landing-page-section.entity';

@Entity('landing_pages')
export class LandingPage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  eventId: string;

  @OneToOne(() => Event, (event) => event.landingPage, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'eventId' })
  event: Event;

  @Column({ type: 'varchar', length: 60, default: 'modern-tech' })
  template: string;

  @Column({ type: 'varchar', length: 20, default: '#6758E8' })
  primaryColor: string;

  @Column({ type: 'varchar', length: 60, default: 'Plus Jakarta Sans' })
  fontFamily: string;

  @OneToMany(() => LandingPageSection, (section) => section.landingPage, {
    cascade: true,
  })
  sections: LandingPageSection[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

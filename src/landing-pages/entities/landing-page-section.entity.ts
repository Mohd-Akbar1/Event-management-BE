import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LandingPage } from './landing-page.entity';

export enum LandingSectionType {
  HERO = 'hero',
  ABOUT = 'about',
  SCHEDULE = 'schedule',
  SPEAKERS = 'speakers',
  SPONSORS = 'sponsors',
  VENUE = 'venue',
  FAQS = 'faqs',
  CONTACT = 'contact',
}

@Entity('landing_page_sections')
export class LandingPageSection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_landing_page_sections_landing_page_id')
  @Column({ type: 'uuid' })
  landingPageId: string;

  @ManyToOne(() => LandingPage, (lp) => lp.sections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'landingPageId' })
  landingPage: LandingPage;

  @Column({
    type: 'enum',
    enum: LandingSectionType,
  })
  type: LandingSectionType;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  subtitle: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'jsonb', default: () => "'{}'" })
  contentJson: Record<string, unknown>;

  @Column({ type: 'jsonb', default: () => "'{}'" })
  styleJson: Record<string, unknown>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Registration } from './registration.entity';
import { FormField } from '../../registration-forms/entities/form-field.entity';

@Entity('registration_answers')
export class RegistrationAnswer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_registration_answers_registration_id')
  @Column({ type: 'uuid' })
  registrationId: string;

  @ManyToOne(() => Registration, (registration) => registration.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'registrationId' })
  registration: Registration;

  @Column({ type: 'uuid', nullable: true })
  formFieldId: string | null;

  @ManyToOne(() => FormField, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'formFieldId' })
  formField: FormField | null;

  @Column({ type: 'varchar', length: 120 })
  fieldName: string;

  @Column({ type: 'varchar', length: 150 })
  fieldLabel: string;

  @Column({ type: 'jsonb' })
  valueJson: unknown;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

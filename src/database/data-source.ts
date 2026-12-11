import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import * as path from 'path';
import { Event } from '../events/entities/event.entity';
import { LandingPageSection } from '../landing-pages/entities/landing-page-section.entity';
import { LandingPage } from '../landing-pages/entities/landing-page.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { FormField } from '../registration-forms/entities/form-field.entity';
import { RegistrationForm } from '../registration-forms/entities/registration-form.entity';
import { RegistrationAnswer } from '../registrations/entities/registration-answer.entity';
import { Registration } from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';

dotenv.config({
  path: path.resolve(__dirname, '..', '..', '.env'),
});

/**
 * Standalone TypeORM DataSource used by the TypeORM CLI for generating and running migrations.
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: Number(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USERNAME || 'postgres',
  password: String(process.env.DATABASE_PASSWORD ?? ''),
  database: process.env.DATABASE_NAME || 'event_platform',
  entities: [
    Organization,
    Event,
    LandingPage,
    LandingPageSection,
    RegistrationForm,
    FormField,
    TicketCategory,
    Registration,
    RegistrationAnswer,
  ],
  migrations: [path.join(__dirname, 'migrations', '*{.ts,.js}').replace(/\\/g, '/')],
  synchronize: false,
  logging:
    process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

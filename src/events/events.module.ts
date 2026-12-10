import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LandingPageSection } from '../landing-pages/entities/landing-page-section.entity';
import { LandingPage } from '../landing-pages/entities/landing-page.entity';
import { FormField } from '../registration-forms/entities/form-field.entity';
import { RegistrationForm } from '../registration-forms/entities/registration-form.entity';
import { Registration } from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import { Event } from './entities/event.entity';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Event,
      LandingPage,
      LandingPageSection,
      RegistrationForm,
      FormField,
      TicketCategory,
      Registration,
    ]),
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService, TypeOrmModule],
})
export class EventsModule {}

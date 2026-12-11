import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Event } from '../events/entities/event.entity';
import { EventsModule } from '../events/events.module';
import { LandingPagesModule } from '../landing-pages/landing-pages.module';
import { MailModule } from '../mail/mail.module';
import { RegistrationFormsModule } from '../registration-forms/registration-forms.module';
import { TicketCategoriesModule } from '../ticket-categories/ticket-categories.module';
import { RegistrationAnswer } from './entities/registration-answer.entity';
import { Registration } from './entities/registration.entity';
import { PublicEventsController } from './public-events.controller';
import { RegistrationsController } from './registrations.controller';
import { RegistrationsService } from './registrations.service';

@Module({
  imports: [
    EventsModule,
    LandingPagesModule,
    RegistrationFormsModule,
    TicketCategoriesModule,
    MailModule,
    TypeOrmModule.forFeature([Event, Registration, RegistrationAnswer]),
  ],
  controllers: [PublicEventsController, RegistrationsController],
  providers: [RegistrationsService],
  exports: [RegistrationsService, TypeOrmModule],
})
export class RegistrationsModule {}

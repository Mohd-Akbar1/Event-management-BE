import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Event } from '../events/entities/event.entity';
import { EventsModule } from '../events/events.module';
import { Registration } from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    EventsModule,
    TypeOrmModule.forFeature([Event, Registration, TicketCategory]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}

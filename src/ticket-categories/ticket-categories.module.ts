import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../events/events.module';
import { TicketCategory } from './entities/ticket-category.entity';
import { TicketCategoriesController } from './ticket-categories.controller';
import { TicketCategoriesService } from './ticket-categories.service';

@Module({
  imports: [EventsModule, TypeOrmModule.forFeature([TicketCategory])],
  controllers: [TicketCategoriesController],
  providers: [TicketCategoriesService],
  exports: [TicketCategoriesService, TypeOrmModule],
})
export class TicketCategoriesModule {}

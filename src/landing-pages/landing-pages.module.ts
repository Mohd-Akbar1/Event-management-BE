import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../events/events.module';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import { LandingPageSection } from './entities/landing-page-section.entity';
import { LandingPage } from './entities/landing-page.entity';
import { LandingPagesController } from './landing-pages.controller';
import { LandingPagesService } from './landing-pages.service';

@Module({
  imports: [
    EventsModule,
    TypeOrmModule.forFeature([LandingPage, LandingPageSection, TicketCategory]),
  ],
  controllers: [LandingPagesController],
  providers: [LandingPagesService],
  exports: [LandingPagesService, TypeOrmModule],
})
export class LandingPagesModule {}

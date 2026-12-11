import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PublicRegisterDto } from './dto/public-register.dto';
import {
  RegistrationsService,
  SerializedRegistration,
} from './registrations.service';

@Controller('public/events')
export class PublicEventsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Get(':slug')
  async getEventBySlug(@Param('slug') slug: string) {
    return this.registrationsService.getPublicEventOverview(slug);
  }

  @Get(':slug/landing-page')
  async getPublicLandingPage(@Param('slug') slug: string) {
    const landingPage =
      await this.registrationsService.getPublicLandingPage(slug);
    return { landingPage };
  }

  @Get(':slug/form')
  async getPublicForm(@Param('slug') slug: string) {
    const form = await this.registrationsService.getPublicForm(slug);
    return { form };
  }

  @Get(':slug/tickets')
  async getPublicTickets(@Param('slug') slug: string) {
    const items = await this.registrationsService.getPublicTickets(slug);
    return { items };
  }

  @Post(':slug/register')
  async submitRegistration(
    @Param('slug') slug: string,
    @Body() dto: PublicRegisterDto,
  ): Promise<{ registration: SerializedRegistration }> {
    const registration =
      await this.registrationsService.submitPublicRegistration(slug, dto);
    return { registration };
  }

  @Get(':slug/registrations/:registrationCode')
  async getRegistrationByCode(
    @Param('slug') slug: string,
    @Param('registrationCode') registrationCode: string,
  ) {
    return this.registrationsService.getPublicRegistrationByCode(
      slug,
      registrationCode,
    );
  }
}

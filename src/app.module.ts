import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as path from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { buildTypeOrmOptions } from './database/typeorm.config';
import { EventsModule } from './events/events.module';
import { LandingPagesModule } from './landing-pages/landing-pages.module';
import { MailModule } from './mail/mail.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { RegistrationFormsModule } from './registration-forms/registration-forms.module';
import { RegistrationsModule } from './registrations/registrations.module';
import { TicketCategoriesModule } from './ticket-categories/ticket-categories.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(process.cwd(), '.env'),
        path.resolve(__dirname, '..', '.env'),
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ...buildTypeOrmOptions(configService),
        autoLoadEntities: true,
      }),
    }),
    OrganizationsModule,
    AuthModule,
    UploadsModule,
    EventsModule,
    DashboardModule,
    LandingPagesModule,
    RegistrationFormsModule,
    TicketCategoriesModule,
    MailModule,
    RegistrationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

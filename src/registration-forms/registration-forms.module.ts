import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../events/events.module';
import { FormField } from './entities/form-field.entity';
import { RegistrationForm } from './entities/registration-form.entity';
import { RegistrationFormsController } from './registration-forms.controller';
import { RegistrationFormsService } from './registration-forms.service';

@Module({
  imports: [
    EventsModule,
    TypeOrmModule.forFeature([RegistrationForm, FormField]),
  ],
  controllers: [RegistrationFormsController],
  providers: [RegistrationFormsService],
  exports: [RegistrationFormsService, TypeOrmModule],
})
export class RegistrationFormsModule {}

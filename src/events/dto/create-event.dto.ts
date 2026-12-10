import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { FormFieldType } from '../../registration-forms/entities/form-field.entity';
import { EventMode, EventStatus } from '../entities/event.entity';

export class WizardFieldDto {
  @IsEnum(FormFieldType)
  type: FormFieldType;

  @IsString()
  @MinLength(1)
  label: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  placeholder?: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}

export class WizardTicketDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationStartDate must be YYYY-MM-DD',
  })
  registrationStartDate?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationEndDate must be YYYY-MM-DD',
  })
  registrationEndDate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateEventDto {
  @IsString()
  @MinLength(3, { message: 'Event name must be at least 3 characters.' })
  name: string;

  @IsString()
  @MinLength(10, {
    message: 'Event description must be at least 10 characters.',
  })
  description: string;

  @IsString()
  @MinLength(2)
  category: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @IsString()
  @MinLength(4)
  startTime: string;

  @IsString()
  @MinLength(4)
  endTime: string;

  @IsEnum(EventMode)
  mode: EventMode;

  @IsString()
  @MinLength(2)
  venue: string;

  @IsOptional()
  @IsString()
  meetingLink?: string;

  @IsString()
  @MinLength(2)
  organizerName: string;

  @IsEmail()
  contactEmail: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;

  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxRegistrations?: number;

  @IsOptional()
  @IsString()
  template?: string;

  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WizardFieldDto)
  customFields?: WizardFieldDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WizardTicketDto)
  tickets?: WizardTicketDto[];
}

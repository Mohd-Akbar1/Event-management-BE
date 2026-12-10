import { IsEnum, IsOptional, IsString } from 'class-validator';
import { EventStatus } from '../entities/event.entity';

export class QueryEventsDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @IsOptional()
  @IsString()
  category?: string;
}

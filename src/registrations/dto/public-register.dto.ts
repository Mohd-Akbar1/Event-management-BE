import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class PublicRegisterDto {
  @IsUUID('4', { message: 'Please select a valid ticket category.' })
  ticketCategoryId: string;

  @IsOptional()
  @IsString()
  participantName?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  participantEmail?: string;

  @IsOptional()
  @IsString()
  participantPhone?: string;

  @IsObject({ message: 'Form answers must be an object.' })
  answers: Record<string, unknown>;
}

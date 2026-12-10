import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(2, { message: 'Organization name must be at least 2 characters.' })
  name: string;

  @IsEmail({}, { message: 'Enter a valid organization email.' })
  email: string;

  @IsString()
  @MinLength(7, { message: 'Enter a valid contact phone number.' })
  @Matches(/^[+\d\s()-]{7,20}$/, { message: 'Invalid phone format.' })
  phone: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters.' })
  password: string;

  @IsString()
  @MinLength(10, {
    message: 'Provide a brief description (at least 10 characters).',
  })
  description: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}

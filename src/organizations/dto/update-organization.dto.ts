import { IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class UpdateOrganizationDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Organization name must be at least 2 characters.' })
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(7, { message: 'Enter a valid contact phone number.' })
  @Matches(/^[+\d\s()-]{7,20}$/, { message: 'Invalid phone format.' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MinLength(10, {
    message: 'Description must be at least 10 characters.',
  })
  description?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}

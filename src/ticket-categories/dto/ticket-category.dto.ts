import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTicketCategoryDto {
  @IsString()
  @MinLength(1, { message: 'Ticket name is required.' })
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1.' })
  quantity: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationStartDate must be YYYY-MM-DD.',
  })
  registrationStartDate?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationEndDate must be YYYY-MM-DD.',
  })
  registrationEndDate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateTicketCategoryDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1.' })
  quantity?: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationStartDate must be YYYY-MM-DD.',
  })
  registrationStartDate?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'registrationEndDate must be YYYY-MM-DD.',
  })
  registrationEndDate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

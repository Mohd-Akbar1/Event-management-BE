import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { LandingSectionType } from '../entities/landing-page-section.entity';

export class SectionInputDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsEnum(LandingSectionType)
  type: LandingSectionType;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsObject()
  contentJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  styleJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  style?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  ctaText?: string;

  @IsOptional()
  @IsString()
  bannerImage?: string;

  @IsOptional()
  @IsArray()
  highlights?: string[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  scheduleItems?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  speakers?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  sponsors?: Record<string, unknown>[];

  @IsOptional()
  @IsObject()
  venueDetails?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  faqs?: Record<string, unknown>[];

  @IsOptional()
  @IsObject()
  contactInfo?: Record<string, unknown>;
}

export class SaveLandingPageDto {
  @IsOptional()
  @IsString()
  template?: string;

  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  fontFamily?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionInputDto)
  sections?: SectionInputDto[];
}

export class CreateSectionDto {
  @IsEnum(LandingSectionType)
  type: LandingSectionType;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsObject()
  contentJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  styleJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  style?: Record<string, unknown>;
}

export class UpdateSectionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsObject()
  contentJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  styleJson?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  style?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  ctaText?: string;

  @IsOptional()
  @IsString()
  bannerImage?: string;

  @IsOptional()
  @IsArray()
  highlights?: string[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  scheduleItems?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  speakers?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  sponsors?: Record<string, unknown>[];

  @IsOptional()
  @IsObject()
  venueDetails?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @Type(() => Object)
  faqs?: Record<string, unknown>[];

  @IsOptional()
  @IsObject()
  contactInfo?: Record<string, unknown>;
}

export class ReorderSectionsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  sectionIds: string[];
}

export class UpdateAppearanceDto {
  @IsOptional()
  @IsString()
  template?: string;

  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  fontFamily?: string;

  @IsOptional()
  @IsBoolean()
  applyAccentToSections?: boolean;
}

import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { FormFieldType } from '../entities/form-field.entity';

export class FormFieldInputDto {
  @IsOptional()
  @IsString()
  id?: string;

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

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  optionsJson?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

export class SaveRegistrationFormDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldInputDto)
  fields?: FormFieldInputDto[];
}

export class CreateFormFieldDto {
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

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class UpdateFormFieldDto {
  @IsOptional()
  @IsEnum(FormFieldType)
  type?: FormFieldType;

  @IsOptional()
  @IsString()
  @MinLength(1)
  label?: string;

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

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class ReorderFormFieldsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  fieldIds: string[];
}

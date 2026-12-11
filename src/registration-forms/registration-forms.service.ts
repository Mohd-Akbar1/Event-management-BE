import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { createDefaultFormFields } from '../common/utils/default-event-presets.util';
import { slugify } from '../common/utils/slug.util';
import { EventsService } from '../events/events.service';
import {
  CreateFormFieldDto,
  SaveRegistrationFormDto,
  UpdateFormFieldDto,
} from './dto/registration-form.dto';
import { FormField, FormFieldType } from './entities/form-field.entity';
import { RegistrationForm } from './entities/registration-form.entity';

export interface SerializedFormField {
  id: string;
  registrationFormId: string;
  type: FormFieldType;
  label: string;
  name: string;
  placeholder: string | null;
  required: boolean;
  options: string[] | null;
  optionsJson: string[] | null;
  displayOrder: number;
  order: number;
}

export interface SerializedRegistrationForm {
  id: string;
  eventId: string;
  title: string;
  description: string | null;
  fields: SerializedFormField[];
  updatedAt: Date;
}

const CHOICE_TYPES = new Set<FormFieldType>([
  FormFieldType.DROPDOWN,
  FormFieldType.RADIO,
  FormFieldType.CHECKBOX,
]);

@Injectable()
export class RegistrationFormsService {
  constructor(
    @InjectRepository(RegistrationForm)
    private readonly formRepo: Repository<RegistrationForm>,
    @InjectRepository(FormField)
    private readonly fieldRepo: Repository<FormField>,
    private readonly eventsService: EventsService,
    private readonly dataSource: DataSource,
  ) {}

  serializeField(field: FormField): SerializedFormField {
    return {
      id: field.id,
      registrationFormId: field.registrationFormId,
      type: field.type,
      label: field.label,
      name: field.name,
      placeholder: field.placeholder,
      required: field.required,
      options: field.optionsJson,
      optionsJson: field.optionsJson,
      displayOrder: field.displayOrder,
      order: field.displayOrder,
    };
  }

  serializeForm(form: RegistrationForm): SerializedRegistrationForm {
    const sortedFields = [...(form.fields || [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    return {
      id: form.id,
      eventId: form.eventId,
      title: form.title,
      description: form.description,
      fields: sortedFields.map((f) => this.serializeField(f)),
      updatedAt: form.updatedAt,
    };
  }

  private sanitizeFieldName(label: string, fallback: string): string {
    const clean = slugify(label).replace(/-/g, '_');
    return clean || fallback;
  }

  private async loadOrCreateEntity(eventId: string): Promise<RegistrationForm> {
    const existing = await this.formRepo.findOne({
      where: { eventId },
      relations: ['fields'],
    });
    if (existing) {
      return existing;
    }

    const form = await this.formRepo.save(
      this.formRepo.create({
        eventId,
        title: 'Participant Registration',
        description: 'Complete your details below to reserve your free seat.',
      }),
    );

    const defaults = createDefaultFormFields();
    form.fields = await this.fieldRepo.save(
      defaults.map((f) =>
        this.fieldRepo.create({
          ...f,
          registrationFormId: form.id,
        }),
      ),
    );
    return form;
  }

  async getByEventId(
    eventId: string,
    organizationId: string,
  ): Promise<SerializedRegistrationForm> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const form = await this.loadOrCreateEntity(eventId);
    return this.serializeForm(form);
  }

  async getPublicFormEntity(eventId: string): Promise<RegistrationForm> {
    return this.loadOrCreateEntity(eventId);
  }

  async getPublicByEventId(
    eventId: string,
  ): Promise<SerializedRegistrationForm> {
    const form = await this.loadOrCreateEntity(eventId);
    return this.serializeForm(form);
  }

  async saveForm(
    eventId: string,
    organizationId: string,
    dto: SaveRegistrationFormDto,
  ): Promise<SerializedRegistrationForm> {
    await this.eventsService.verifyOwnership(eventId, organizationId);

    if (dto.fields && dto.fields.length === 0) {
      throw new BadRequestException(
        'Registration form must contain at least one field.',
      );
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const txFormRepo = manager.getRepository(RegistrationForm);
      const txFieldRepo = manager.getRepository(FormField);

      let form = await txFormRepo.findOne({
        where: { eventId },
        relations: ['fields'],
      });

      if (!form) {
        form = await txFormRepo.save(
          txFormRepo.create({
            eventId,
            title: dto.title?.trim() || 'Participant Registration',
            description:
              dto.description ??
              'Complete your details below to reserve your free seat.',
          }),
        );
      } else {
        if (dto.title !== undefined) form.title = dto.title.trim();
        if (dto.description !== undefined) form.description = dto.description;
        form = await txFormRepo.save(form);
      }

      if (dto.fields) {
        await txFieldRepo.delete({ registrationFormId: form.id });
        const toInsert = dto.fields.map((f, idx) => {
          const rawOptions = f.options ?? f.optionsJson ?? null;
          const normalizedOptions = CHOICE_TYPES.has(f.type)
            ? rawOptions && rawOptions.length > 0
              ? rawOptions
              : ['Option 1', 'Option 2']
            : null;

          return txFieldRepo.create({
            registrationFormId: form.id,
            type: f.type,
            label: f.label.trim(),
            name:
              f.name?.trim() ||
              this.sanitizeFieldName(f.label, `field_${idx + 1}`),
            placeholder: f.placeholder ?? '',
            required: Boolean(f.required),
            optionsJson: normalizedOptions,
            displayOrder: idx,
          });
        });
        form.fields = await txFieldRepo.save(toInsert);
      } else if (!form.fields || form.fields.length === 0) {
        const defaults = createDefaultFormFields();
        form.fields = await txFieldRepo.save(
          defaults.map((f) =>
            txFieldRepo.create({
              ...f,
              registrationFormId: form.id,
            }),
          ),
        );
      }

      return form;
    });

    return this.serializeForm(saved);
  }

  async addField(
    eventId: string,
    organizationId: string,
    dto: CreateFormFieldDto,
  ): Promise<SerializedFormField> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const form = await this.loadOrCreateEntity(eventId);
    const nextOrder = dto.displayOrder ?? form.fields.length;
    const needsOptions = CHOICE_TYPES.has(dto.type);

    const created = await this.fieldRepo.save(
      this.fieldRepo.create({
        registrationFormId: form.id,
        type: dto.type,
        label: dto.label.trim(),
        name:
          dto.name?.trim() ||
          this.sanitizeFieldName(dto.label, `field_${nextOrder + 1}`),
        placeholder: dto.placeholder ?? '',
        required: Boolean(dto.required),
        optionsJson: needsOptions
          ? dto.options && dto.options.length > 0
            ? dto.options
            : ['Option 1', 'Option 2']
          : null,
        displayOrder: nextOrder,
      }),
    );

    return this.serializeField(created);
  }

  async updateField(
    eventId: string,
    organizationId: string,
    fieldId: string,
    dto: UpdateFormFieldDto,
  ): Promise<SerializedFormField> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const form = await this.loadOrCreateEntity(eventId);

    const field = await this.fieldRepo.findOne({
      where: { id: fieldId, registrationFormId: form.id },
    });
    if (!field) {
      throw new NotFoundException('Form field not found.');
    }

    if (dto.type !== undefined) field.type = dto.type;
    if (dto.label !== undefined) {
      field.label = dto.label.trim();
      if (!dto.name) {
        field.name = this.sanitizeFieldName(dto.label, field.name);
      }
    }
    if (dto.name !== undefined) field.name = dto.name.trim();
    if (dto.placeholder !== undefined) field.placeholder = dto.placeholder;
    if (dto.required !== undefined) field.required = dto.required;
    if (dto.displayOrder !== undefined) field.displayOrder = dto.displayOrder;

    if (dto.options !== undefined) {
      field.optionsJson = CHOICE_TYPES.has(field.type) ? dto.options : null;
    } else if (
      CHOICE_TYPES.has(field.type) &&
      (!field.optionsJson || field.optionsJson.length === 0)
    ) {
      field.optionsJson = ['Option 1', 'Option 2'];
    } else if (!CHOICE_TYPES.has(field.type)) {
      field.optionsJson = null;
    }

    const saved = await this.fieldRepo.save(field);
    return this.serializeField(saved);
  }

  async removeField(
    eventId: string,
    organizationId: string,
    fieldId: string,
  ): Promise<{ deleted: true; id: string }> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const form = await this.loadOrCreateEntity(eventId);

    const exists = form.fields.some((f) => f.id === fieldId);
    if (!exists) {
      throw new NotFoundException('Form field not found.');
    }
    if (form.fields.length <= 1) {
      throw new BadRequestException(
        'Registration form must contain at least one field.',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const txFieldRepo = manager.getRepository(FormField);
      await txFieldRepo.delete({ id: fieldId, registrationFormId: form.id });
      const remaining = await txFieldRepo.find({
        where: { registrationFormId: form.id },
        order: { displayOrder: 'ASC' },
      });
      await txFieldRepo.save(
        remaining.map((f, idx) => ({ ...f, displayOrder: idx })),
      );
    });

    return { deleted: true, id: fieldId };
  }

  async reorderFields(
    eventId: string,
    organizationId: string,
    fieldIds: string[],
  ): Promise<SerializedFormField[]> {
    await this.eventsService.verifyOwnership(eventId, organizationId);
    const form = await this.loadOrCreateEntity(eventId);

    const fieldMap = new Map(form.fields.map((f) => [f.id, f]));
    for (const fid of fieldIds) {
      if (!fieldMap.has(fid)) {
        throw new BadRequestException(
          `Field ${fid} does not belong to this registration form.`,
        );
      }
    }

    const seen = new Set(fieldIds);
    const tail = form.fields
      .filter((f) => !seen.has(f.id))
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((f) => f.id);
    const finalOrder = [...fieldIds, ...tail];

    const saved = await this.dataSource.transaction(async (manager) => {
      const txFieldRepo = manager.getRepository(FormField);
      const updated = finalOrder.map((fid, idx) => {
        const field = fieldMap.get(fid)!;
        field.displayOrder = idx;
        return field;
      });
      return txFieldRepo.save(updated);
    });

    return saved
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((f) => this.serializeField(f));
  }

  /**
   * Validates submitted participant answers on the backend against the event's FormField definitions.
   */
  validateSubmittedAnswers(
    fields: FormField[],
    answers: Record<string, unknown>,
  ): void {
    const errors: string[] = [];
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[+\d\s()-]{7,20}$/;

    for (const field of fields) {
      const rawVal = answers[field.name];
      const isEmpty =
        rawVal === undefined ||
        rawVal === null ||
        (Array.isArray(rawVal)
          ? rawVal.length === 0
          : typeof rawVal === 'string'
            ? rawVal.trim() === ''
            : typeof rawVal === 'number' || typeof rawVal === 'boolean'
              ? false
              : true);

      if (field.required && isEmpty) {
        errors.push(`${field.label} is required.`);
        continue;
      }

      if (isEmpty) continue;

      if (field.type === FormFieldType.EMAIL) {
        if (typeof rawVal !== 'string' || !emailRegex.test(rawVal.trim())) {
          errors.push(`${field.label} must be a valid email address.`);
        }
      }

      if (field.type === FormFieldType.PHONE) {
        if (typeof rawVal !== 'string' || !phoneRegex.test(rawVal.trim())) {
          errors.push(`${field.label} must be a valid phone number.`);
        }
      }

      if (field.type === FormFieldType.NUMBER) {
        const num = Number(rawVal);
        if (Number.isNaN(num)) {
          errors.push(`${field.label} must be a valid number.`);
        }
      }

      if (field.type === FormFieldType.DATE) {
        const dateStr =
          typeof rawVal === 'string' || typeof rawVal === 'number'
            ? String(rawVal)
            : '';
        const parsed = new Date(dateStr);
        if (!dateStr || Number.isNaN(parsed.getTime())) {
          errors.push(`${field.label} must be a valid date.`);
        }
      }

      if (
        (field.type === FormFieldType.DROPDOWN ||
          field.type === FormFieldType.RADIO) &&
        field.optionsJson &&
        field.optionsJson.length > 0
      ) {
        if (typeof rawVal !== 'string' || !field.optionsJson.includes(rawVal)) {
          errors.push(`${field.label} contains an invalid selection.`);
        }
      }

      if (
        field.type === FormFieldType.CHECKBOX &&
        field.optionsJson &&
        field.optionsJson.length > 0
      ) {
        if (
          !Array.isArray(rawVal) ||
          rawVal.some(
            (item) =>
              typeof item !== 'string' || !field.optionsJson?.includes(item),
          )
        ) {
          errors.push(`${field.label} contains invalid checkbox selections.`);
        }
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }
}

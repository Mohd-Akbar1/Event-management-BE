import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';

export interface SanitizedOrganization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
  ) {}

  sanitize(org: Organization): SanitizedOrganization {
    return {
      id: org.id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      logoUrl: org.logoUrl,
      description: org.description,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
    };
  }

  async findById(id: string): Promise<Organization | null> {
    return this.organizationRepo.findOne({ where: { id } });
  }

  async findByEmailWithPassword(email: string): Promise<Organization | null> {
    return this.organizationRepo
      .createQueryBuilder('org')
      .addSelect('org.passwordHash')
      .where('LOWER(org.email) = LOWER(:email)', { email: email.trim() })
      .getOne();
  }

  async getMyProfile(organizationId: string): Promise<SanitizedOrganization> {
    const org = await this.findById(organizationId);
    if (!org) {
      throw new NotFoundException('Organization not found.');
    }
    return this.sanitize(org);
  }

  async updateMyProfile(
    organizationId: string,
    dto: UpdateOrganizationDto,
    uploadedLogoUrl?: string,
  ): Promise<SanitizedOrganization> {
    const org = await this.findById(organizationId);
    if (!org) {
      throw new NotFoundException('Organization not found.');
    }

    if (dto.name !== undefined) org.name = dto.name.trim();
    if (dto.phone !== undefined) org.phone = dto.phone.trim();
    if (dto.description !== undefined) org.description = dto.description.trim();

    if (uploadedLogoUrl) {
      org.logoUrl = uploadedLogoUrl;
    } else if (dto.logoUrl !== undefined) {
      org.logoUrl = dto.logoUrl || null;
    }

    const saved = await this.organizationRepo.save(org);
    return this.sanitize(saved);
  }
}

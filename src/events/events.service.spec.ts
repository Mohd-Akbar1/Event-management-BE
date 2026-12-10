import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { generateUniqueEventSlug } from '../common/utils/slug.util';
import { Registration } from '../registrations/entities/registration.entity';
import { Event, EventStatus } from './entities/event.entity';
import { EventsService } from './events.service';

describe('EventsService', () => {
  let service: EventsService;

  const mockEventRepo = {
    findOne: jest.fn(),
    save: jest.fn((evt: Event) => Promise.resolve(evt)),
    remove: jest.fn((evt: Event) => Promise.resolve(evt)),
    createQueryBuilder: jest.fn(),
  };

  const mockRegQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn().mockResolvedValue([]),
  };

  const mockRegistrationRepo = {
    createQueryBuilder: jest.fn(() => mockRegQueryBuilder),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useValue: mockEventRepo },
        {
          provide: getRepositoryToken(Registration),
          useValue: mockRegistrationRepo,
        },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  it('throws NotFoundException when event does not exist', async () => {
    mockEventRepo.findOne.mockResolvedValue(null);

    await expect(
      service.verifyOwnership('evt-missing', 'org-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when accessing another organization event', async () => {
    mockEventRepo.findOne.mockResolvedValue({
      id: 'evt-1',
      organizationId: 'org-owner',
    });

    await expect(service.verifyOwnership('evt-1', 'org-other')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('updates event status when called by owning organization', async () => {
    mockEventRepo.findOne.mockResolvedValue({
      id: 'evt-1',
      organizationId: 'org-1',
      status: EventStatus.DRAFT,
    });

    const updated = await service.updateStatus(
      'evt-1',
      'org-1',
      EventStatus.PUBLISHED,
    );
    expect(updated.status).toBe(EventStatus.PUBLISHED);
  });

  it('generates unique slugs when a slug already exists', async () => {
    const slugRepo = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce({ id: 'evt-existing' })
        .mockResolvedValueOnce(null),
    };

    const slug = await generateUniqueEventSlug(
      'TechFest 2027!',
      slugRepo as unknown as never,
    );
    expect(slug).toBe('techfest-2027-1');
  });
});

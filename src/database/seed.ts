import * as bcrypt from 'bcrypt';
import 'dotenv/config';
import {
  createDefaultFormFields,
  createDefaultLandingSections,
  createDefaultTickets,
} from '../common/utils/default-event-presets.util';
import { Event, EventMode, EventStatus } from '../events/entities/event.entity';
import { LandingPageSection } from '../landing-pages/entities/landing-page-section.entity';
import { LandingPage } from '../landing-pages/entities/landing-page.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { FormField } from '../registration-forms/entities/form-field.entity';
import { RegistrationForm } from '../registration-forms/entities/registration-form.entity';
import { RegistrationAnswer } from '../registrations/entities/registration-answer.entity';
import {
  Registration,
  RegistrationStatus,
} from '../registrations/entities/registration.entity';
import { TicketCategory } from '../ticket-categories/entities/ticket-category.entity';
import { AppDataSource } from './data-source';

const SAMPLE_PARTICIPANTS = [
  {
    name: 'Aarav Sharma',
    company: 'CloudScale India',
    phone: '+91 98201 11001',
  },
  { name: 'Priya Nair', company: 'Linearity Studio', phone: '+91 98201 11002' },
  { name: 'Rohan Verma', company: 'Vertex Cloud', phone: '+91 98201 11003' },
  { name: 'Ananya Gupta', company: 'IIT Bombay', phone: '+91 98201 11004' },
  { name: 'Kabir Mehta', company: 'PulseDB Labs', phone: '+91 98201 11005' },
  {
    name: 'Sneha Kulkarni',
    company: 'FinStack Technologies',
    phone: '+91 98201 11006',
  },
  { name: 'Vikram Joshi', company: 'NIT Surathkal', phone: '+91 98201 11007' },
  {
    name: 'Meera Iyer',
    company: 'DesignCraft Studio',
    phone: '+91 98201 11008',
  },
  {
    name: 'Aditya Kapoor',
    company: 'NovaAI Systems',
    phone: '+91 98201 11009',
  },
  { name: 'Divya Menon', company: 'BITS Pilani', phone: '+91 98201 11010' },
  {
    name: 'Siddharth Rao',
    company: 'PayGrid Solutions',
    phone: '+91 98201 11011',
  },
  { name: 'Neha Deshmukh', company: 'KiteWorks', phone: '+91 98201 11012' },
  {
    name: 'Arjun Malhotra',
    company: 'IIIT Hyderabad',
    phone: '+91 98201 11013',
  },
  { name: 'Pooja Chatterjee', company: 'PixelForge', phone: '+91 98201 11014' },
  { name: 'Karan Patel', company: 'DevSphere Tech', phone: '+91 98201 11015' },
  {
    name: 'Ishita Banerjee',
    company: 'Jadavpur University',
    phone: '+91 98201 11016',
  },
  {
    name: 'Nikhil Bansal',
    company: 'DataWave Analytics',
    phone: '+91 98201 11017',
  },
  {
    name: 'Riya Agarwal',
    company: 'BrightPath SaaS',
    phone: '+91 98201 11018',
  },
  { name: 'Tushar Saxena', company: 'DTU Delhi', phone: '+91 98201 11019' },
  {
    name: 'Kavya Krishnan',
    company: 'Skyline Systems',
    phone: '+91 98201 11020',
  },
];

async function seed(): Promise<void> {
  await AppDataSource.initialize();

  try {
    const orgRepo = AppDataSource.getRepository(Organization);
    const eventRepo = AppDataSource.getRepository(Event);
    const lpRepo = AppDataSource.getRepository(LandingPage);
    const secRepo = AppDataSource.getRepository(LandingPageSection);
    const formRepo = AppDataSource.getRepository(RegistrationForm);
    const fieldRepo = AppDataSource.getRepository(FormField);
    const ticketRepo = AppDataSource.getRepository(TicketCategory);
    const registrationRepo = AppDataSource.getRepository(Registration);
    const answerRepo = AppDataSource.getRepository(RegistrationAnswer);

    let org = await orgRepo.findOne({
      where: { email: 'demo@eventflow.io' },
    });

    if (!org) {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      org = await orgRepo.save(
        orgRepo.create({
          name: 'Acme Tech Collective',
          email: 'demo@eventflow.io',
          phone: '+1 (415) 890-4410',
          passwordHash,
          logoUrl: null,
          description:
            'Community-driven technology summits, developer workshops, and product leadership conferences.',
        }),
      );
    }

    const sampleEvents = [
      {
        slug: 'techfest-2027',
        name: 'TechFest Global Summit 2027',
        description:
          'A premier two-day gathering for software architects, AI engineers, and product designers building cloud-native applications.',
        category: 'Conference',
        date: '2027-02-18',
        startTime: '09:00',
        endTime: '18:00',
        mode: EventMode.HYBRID,
        venue: 'Moscone West Convention Center, San Francisco',
        meetingLink: 'https://stream.eventflow.io/techfest-2027',
        organizerName: org.name,
        contactEmail: 'techfest@acmetech.io',
        contactPhone: org.phone,
        status: EventStatus.PUBLISHED,
        maxRegistrations: 400,
      },
      {
        slug: 'design-systems-live-2027',
        name: 'Design Systems & UI Craft Workshop',
        description:
          'An interactive full-day workshop covering scalable component tokens, accessibility standards, and Figma-to-React workflows.',
        category: 'Workshop',
        date: '2027-01-24',
        startTime: '10:00',
        endTime: '16:30',
        mode: EventMode.ONLINE,
        venue: 'Live Interactive Stream (Zoom + Miro)',
        meetingLink: 'https://stream.eventflow.io/design-systems',
        organizerName: org.name,
        contactEmail: 'workshops@acmetech.io',
        contactPhone: org.phone,
        status: EventStatus.PUBLISHED,
        maxRegistrations: 200,
      },
    ];

    for (const data of sampleEvents) {
      const existingEvent = await eventRepo.findOne({
        where: { slug: data.slug },
      });
      if (existingEvent) continue;

      const evt = await eventRepo.save(
        eventRepo.create({
          organizationId: org.id,
          ...data,
        }),
      );

      const lp = await lpRepo.save(
        lpRepo.create({
          eventId: evt.id,
          template: 'modern-tech',
          primaryColor: '#6758E8',
          fontFamily: 'Plus Jakarta Sans',
        }),
      );
      await secRepo.save(
        createDefaultLandingSections(evt, '#6758E8').map((s) =>
          secRepo.create({ ...s, landingPageId: lp.id }),
        ),
      );

      const form = await formRepo.save(
        formRepo.create({
          eventId: evt.id,
          title: 'Participant Registration',
          description: 'Complete your details below to reserve your free seat.',
        }),
      );
      await fieldRepo.save(
        createDefaultFormFields().map((f) =>
          fieldRepo.create({ ...f, registrationFormId: form.id }),
        ),
      );

      await ticketRepo.save(
        createDefaultTickets(evt.date).map((t) =>
          ticketRepo.create({ ...t, eventId: evt.id, registeredCount: 0 }),
        ),
      );
    }

    const orgEvents = await eventRepo.find({
      where: { organizationId: org.id },
      order: { createdAt: 'ASC' },
    });

    const targetPerEvent = 20;
    const year = new Date().getFullYear();
    let totalInserted = 0;

    for (let evtIdx = 0; evtIdx < orgEvents.length; evtIdx += 1) {
      const evt = orgEvents[evtIdx];
      const existingRegs = await registrationRepo.find({
        where: { eventId: evt.id },
        select: ['id', 'participantEmail', 'registrationCode'],
      });

      if (existingRegs.length >= targetPerEvent) {
        continue;
      }

      const tickets = await ticketRepo.find({
        where: { eventId: evt.id },
        order: { createdAt: 'ASC' },
      });
      if (tickets.length === 0) continue;

      const form = await formRepo.findOne({ where: { eventId: evt.id } });
      const fields = form
        ? await fieldRepo.find({
            where: { registrationFormId: form.id },
            order: { displayOrder: 'ASC' },
          })
        : [];

      const existingEmails = new Set(
        existingRegs.map((r) => r.participantEmail.toLowerCase()),
      );

      for (let i = 0; i < SAMPLE_PARTICIPANTS.length; i += 1) {
        const currentCount = await registrationRepo.count({
          where: { eventId: evt.id },
        });
        if (currentCount >= targetPerEvent) break;

        const person = SAMPLE_PARTICIPANTS[i];
        const emailSlug = person.name.toLowerCase().replace(/[^a-z0-9]+/g, '.');
        const participantEmail = `${emailSlug}.${evtIdx + 1}@example.com`;
        if (existingEmails.has(participantEmail.toLowerCase())) continue;

        const ticket =
          tickets.length > 1 && i % 3 === 2 ? tickets[1] : tickets[0];

        let registrationCode = `EF-${year}-${String(100100 + evtIdx * 100 + i)}`;
        while (
          await registrationRepo.findOne({
            where: { registrationCode },
            select: ['id'],
          })
        ) {
          registrationCode = `EF-${year}-${Math.floor(100000 + Math.random() * 900000)}`;
        }

        const registeredAt = new Date(
          Date.now() - (targetPerEvent - i) * 6 * 3600 * 1000,
        );

        const savedReg = await registrationRepo.save(
          registrationRepo.create({
            registrationCode,
            eventId: evt.id,
            ticketCategoryId: ticket.id,
            ticketCategoryName: ticket.name,
            participantName: person.name,
            participantEmail,
            participantPhone: person.phone,
            status: RegistrationStatus.CONFIRMED,
            registeredAt,
          }),
        );

        if (fields.length > 0) {
          const answersToSave = fields.map((field) => {
            let value: unknown = person.company;
            const lowerName = field.name.toLowerCase();
            if (lowerName.includes('name')) {
              value = person.name;
            } else if (lowerName.includes('email')) {
              value = participantEmail;
            } else if (lowerName.includes('phone')) {
              value = person.phone;
            } else if (
              lowerName.includes('org') ||
              lowerName.includes('company')
            ) {
              value = person.company;
            } else if (
              Array.isArray(field.optionsJson) &&
              field.optionsJson.length > 0
            ) {
              value = field.optionsJson[0];
            } else {
              value = 'N/A';
            }

            return answerRepo.create({
              registrationId: savedReg.id,
              formFieldId: field.id,
              fieldName: field.name,
              fieldLabel: field.label,
              valueJson: value,
            });
          });
          await answerRepo.save(answersToSave);
        }

        existingEmails.add(participantEmail.toLowerCase());
        totalInserted += 1;
      }

      for (const ticket of tickets) {
        const confirmedForTicket = await registrationRepo.count({
          where: {
            eventId: evt.id,
            ticketCategoryId: ticket.id,
            status: RegistrationStatus.CONFIRMED,
          },
        });
        ticket.registeredCount = confirmedForTicket;
        await ticketRepo.save(ticket);
      }
    }

    console.log(
      `Seed complete for demo@eventflow.io / Password123! (${orgEvents.length} events, ${totalInserted} new registrations inserted).`,
    );
  } finally {
    await AppDataSource.destroy();
  }
}

void seed();

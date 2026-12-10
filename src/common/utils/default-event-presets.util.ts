import { Event } from '../../events/entities/event.entity';
import { LandingSectionType } from '../../landing-pages/entities/landing-page-section.entity';
import { FormFieldType } from '../../registration-forms/entities/form-field.entity';

export interface DefaultSectionInput {
  type: LandingSectionType;
  title: string;
  subtitle: string;
  description: string;
  enabled: boolean;
  displayOrder: number;
  contentJson: Record<string, unknown>;
  styleJson: Record<string, unknown>;
}

export interface DefaultFormFieldInput {
  type: FormFieldType;
  label: string;
  name: string;
  placeholder: string;
  required: boolean;
  optionsJson: string[] | null;
  displayOrder: number;
}

export interface DefaultTicketInput {
  name: string;
  description: string;
  quantity: number;
  registrationStartDate: string;
  registrationEndDate: string;
  isActive: boolean;
}

export function resolveTemplateAccentColor(template?: string): string {
  switch (template) {
    case 'editorial-summit':
      return '#4F46E5';
    case 'minimal-clean':
      return '#0F172A';
    default:
      return '#6758E8';
  }
}

export function createSectionPresetInput(
  type: LandingSectionType,
  event: Pick<
    Event,
    | 'name'
    | 'description'
    | 'category'
    | 'mode'
    | 'venue'
    | 'bannerUrl'
    | 'contactEmail'
    | 'contactPhone'
  >,
  displayOrder: number,
  accentColor = '#6758E8',
): DefaultSectionInput {
  const baseStyle = {
    backgroundColor: '#FFFFFF',
    textColor: '#202438',
    accentColor,
    fontFamily: 'Plus Jakarta Sans',
    alignment: 'left',
    paddingY: 'normal',
  };

  switch (type) {
    case LandingSectionType.HERO:
      return {
        type,
        title: event.name || 'Featured Event',
        subtitle: `${event.category} • ${event.mode.toUpperCase()}`,
        description: event.description,
        enabled: true,
        displayOrder,
        contentJson: {
          ctaText: 'Register Now',
          bannerImage: event.bannerUrl || '',
        },
        styleJson: {
          ...baseStyle,
          backgroundColor: '#111633',
          textColor: '#FFFFFF',
          paddingY: 'spacious',
        },
      };

    case LandingSectionType.ABOUT:
      return {
        type,
        title: 'About the Event',
        subtitle: 'WHY ATTEND',
        description: event.description,
        enabled: true,
        displayOrder,
        contentJson: {
          highlights: [
            'Keynotes from practitioners and industry leaders',
            'Hands-on workshops & interactive Q&A sessions',
            'Dedicated networking lounge and community showcase',
          ],
        },
        styleJson: baseStyle,
      };

    case LandingSectionType.SPEAKERS:
      return {
        type,
        title: 'Featured Speakers & Guests',
        subtitle: 'SPEAKERS',
        description:
          'Learn directly from builders, designers, and leaders shaping modern products.',
        enabled: true,
        displayOrder,
        contentJson: {
          speakers: [
            {
              id: 'spk_1',
              name: 'Dr. Elena Rostova',
              role: 'VP of Engineering',
              company: 'CloudScale',
              avatarUrl: '',
            },
            {
              id: 'spk_2',
              name: 'Marcus Vance',
              role: 'Principal Product Designer',
              company: 'Linearity Studio',
              avatarUrl: '',
            },
          ],
        },
        styleJson: baseStyle,
      };

    case LandingSectionType.SCHEDULE:
      return {
        type,
        title: 'Schedule and Agenda',
        subtitle: 'EVENT TIMELINE',
        description:
          'Explore our curated sessions, panels, and hands-on workshops.',
        enabled: true,
        displayOrder,
        contentJson: {
          scheduleItems: [
            {
              id: 'sch_1',
              day: 'Day 01',
              time: '09:00 AM – 10:00 AM',
              title: 'Registration & Welcome Networking',
              speaker: 'Host Team',
              description: 'Badge pickup and opening remarks.',
            },
            {
              id: 'sch_2',
              day: 'Day 01',
              time: '10:00 AM – 11:30 AM',
              title: 'Opening Keynote & Live Demo',
              speaker: 'Featured Speakers',
              description: 'Main stage keynote session.',
            },
          ],
        },
        styleJson: {
          ...baseStyle,
          backgroundColor: '#F8F9FC',
        },
      };

    case LandingSectionType.SPONSORS:
      return {
        type,
        title: 'Sponsors & Community Partners',
        subtitle: 'PARTNERS',
        description: 'Proudly supported by forward-thinking organizations.',
        enabled: true,
        displayOrder,
        contentJson: {
          sponsors: [
            { id: 'sp_1', name: 'Vertex Cloud', tier: 'Platinum', website: '' },
            { id: 'sp_2', name: 'PulseDB', tier: 'Gold', website: '' },
          ],
        },
        styleJson: {
          ...baseStyle,
          backgroundColor: '#F8F9FC',
          alignment: 'center',
        },
      };

    case LandingSectionType.VENUE:
      return {
        type,
        title: 'Venue Details',
        subtitle: 'LOCATION & ACCESS',
        description:
          'Everything you need to arrive smoothly and enjoy the experience.',
        enabled: true,
        displayOrder,
        contentJson: {
          venueDetails: {
            address: event.venue,
            city: '',
            directions: 'Check-in opens 30 minutes before the start time.',
          },
        },
        styleJson: baseStyle,
      };

    case LandingSectionType.FAQS:
      return {
        type,
        title: 'Frequently Asked Questions',
        subtitle: 'FAQS',
        description:
          'Quick answers about tickets, check-in, and participation.',
        enabled: true,
        displayOrder,
        contentJson: {
          faqs: [
            {
              id: 'faq_1',
              question: 'Are registrations completely free?',
              answer:
                'Yes! All ticket categories are free of charge, though seats are limited.',
            },
            {
              id: 'faq_2',
              question: 'Will I receive a registration ID after signing up?',
              answer:
                'Yes, you will immediately receive a unique registration ID on screen and via confirmation email.',
            },
          ],
        },
        styleJson: {
          ...baseStyle,
          backgroundColor: '#F8F9FC',
        },
      };

    case LandingSectionType.CONTACT:
      return {
        type,
        title: 'Contact Information',
        subtitle: 'GET IN TOUCH',
        description:
          'Have questions about accessibility, group passes, or sponsorships? Reach out to our team.',
        enabled: true,
        displayOrder,
        contentJson: {
          contactInfo: {
            email: event.contactEmail,
            phone: event.contactPhone,
            website: '',
          },
        },
        styleJson: {
          ...baseStyle,
          backgroundColor: '#171C35',
          textColor: '#FFFFFF',
        },
      };
  }
}

export function createDefaultLandingSections(
  event: Pick<
    Event,
    | 'name'
    | 'description'
    | 'category'
    | 'mode'
    | 'venue'
    | 'bannerUrl'
    | 'contactEmail'
    | 'contactPhone'
  >,
  accentColor = '#6758E8',
): DefaultSectionInput[] {
  const orderedTypes: LandingSectionType[] = [
    LandingSectionType.HERO,
    LandingSectionType.ABOUT,
    LandingSectionType.SPEAKERS,
    LandingSectionType.SCHEDULE,
    LandingSectionType.SPONSORS,
    LandingSectionType.VENUE,
    LandingSectionType.FAQS,
    LandingSectionType.CONTACT,
  ];

  return orderedTypes.map((type, idx) =>
    createSectionPresetInput(type, event, idx, accentColor),
  );
}

export function createDefaultFormFields(): DefaultFormFieldInput[] {
  return [
    {
      type: FormFieldType.SHORT_TEXT,
      label: 'Full Name',
      name: 'fullName',
      placeholder: 'Enter your full name',
      required: true,
      optionsJson: null,
      displayOrder: 0,
    },
    {
      type: FormFieldType.EMAIL,
      label: 'Email Address',
      name: 'email',
      placeholder: 'you@example.com',
      required: true,
      optionsJson: null,
      displayOrder: 1,
    },
    {
      type: FormFieldType.PHONE,
      label: 'Phone Number',
      name: 'phone',
      placeholder: '+1 (555) 234-5678',
      required: true,
      optionsJson: null,
      displayOrder: 2,
    },
    {
      type: FormFieldType.SHORT_TEXT,
      label: 'Company / University',
      name: 'organization',
      placeholder: 'Where do you work or study?',
      required: false,
      optionsJson: null,
      displayOrder: 3,
    },
  ];
}

export function createDefaultTickets(eventDate?: string): DefaultTicketInput[] {
  const today = new Date().toISOString().slice(0, 10);
  const endDate = eventDate || today;

  return [
    {
      name: 'General Admission',
      description: 'Standard free entry to all sessions.',
      quantity: 200,
      registrationStartDate: today,
      registrationEndDate: endDate,
      isActive: true,
    },
    {
      name: 'Student Pass',
      description: 'Complimentary seat for students & researchers.',
      quantity: 100,
      registrationStartDate: today,
      registrationEndDate: endDate,
      isActive: true,
    },
  ];
}

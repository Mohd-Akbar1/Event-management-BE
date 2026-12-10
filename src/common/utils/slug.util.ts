import { Repository } from 'typeorm';
import { Event } from '../../events/entities/event.entity';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function generateUniqueEventSlug(
  baseName: string,
  eventRepo: Repository<Event>,
  ignoreEventId?: string,
): Promise<string> {
  const base = slugify(baseName) || 'event';
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await eventRepo.findOne({
      where: { slug: candidate },
      select: ['id'],
    });
    if (!existing || existing.id === ignoreEventId) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

// Careers via templates (quality plan #15, depth audit #3): 4 hand-written
// jobs -> 16, without hand-writing them into every city def.
// without hand-writing them into every city def. Each template names the
// venue kinds it can work from; the employer is the first matching building
// in that city, pay scales with the city's rent scale. Pure data + resolver:
// no economy imports, so cities/index.ts can fill jobs at registry time.
import { venueOf, type CityDef, type Job, type VenueKind } from './city';
import type { JobId } from './types';

export type CareerId = Extract<JobId, 'nurse' | 'teacher' | 'dj' | 'mechanic' | 'council' | 'trainer' | 'paramedic' | 'postie' | 'chef' | 'sparky' | 'estate' | 'streamer'>;

export interface CareerTemplate {
  id: CareerId;
  title: string;
  titles: string[];
  /** venue kinds to look for, in order */
  venues: VenueKind[];
  /** employer label suffix/prefix around the building name */
  employer: (buildingName: string, city: CityDef) => string;
  /** base pay at rentScale 1 (Peckwell) */
  pay: number;
  hours: number;
  unlockShifts: number;
  energy: number;
  hunger: number;
  desc: string;
  /** which minigame shell the shift uses */
  game: 'triage' | 'sequence' | 'timing' | 'memory' | 'rhythm' | 'haggle';
  emoji: string;
}

const short = (n: string) => n.split(' · ')[0].replace(/-ish/g, '-ish');

export const CAREERS: CareerTemplate[] = [
  {
    id: 'nurse', title: 'Nurse', emoji: '🩺', game: 'triage',
    titles: ['Healthcare Assistant', 'Nurse', 'Senior Nurse', 'Ward Manager', 'Matron'],
    venues: ['uni', 'library', 'gallery'],
    employer: (_b, city) => `${city.shortName} General-ish`,
    pay: 74, hours: 6, unlockShifts: 6, energy: 30, hunger: 20,
    desc: 'Triage the waiting room. Everyone is “fine” until they are very much not fine.',
  },
  {
    id: 'teacher', title: 'Teacher', emoji: '🍎', game: 'memory',
    titles: ['Teaching Assistant', 'Teacher', 'Head of Department', 'Deputy Head', 'Headteacher'],
    venues: ['uni', 'library'],
    employer: (b) => short(b),
    pay: 66, hours: 5, unlockShifts: 5, energy: 26, hunger: 18,
    desc: 'Marking, behaviour, and a Year 9 who has hidden the whiteboard pens again.',
  },
  {
    id: 'dj', title: 'DJ', emoji: '🎧', game: 'timing',
    titles: ['Bedroom DJ', 'Warm-Up DJ', 'Resident DJ', 'Headliner', 'Local Legend'],
    venues: ['gig', 'pub', 'records'],
    employer: (b) => short(b),
    pay: 58, hours: 4, unlockShifts: 4, energy: 24, hunger: 14,
    desc: 'Read the room, drop the tune on the beat, ignore the request for “something we know”.',
  },
  {
    id: 'mechanic', title: 'Mechanic', emoji: '🔧', game: 'sequence',
    titles: ['Apprentice Mechanic', 'Mechanic', 'MOT Tester', 'Workshop Lead', 'Garage Owner'],
    venues: ['busgarage'],
    employer: (b) => short(b),
    pay: 70, hours: 6, unlockShifts: 5, energy: 30, hunger: 22,
    desc: 'It’s making a noise. It only makes the noise when you’re not listening. Classic.',
  },
  {
    id: 'council', title: 'Council Worker', emoji: '🏛️', game: 'triage',
    titles: ['Council Admin', 'Bins Liaison Officer', 'Planning Officer', 'Service Manager', 'Chief Executive-ish'],
    venues: ['office', 'jobcentre', 'library'],
    employer: (_b, city) => `${city.shortName} Council-ish`,
    pay: 62, hours: 5, unlockShifts: 4, energy: 20, hunger: 16,
    desc: 'Potholes, planning, and a resident who has emailed 400 times about one bin.',
  },
  {
    id: 'trainer', title: 'Personal Trainer', emoji: '🏋️', game: 'timing',
    titles: ['Gym Assistant', 'Personal Trainer', 'Senior Trainer', 'Head Coach', 'Gym Owner'],
    venues: ['gym'],
    employer: (b) => short(b),
    pay: 60, hours: 4, unlockShifts: 3, energy: 32, hunger: 20,
    desc: 'Count reps out loud, spot the bench, pretend January will last forever.',
  },
  {
    id: 'paramedic', title: 'Paramedic', emoji: '🚑', game: 'triage',
    titles: ['Ambulance Care Assistant', 'Paramedic', 'Senior Paramedic', 'Clinical Team Leader', 'Consultant Paramedic'],
    venues: ['uni', 'office', 'library'],
    employer: (_b, city) => `${city.shortName} Ambulance-ish`,
    pay: 78, hours: 6, unlockShifts: 8, energy: 32, hunger: 20,
    desc: 'Blues and twos, strong tea, and knowing which “I’m fine” means hospital. Now.',
  },
  {
    id: 'postie', title: 'Postie', emoji: '📮', game: 'triage',
    titles: ['Casual Postie', 'Postie', 'Round Veteran', 'Delivery Office Lead', 'Postmaster-ish'],
    venues: ['office', 'cornershop', 'jobcentre'],
    employer: (_b, city) => `${city.shortName} Sorting Office-ish`,
    pay: 56, hours: 5, unlockShifts: 2, energy: 30, hunger: 18,
    desc: 'Shorts in all weathers. Every dog on the round has opinions about you.',
  },
  {
    id: 'chef', title: 'Chef', emoji: '👨‍🍳', game: 'sequence',
    titles: ['Kitchen Porter', 'Commis Chef', 'Chef de Partie', 'Sous Chef', 'Head Chef'],
    venues: ['takeaway', 'chicken', 'cafe', 'pub'],
    employer: (b) => short(b),
    pay: 64, hours: 6, unlockShifts: 5, energy: 30, hunger: 12,
    desc: 'Tickets, timers, and “where’s table nine?!” shouted with love. Mostly love.',
  },
  {
    id: 'sparky', title: 'Sparky', emoji: '⚡', game: 'sequence',
    titles: ['Sparky’s Mate', 'Electrician', 'Approved Electrician', 'Contracts Manager', 'Runs The Firm'],
    venues: ['office', 'busgarage'],
    employer: (_b, city) => `${city.shortName} Electrical-ish`,
    pay: 76, hours: 6, unlockShifts: 7, energy: 28, hunger: 20,
    desc: '“It’s just a quick job.” It is never just a quick job. Isolate, test, certify.',
  },
  {
    id: 'estate', title: 'Estate Agent', emoji: '🏠', game: 'haggle',
    titles: ['Viewing Assistant', 'Negotiator', 'Senior Negotiator', 'Branch Manager', 'Area Director-ish'],
    venues: ['lettings', 'office'],
    employer: (b) => short(b),
    pay: 62, hours: 5, unlockShifts: 6, energy: 22, hunger: 16,
    desc: '“Deceptively spacious.” “In need of modernisation.” You say both with a straight face.',
  },
  {
    id: 'streamer', title: 'Streamer', emoji: '🎙️', game: 'rhythm',
    titles: ['Zero-Viewer Andy', 'Affiliate-ish', 'Partner-ish', 'Full-Time Streamer', 'Verified Menace'],
    venues: ['records', 'gig', 'cafe', 'library'],
    employer: (b, city) => `Live from ${short(b)}, ${city.shortName}`,
    pay: 52, hours: 4, unlockShifts: 3, energy: 24, hunger: 14,
    desc: 'Chat is moving, the raid is landing, and somebody just donated a fiver to say “hi”.',
  },
];

export const CAREER_BY_ID: Record<CareerId, CareerTemplate> = Object.fromEntries(CAREERS.map((c) => [c.id, c])) as Record<CareerId, CareerTemplate>;

/** Resolve one template career into a concrete Job in a city (null if nowhere to work). */
export function careerJob(city: CityDef, tpl: CareerTemplate): Job | null {
  for (const v of tpl.venues) {
    const b = city.buildings.find((x) => venueOf(x) === v);
    if (!b) continue;
    return {
      id: tpl.id,
      title: tpl.title,
      titles: tpl.titles,
      employer: tpl.employer(b.name, city),
      building: b.id,
      pay: Math.max(20, Math.round(tpl.pay * (0.55 + 0.45 * city.economy.rentScale))),
      hours: tpl.hours,
      unlockShifts: tpl.unlockShifts,
      energy: tpl.energy,
      hunger: tpl.hunger,
      desc: tpl.desc,
    };
  }
  return null;
}

/**
 * Fill a city def's four hand-written jobs out to sixteen with the templates.
 * Every template's venue list ends in a kind every city has (library / cafe /
 * office / lettings…), so all sixteen careers exist in all seven cities.
 * Returns a new def (the hand-written four keep identity/pay/buildings).
 */
export function withCareers(city: CityDef): CityDef {
  const jobs = { ...city.jobs } as Record<JobId, Job>;
  for (const tpl of CAREERS) {
    if (jobs[tpl.id]) continue;
    const j = careerJob(city, tpl);
    if (j) jobs[tpl.id] = j;
  }
  return { ...city, jobs };
}

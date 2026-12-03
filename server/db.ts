import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  BookingRecord,
  ExperienceListing,
  IncidentReport,
  LanguageCode,
  ReviewItem,
  TripPlan,
  UserProfile,
} from '../src/types/mp.ts';
import { EXPERIENCE_LISTINGS } from '../src/data/cultureAndSafety.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

export interface InteractionEvent {
  id: string;
  userId: string;
  placeId: string;
  type: 'view' | 'save' | 'review' | 'trip_add' | 'visit';
  weight: number;
  createdAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  sessions: Record<string, { userId: string; createdAt: string; expiresAt: string }>;
  reviews: ReviewItem[];
  interactions: InteractionEvent[];
  trips: TripPlan[];
  bookings: BookingRecord[];
  incidents: IncidentReport[];
  newsletter: { email: string; createdAt: string }[];
  listings: ExperienceListing[];
  auditLogs: { id: string; actor: string; action: string; target: string; createdAt: string }[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'mp-explore-db.json');

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function createInitialSeed(): DatabaseSchema {
  const demoTravelerPass = hashPassword('ExploreMP@2026');
  const demoAdminPass = hashPassword('AdminMP@2026');
  const now = new Date().toISOString();

  const travelerId = 'usr_traveler_ananya';
  const adminId = 'usr_admin_mp';

  return {
    users: [
      {
        id: travelerId,
        name: 'Ananya Deshmukh',
        email: 'ananya@mpexplore.in',
        role: 'traveler',
        preferredLanguage: 'en',
        preferences: {
          interests: ['Heritage', 'Wildlife', 'Food'],
          travelStyle: 'Heritage & Slow Travel',
          budgetTier: 'Moderate',
          groupType: 'Family',
          preferredSeason: 'Winter',
        },
        wishlist: ['khajuraho-temples', 'orchha-fort-chhatris', 'kanha-national-park', 'maheshwar-ahilya-fort'],
        visitedPlaceIds: ['sanchi-stupa', 'bhopal-tribal-museum', 'ujjain-mahakaleshwar'],
        emergencyContacts: [
          { id: 'ec-1', name: 'Rajesh Deshmukh', relation: 'Family', phone: '+91 98260 00001' },
        ],
        passwordHash: demoTravelerPass.hash,
        passwordSalt: demoTravelerPass.salt,
        createdAt: now,
      },
      {
        id: adminId,
        name: 'Vikramaditya Joshi',
        email: 'admin@mpexplore.in',
        role: 'admin',
        preferredLanguage: 'en',
        wishlist: ['bateshwar-temples-morena', 'satpura-national-park'],
        visitedPlaceIds: ['gwalior-fort', 'khajuraho-temples', 'mandu-jahaz-mahal', 'kanha-national-park'],
        emergencyContacts: [],
        passwordHash: demoAdminPass.hash,
        passwordSalt: demoAdminPass.salt,
        createdAt: now,
      },
    ],
    sessions: {},
    reviews: [
      {
        id: 'rev-1',
        placeId: 'khajuraho-temples',
        userId: travelerId,
        userName: 'Ananya Deshmukh',
        rating: 5,
        title: 'Sunrise light on Kandariya Mahadeva is unforgettable',
        comment:
          'Arriving at 6:30 AM before groups arrived made the Western Group gardens serene. Hiring an ASI-licensed guide unlocked so much symbolism we would have missed.',
        visitedMonth: 'November 2025',
        helpfulCount: 19,
        createdAt: '2025-11-18T08:15:00.000Z',
      },
      {
        id: 'rev-2',
        placeId: 'orchha-fort-chhatris',
        userId: 'usr_seed_2',
        userName: 'Rohan Kulkarni',
        rating: 5,
        title: 'Golden hour reflections across the Betwa River',
        comment:
          'Walking from Jahangir Mahal down to the Royal Chhatris by late afternoon is pure magic. The town moves at an unhurried, welcoming pace.',
        visitedMonth: 'January 2026',
        helpfulCount: 14,
        createdAt: '2026-01-12T13:40:00.000Z',
      },
      {
        id: 'rev-3',
        placeId: 'kanha-national-park',
        userId: 'usr_seed_3',
        userName: 'Meera Nair',
        rating: 5,
        title: 'Misty meadows and Barasingha herds at dawn',
        comment:
          'Even before spotting a tigress near Kanha meadow, the sal forest mist, barasingha stags, and bird calls made the early morning safari extraordinary.',
        visitedMonth: 'February 2026',
        helpfulCount: 22,
        createdAt: '2026-02-09T11:20:00.000Z',
      },
      {
        id: 'rev-4',
        placeId: 'ujjain-mahakaleshwar',
        userId: 'usr_seed_4',
        userName: 'Siddharth Verma',
        rating: 5,
        title: 'Well-organized Mahakal Lok & peaceful evening at Ram Ghat',
        comment:
          'The corridor makes walking with senior family members comfortable. Do not miss the quiet Shipra river lamps at dusk and morning Indori poha nearby.',
        visitedMonth: 'December 2025',
        helpfulCount: 16,
        createdAt: '2025-12-22T17:10:00.000Z',
      },
      {
        id: 'rev-5',
        placeId: 'mandu-jahaz-mahal',
        userId: 'usr_seed_5',
        userName: 'Priya Chatterjee',
        rating: 5,
        title: 'Monsoon clouds drifting through Roopmati Pavilion',
        comment:
          'Visiting Mandu in late August felt like stepping into a watercolor painting. Ancient baobabs and twin lakes surrounding Jahaz Mahal are unlike anywhere else in India.',
        visitedMonth: 'August 2025',
        helpfulCount: 11,
        createdAt: '2025-08-27T10:05:00.000Z',
      },
      {
        id: 'rev-6',
        placeId: 'bhedaghat-dhuandhar',
        userId: 'usr_seed_6',
        userName: 'Arjun Sengupta',
        rating: 5,
        title: 'Rowing between towering marble cliffs',
        comment:
          'Take the morning boat through Panchvati ghat when sunlight reflects off the white dolomitic marble onto the emerald Narmada water.',
        visitedMonth: 'January 2026',
        helpfulCount: 13,
        createdAt: '2026-01-29T09:50:00.000Z',
      },
    ],
    interactions: [
      { id: 'int-1', userId: travelerId, placeId: 'khajuraho-temples', type: 'save', weight: 4, createdAt: now },
      { id: 'int-2', userId: travelerId, placeId: 'orchha-fort-chhatris', type: 'save', weight: 4, createdAt: now },
      { id: 'int-3', userId: travelerId, placeId: 'kanha-national-park', type: 'view', weight: 2, createdAt: now },
      { id: 'int-4', userId: 'usr_seed_2', placeId: 'orchha-fort-chhatris', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-5', userId: 'usr_seed_2', placeId: 'chanderi-handloom-fort', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-6', userId: 'usr_seed_2', placeId: 'datia-veer-singh-palace', type: 'save', weight: 4, createdAt: now },
      { id: 'int-7', userId: 'usr_seed_3', placeId: 'kanha-national-park', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-8', userId: 'usr_seed_3', placeId: 'satpura-national-park', type: 'save', weight: 4, createdAt: now },
      { id: 'int-9', userId: 'usr_seed_3', placeId: 'pench-national-park', type: 'save', weight: 4, createdAt: now },
      { id: 'int-10', userId: 'usr_seed_4', placeId: 'ujjain-mahakaleshwar', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-11', userId: 'usr_seed_4', placeId: 'omkareshwar-jyotirlinga', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-12', userId: 'usr_seed_4', placeId: 'maheshwar-ahilya-fort', type: 'save', weight: 4, createdAt: now },
      { id: 'int-13', userId: 'usr_seed_5', placeId: 'mandu-jahaz-mahal', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-14', userId: 'usr_seed_5', placeId: 'dhar-bagh-caves', type: 'save', weight: 4, createdAt: now },
      { id: 'int-15', userId: 'usr_seed_6', placeId: 'bhedaghat-dhuandhar', type: 'visit', weight: 5, createdAt: now },
      { id: 'int-16', userId: 'usr_seed_6', placeId: 'pachmarhi-satpura', type: 'save', weight: 4, createdAt: now },
    ],
    trips: [],
    bookings: [],
    incidents: [
      {
        id: 'inc-seed-1',
        reporterName: 'Travel Safety Advisory Desk',
        category: 'Road Condition',
        locationText: 'Pachmarhi Ghat Section (Pipariya–Pachmarhi)',
        description: 'Fog possible on early winter mornings; allow extra driving margin before 7:30 AM.',
        status: 'Under Review',
        createdAt: '2026-11-20T06:30:00.000Z',
      },
    ],
    newsletter: [],
    listings: EXPERIENCE_LISTINGS.map((item) => ({ ...item })),
    auditLogs: [],
  };
}

let cachedDb: DatabaseSchema | null = null;

export function readDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    cachedDb = initial;
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    cachedDb = JSON.parse(raw) as DatabaseSchema;
    return cachedDb;
  } catch {
    const initial = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    cachedDb = initial;
    return cachedDb;
  }
}

export function writeDb(db: DatabaseSchema): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user;
  return safe;
}

export function createSessionToken(userId: string): string {
  const db = readDb();
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.sessions[token] = { userId, createdAt, expiresAt };
  writeDb(db);
  return token;
}

export function getUserFromToken(token?: string): StoredUser | null {
  if (!token) return null;
  const db = readDb();
  const session = db.sessions[token];
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) {
    delete db.sessions[token];
    writeDb(db);
    return null;
  }
  return db.users.find((u) => u.id === session.userId) ?? null;
}

export function revokeSessionToken(token?: string): void {
  if (!token) return;
  const db = readDb();
  if (db.sessions[token]) {
    delete db.sessions[token];
    writeDb(db);
  }
}

export function recordInteraction(
  userId: string,
  placeId: string,
  type: InteractionEvent['type']
): void {
  const weights: Record<InteractionEvent['type'], number> = {
    view: 1,
    save: 4,
    review: 4,
    trip_add: 5,
    visit: 5,
  };
  const db = readDb();
  db.interactions.push({
    id: `int_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    placeId,
    type,
    weight: weights[type],
    createdAt: new Date().toISOString(),
  });
  if (db.interactions.length > 2000) {
    db.interactions = db.interactions.slice(-2000);
  }
  writeDb(db);
}

export function updateUserLanguage(userId: string, lang: LanguageCode): UserProfile | null {
  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.preferredLanguage = lang;
  writeDb(db);
  return sanitizeUser(user);
}

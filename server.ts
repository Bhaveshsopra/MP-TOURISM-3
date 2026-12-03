import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { DESTINATIONS, DESTINATION_CATEGORIES } from './src/data/destinations.ts';
import {
  CULTURAL_EVENTS,
  EMERGENCY_SERVICES,
  FOOD_GUIDE,
  HANDICRAFTS_GUIDE,
} from './src/data/cultureAndSafety.ts';
import type { BudgetTier, DestinationCategory, LanguageCode } from './src/types/mp.ts';
import {
  createSessionToken,
  getUserFromToken,
  hashPassword,
  readDb,
  recordInteraction,
  revokeSessionToken,
  sanitizeUser,
  updateUserLanguage,
  verifyPassword,
  writeDb,
  type StoredUser,
} from './server/db.ts';
import {
  chatWithMpMitra,
  generateAiItinerary,
  recalculateTripBudget,
  regenerateSingleDay,
} from './server/gemini.ts';
import {
  estimateRoadKm,
  getHybridRecommendations,
  getSimilarDestinations,
  haversineKm,
} from './server/recommender.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'mp_explore_sid';

interface AuthedRequest extends Request {
  user?: StoredUser | null;
  sessionToken?: string;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    result[k] = v;
  }
  return result;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  req.sessionToken = token;
  req.user = getUserFromToken(token);
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(attachUser);

  // Health Check
  app.get('/api/v1/health', (_req, res) => {
    const db = readDb();
    res.json({
      status: 'ok',
      service: 'MP Explore API v1',
      destinationsCount: DESTINATIONS.length,
      usersCount: db.users.length,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // --- AUTHENTICATION ---
  const registerSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(6).max(128),
    preferredLanguage: z.enum(['en', 'hi', 'mr', 'gu', 'bn', 'ta', 'te', 'kn']).optional(),
  });

  app.post('/api/v1/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid name, email, and password (6+ characters).' });
      return;
    }
    const db = readDb();
    if (db.users.some((u) => u.email === parsed.data.email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.password);
    const newUser: StoredUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name: parsed.data.name,
      email: parsed.data.email,
      role: 'traveler',
      preferredLanguage: parsed.data.preferredLanguage ?? 'en',
      wishlist: [],
      visitedPlaceIds: [],
      emergencyContacts: [],
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeDb(db);

    const token = createSessionToken(newUser.id);
    setSessionCookie(res, token);
    res.status(201).json({ user: sanitizeUser(newUser) });
  });

  const loginSchema = z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
  });

  app.post('/api/v1/auth/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.email === parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = createSessionToken(user.id);
    setSessionCookie(res, token);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/v1/auth/logout', (req: AuthedRequest, res) => {
    revokeSessionToken(req.sessionToken);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/v1/auth/me', (req: AuthedRequest, res) => {
    res.json({ user: req.user ? sanitizeUser(req.user) : null });
  });

  // User Preferences, Wishlist, Visited Passport & Emergency Contacts
  app.patch('/api/v1/users/preferences', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      preferredLanguage: z.enum(['en', 'hi', 'mr', 'gu', 'bn', 'ta', 'te', 'kn']).optional(),
      interests: z.array(z.string()).optional(),
      travelStyle: z.string().optional(),
      budgetTier: z.enum(['Budget', 'Moderate', 'Premium', 'Luxury']).optional(),
      groupType: z.string().optional(),
      preferredSeason: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preference payload.' });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (parsed.data.preferredLanguage) {
      user.preferredLanguage = parsed.data.preferredLanguage as LanguageCode;
    }
    if (parsed.data.interests || parsed.data.travelStyle || parsed.data.budgetTier) {
      user.preferences = {
        interests: (parsed.data.interests as DestinationCategory[]) ?? user.preferences?.interests ?? ['Heritage'],
        travelStyle: parsed.data.travelStyle ?? user.preferences?.travelStyle ?? 'Heritage & Slow Travel',
        budgetTier: (parsed.data.budgetTier as BudgetTier) ?? user.preferences?.budgetTier ?? 'Moderate',
        groupType: parsed.data.groupType ?? user.preferences?.groupType ?? 'Family',
        preferredSeason: parsed.data.preferredSeason ?? user.preferences?.preferredSeason ?? 'Winter',
      };
    }
    writeDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/v1/users/wishlist/:placeId', requireAuth, (req: AuthedRequest, res) => {
    const placeId = String(req.params.placeId);
    if (!DESTINATIONS.some((d) => d.id === placeId)) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user!.id)!;
    const exists = user.wishlist.includes(placeId);
    if (exists) {
      user.wishlist = user.wishlist.filter((id) => id !== placeId);
    } else {
      user.wishlist.push(placeId);
      recordInteraction(user.id, placeId, 'save');
    }
    writeDb(db);
    res.json({ saved: !exists, wishlist: user.wishlist });
  });

  app.post('/api/v1/users/passport/checkin/:placeId', requireAuth, (req: AuthedRequest, res) => {
    const placeId = String(req.params.placeId);
    if (!DESTINATIONS.some((d) => d.id === placeId)) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user!.id)!;
    if (!user.visitedPlaceIds.includes(placeId)) {
      user.visitedPlaceIds.push(placeId);
      recordInteraction(user.id, placeId, 'visit');
      writeDb(db);
    }
    res.json({ visitedPlaceIds: user.visitedPlaceIds });
  });

  app.post('/api/v1/users/emergency-contacts', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      relation: z.string().trim().min(2).max(40),
      phone: z.string().trim().min(7).max(20),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide contact name, relation, and valid phone number.' });
      return;
    }
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user!.id)!;
    const newContact = { id: `ec_${crypto.randomBytes(4).toString('hex')}`, ...parsed.data };
    user.emergencyContacts.push(newContact);
    writeDb(db);
    res.status(201).json({ emergencyContacts: user.emergencyContacts });
  });

  app.delete('/api/v1/users/emergency-contacts/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = readDb();
    const user = db.users.find((u) => u.id === req.user!.id)!;
    user.emergencyContacts = user.emergencyContacts.filter((c) => c.id !== req.params.id);
    writeDb(db);
    res.json({ emergencyContacts: user.emergencyContacts });
  });

  // --- DESTINATIONS, SEARCH, SIMILARITY & REVIEWS ---
  app.get('/api/v1/destinations', (req, res) => {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const category = String(req.query.category ?? '').trim();
    const region = String(req.query.region ?? '').trim();
    const budget = String(req.query.budget ?? '').trim();
    const season = String(req.query.season ?? '').trim();
    const hiddenOnly = req.query.hidden === 'true';
    const familyOnly = req.query.family === 'true';
    const unescoOnly = req.query.unesco === 'true';
    const sort = String(req.query.sort ?? 'rating');
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 24)));
    const userLat = req.query.lat ? Number(req.query.lat) : undefined;
    const userLng = req.query.lng ? Number(req.query.lng) : undefined;

    let filtered = DESTINATIONS.filter((d) => {
      if (q) {
        const hay = `${d.name} ${d.nameHi} ${d.district} ${d.region} ${d.category} ${d.shortSummary} ${d.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && category !== 'All' && d.category !== category && !d.secondaryCategories.includes(category as DestinationCategory)) {
        return false;
      }
      if (region && region !== 'All Regions' && d.region !== region) return false;
      if (budget && budget !== 'All' && d.budgetTier !== budget) return false;
      if (season && season !== 'All' && !d.seasons.some((s) => s.toLowerCase() === season.toLowerCase() || s === 'All Year')) {
        return false;
      }
      if (hiddenOnly && !d.isHiddenGem) return false;
      if (familyOnly && !d.familyFriendly) return false;
      if (unescoOnly && !d.isUnesco) return false;
      return true;
    });

    const withDistance = filtered.map((d) => ({
      ...d,
      distanceKm:
        userLat !== undefined && userLng !== undefined && !Number.isNaN(userLat) && !Number.isNaN(userLng)
          ? estimateRoadKm(userLat, userLng, d.lat, d.lng)
          : undefined,
    }));

    if (sort === 'distance' && userLat !== undefined && userLng !== undefined) {
      withDistance.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === 'budget-low') {
      withDistance.sort((a, b) => a.estimatedDailyCostInr - b.estimatedDailyCostInr);
    } else if (sort === 'reviews') {
      withDistance.sort((a, b) => b.reviewCount - a.reviewCount);
    } else {
      withDistance.sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)) || b.rating - a.rating || b.reviewCount - a.reviewCount);
    }

    const total = withDistance.length;
    const start = (page - 1) * limit;
    const items = withDistance.slice(start, start + limit);

    res.json({
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      categories: DESTINATION_CATEGORIES,
    });
  });

  app.get('/api/v1/destinations/:id', (req: AuthedRequest, res) => {
    const placeId = String(req.params.id);
    const place = DESTINATIONS.find((d) => d.id === placeId || d.slug === placeId);
    if (!place) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }
    if (req.user) {
      recordInteraction(req.user.id, place.id, 'view');
    }
    const db = readDb();
    const reviews = db.reviews.filter((r) => r.placeId === place.id);
    const similar = getSimilarDestinations(place.id, 4);
    const nearby = DESTINATIONS.filter((d) => d.id !== place.id)
      .map((d) => ({ ...d, roadKm: estimateRoadKm(place.lat, place.lng, d.lat, d.lng) }))
      .sort((a, b) => a.roadKm - b.roadKm)
      .slice(0, 4);

    res.json({ destination: place, reviews, similar, nearby });
  });

  app.get('/api/v1/destinations/:id/similar', (req, res) => {
    const similar = getSimilarDestinations(String(req.params.id), 6);
    res.json({ items: similar });
  });

  app.post('/api/v1/destinations/:id/reviews', requireAuth, (req: AuthedRequest, res) => {
    const placeId = String(req.params.id);
    if (!DESTINATIONS.some((d) => d.id === placeId)) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().min(3).max(120),
      comment: z.string().trim().min(10).max(1200),
      visitedMonth: z.string().trim().min(3).max(40),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please include rating (1-5), title, visited month, and review comment (10+ characters).' });
      return;
    }
    const db = readDb();
    const review = {
      id: `rev_${crypto.randomBytes(5).toString('hex')}`,
      placeId,
      userId: req.user!.id,
      userName: req.user!.name,
      ...parsed.data,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    writeDb(db);
    recordInteraction(req.user!.id, placeId, 'review');
    res.status(201).json({ review });
  });

  // --- HYBRID ML RECOMMENDATIONS ---
  app.post('/api/v1/recommendations', (req: AuthedRequest, res) => {
    const schema = z.object({
      interests: z.array(z.string()).optional(),
      budgetTier: z.enum(['Budget', 'Moderate', 'Premium', 'Luxury']).optional(),
      season: z.string().optional(),
      limit: z.number().int().min(1).max(20).optional(),
    });
    const parsed = schema.safeParse(req.body ?? {});
    const db = readDb();
    const result = getHybridRecommendations({
      user: req.user,
      interactions: db.interactions,
      interests: parsed.success ? (parsed.data.interests as DestinationCategory[] | undefined) : undefined,
      budgetTier: parsed.success ? parsed.data.budgetTier : undefined,
      season: parsed.success ? parsed.data.season : undefined,
      limit: parsed.success ? parsed.data.limit ?? 8 : 8,
    });
    res.json(result);
  });

  // --- AI SMART TRIP PLANNER (GEMINI) ---
  const generateTripSchema = z.object({
    startingCity: z.string().trim().min(2).max(80),
    regionFocus: z.string().trim().min(2).max(100),
    startDate: z.string().trim().min(6).max(30),
    daysCount: z.number().int().min(1).max(14),
    adults: z.number().int().min(1).max(20),
    children: z.number().int().min(0).max(20),
    totalBudgetInr: z.number().min(3000).max(5000000),
    travelStyle: z.string().trim().min(2).max(60),
    interests: z.array(z.string()).default([]),
    accommodationPref: z.string().trim().min(2).max(60),
    transportPref: z.string().trim().min(2).max(60),
    mealPref: z.string().trim().min(2).max(60),
    accessibilityNotes: z.string().max(300).optional(),
    mustVisit: z.string().max(300).optional(),
    avoidPlaces: z.string().max(300).optional(),
    customPrompt: z.string().max(600).optional(),
    language: z.string().optional(),
  });

  app.post('/api/v1/trips/generate', async (req: AuthedRequest, res) => {
    const parsed = generateTripSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please check your trip parameters (days 1–14, valid budget & travelers).' });
      return;
    }
    try {
      const trip = await generateAiItinerary(parsed.data, req.user?.id);
      const db = readDb();
      db.trips.unshift(trip);
      writeDb(db);
      res.status(201).json({ trip });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate itinerary right now.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/v1/trips/:id/regenerate-day', async (req: AuthedRequest, res) => {
    const db = readDb();
    const idx = db.trips.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    const dayNumber = Number(req.body?.dayNumber);
    const instruction = typeof req.body?.instruction === 'string' ? req.body.instruction : undefined;
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > db.trips[idx].days.length) {
      res.status(400).json({ error: 'Invalid day number.' });
      return;
    }
    try {
      const refreshedDay = await regenerateSingleDay(db.trips[idx], dayNumber, instruction);
      const updatedDays = db.trips[idx].days.map((d) => (d.dayNumber === dayNumber ? refreshedDay : d));
      const updated = recalculateTripBudget({ ...db.trips[idx], days: updatedDays });
      db.trips[idx] = updated;
      writeDb(db);
      res.json({ trip: updated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not regenerate day.';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/v1/trips', (req: AuthedRequest, res) => {
    const db = readDb();
    if (req.user) {
      const mine = db.trips.filter((t) => t.userId === req.user!.id || !t.userId);
      res.json({ trips: mine.slice(0, 20) });
      return;
    }
    res.json({ trips: db.trips.filter((t) => !t.userId).slice(0, 10) });
  });

  app.get('/api/v1/trips/share/:code', (req, res) => {
    const db = readDb();
    const trip = db.trips.find((t) => t.shareCode.toUpperCase() === String(req.params.code).toUpperCase());
    if (!trip) {
      res.status(404).json({ error: 'Shared trip code not found.' });
      return;
    }
    res.json({ trip });
  });

  app.put('/api/v1/trips/:id', (req: AuthedRequest, res) => {
    const db = readDb();
    const idx = db.trips.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Trip not found.' });
      return;
    }
    const existing = db.trips[idx];
    if (existing.userId && req.user?.id !== existing.userId && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to edit this trip.' });
      return;
    }
    const merged = recalculateTripBudget({
      ...existing,
      ...req.body,
      id: existing.id,
      shareCode: existing.shareCode,
      userId: existing.userId ?? req.user?.id,
    });
    db.trips[idx] = merged;
    writeDb(db);
    res.json({ trip: merged });
  });

  // --- MP MITRA AI CONCIERGE (GEMINI RAG) ---
  app.post('/api/v1/chat', async (req: AuthedRequest, res) => {
    const schema = z.object({
      message: z.string().trim().min(1).max(1500),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string(),
          })
        )
        .optional()
        .default([]),
      language: z.string().optional().default('en'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a message for MP Mitra.' });
      return;
    }
    try {
      const userContext = req.user
        ? `Signed-in traveler ${req.user.name}. Interests: ${req.user.preferences?.interests.join(', ') || 'General'}. Saved places: ${req.user.wishlist.join(', ') || 'None'}.`
        : 'Guest traveler';

      const result = await chatWithMpMitra({
        message: parsed.data.message,
        history: parsed.data.history,
        language: parsed.data.language,
        userContext,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'MP Mitra encountered an error responding.';
      res.status(502).json({ error: message });
    }
  });

  // --- CULTURE, EVENTS, FOOD, HANDICRAFTS & SAFETY ---
  app.get('/api/v1/culture', (_req, res) => {
    res.json({
      events: CULTURAL_EVENTS,
      food: FOOD_GUIDE,
      handicrafts: HANDICRAFTS_GUIDE,
    });
  });

  app.get('/api/v1/safety/services', (req, res) => {
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lng = req.query.lng ? Number(req.query.lng) : undefined;
    const services = EMERGENCY_SERVICES.map((s) => ({
      ...s,
      distanceKm:
        lat !== undefined && lng !== undefined && !Number.isNaN(lat) && !Number.isNaN(lng)
          ? Math.round(haversineKm(lat, lng, s.lat, s.lng))
          : undefined,
    }));
    if (lat !== undefined && lng !== undefined) {
      services.sort((a, b) => (a.type === 'Helpline' ? -1 : 0) - (b.type === 'Helpline' ? -1 : 0) || (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    const db = readDb();
    res.json({ services, incidents: db.incidents.slice(0, 20) });
  });

  app.post('/api/v1/safety/incidents', (req: AuthedRequest, res) => {
    const schema = z.object({
      reporterName: z.string().trim().min(2).max(80),
      category: z.enum(['Lost & Found', 'Safety Alert', 'Road Condition', 'Medical Assistance', 'Accessibility Issue']),
      locationText: z.string().trim().min(3).max(160),
      description: z.string().trim().min(10).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all incident report fields (description 10+ characters).' });
      return;
    }
    const db = readDb();
    const incident = {
      id: `inc_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.user?.id,
      ...parsed.data,
      status: 'Received' as const,
      createdAt: new Date().toISOString(),
    };
    db.incidents.unshift(incident);
    writeDb(db);
    res.status(201).json({ incident });
  });

  // --- EXPERIENCES & SANDBOX BOOKINGS ---
  app.get('/api/v1/experiences', (_req, res) => {
    const db = readDb();
    res.json({ listings: db.listings });
  });

  app.get('/api/v1/bookings', requireAuth, (req: AuthedRequest, res) => {
    const db = readDb();
    const bookings =
      req.user!.role === 'admin'
        ? db.bookings
        : db.bookings.filter((b) => b.userId === req.user!.id);
    res.json({ bookings });
  });

  app.post('/api/v1/bookings', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      listingId: z.string().min(2),
      checkInDate: z.string().min(6),
      guests: z.number().int().min(1).max(12),
      nightsOrUnits: z.number().int().min(1).max(14),
      guestName: z.string().trim().min(2).max(80),
      guestEmail: z.string().trim().email(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide valid check-in date, guests, duration, and guest contact details.' });
      return;
    }
    const db = readDb();
    const listing = db.listings.find((l) => l.id === parsed.data.listingId);
    if (!listing) {
      res.status(404).json({ error: 'Experience listing not found.' });
      return;
    }
    if (listing.availableSlots < 1) {
      res.status(409).json({ error: 'No vendor slots currently available for this listing.' });
      return;
    }
    listing.availableSlots -= 1;

    const totalAmountInr =
      listing.unitLabel === 'night'
        ? listing.pricePerUnitInr * parsed.data.nightsOrUnits
        : listing.pricePerUnitInr * parsed.data.guests;

    const booking = {
      id: `bkg_${crypto.randomBytes(5).toString('hex')}`,
      bookingRef: `MPE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: req.user!.id,
      listingId: listing.id,
      listingTitle: listing.title,
      city: listing.city,
      checkInDate: parsed.data.checkInDate,
      guests: parsed.data.guests,
      nightsOrUnits: parsed.data.nightsOrUnits,
      totalAmountInr,
      paymentMode: 'Sandbox Test Payment (Simulated)' as const,
      status: 'Confirmed (Sandbox)' as const,
      guestName: parsed.data.guestName,
      guestEmail: parsed.data.guestEmail,
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(booking);
    writeDb(db);
    res.status(201).json({ booking, updatedSlots: listing.availableSlots });
  });

  app.patch('/api/v1/bookings/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.userId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to cancel this booking.' });
      return;
    }
    if (booking.status !== 'Cancelled') {
      booking.status = 'Cancelled';
      const listing = db.listings.find((l) => l.id === booking.listingId);
      if (listing) listing.availableSlots += 1;
      writeDb(db);
    }
    res.json({ booking });
  });

  // --- NEWSLETTER ---
  app.post('/api/v1/newsletter', (req, res) => {
    const parsed = z.object({ email: z.string().trim().email().toLowerCase() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = readDb();
    if (!db.newsletter.some((n) => n.email === parsed.data.email)) {
      db.newsletter.push({ email: parsed.data.email, createdAt: new Date().toISOString() });
      writeDb(db);
    }
    res.status(201).json({ subscribed: true });
  });

  // --- ADMIN OVERVIEW & MODERATION ---
  app.get('/api/v1/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const db = readDb();
    const totalRevenueInr = db.bookings
      .filter((b) => b.status !== 'Cancelled')
      .reduce((acc, b) => acc + b.totalAmountInr, 0);

    res.json({
      stats: {
        destinations: DESTINATIONS.length,
        registeredUsers: db.users.length,
        tripsGenerated: db.trips.length,
        bookingsCount: db.bookings.length,
        sandboxRevenueInr: totalRevenueInr,
        reviewsCount: db.reviews.length,
        incidentsOpen: db.incidents.filter((i) => i.status !== 'Resolved').length,
        newsletterSubscribers: db.newsletter.length,
        interactionsTracked: db.interactions.length,
      },
      incidents: db.incidents,
      recentBookings: db.bookings.slice(0, 10),
    });
  });

  app.patch('/api/v1/admin/incidents/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const parsed = z.object({ status: z.enum(['Received', 'Under Review', 'Resolved']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const db = readDb();
    const incident = db.incidents.find((i) => i.id === req.params.id);
    if (!incident) {
      res.status(404).json({ error: 'Incident not found.' });
      return;
    }
    incident.status = parsed.data.status;
    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      actor: req.user!.email,
      action: `Updated incident status to ${parsed.data.status}`,
      target: incident.id,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    res.json({ incident });
  });

  // Keep user language sync endpoint simple
  app.post('/api/v1/users/language', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z.object({ language: z.enum(['en', 'hi', 'mr', 'gu', 'bn', 'ta', 'te', 'kn']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Unsupported language.' });
      return;
    }
    const updated = updateUserLanguage(req.user!.id, parsed.data.language);
    res.json({ user: updated });
  });

  // --- VITE / STATIC FRONTEND SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MP Explore full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MP Explore server:', err);
  process.exit(1);
});

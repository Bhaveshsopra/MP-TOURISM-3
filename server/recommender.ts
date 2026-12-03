import { DESTINATIONS } from '../src/data/destinations.ts';
import type { BudgetTier, Destination, DestinationCategory } from '../src/types/mp.ts';
import type { InteractionEvent, StoredUser } from './db.ts';

interface TfIdfVector {
  terms: Map<string, number>;
  norm: number;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'near',
  'madhya', 'pradesh', 'india', 'place', 'sites', 'site', 'also', 'known',
]);

function tokenizeDestination(d: Destination): string[] {
  const raw = [
    d.name,
    d.district,
    d.region,
    d.category,
    ...d.secondaryCategories,
    d.budgetTier,
    d.adventureLevel,
    ...d.seasons,
    ...d.tags,
    d.shortSummary,
    d.isHiddenGem ? 'offbeat hidden gem quiet' : 'iconic flagship',
    d.isUnesco ? 'unesco world heritage' : '',
  ]
    .join(' ')
    .toLowerCase();

  return raw
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// Precompute TF-IDF vectors once over the real 100-destination corpus
const corpusTokens = new Map<string, string[]>();
const docFreq = new Map<string, number>();

for (const dest of DESTINATIONS) {
  const tokens = tokenizeDestination(dest);
  corpusTokens.set(dest.id, tokens);
  const unique = new Set(tokens);
  for (const t of unique) {
    docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
  }
}

const tfidfVectors = new Map<string, TfIdfVector>();
const N = DESTINATIONS.length;

for (const dest of DESTINATIONS) {
  const tokens = corpusTokens.get(dest.id) ?? [];
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  const terms = new Map<string, number>();
  let sumSq = 0;
  for (const [term, count] of tf.entries()) {
    const idf = Math.log((N + 1) / ((docFreq.get(term) ?? 1) + 1)) + 1;
    const weight = (count / Math.max(tokens.length, 1)) * idf;
    terms.set(term, weight);
    sumSq += weight * weight;
  }
  tfidfVectors.set(dest.id, { terms, norm: Math.sqrt(sumSq) || 1 });
}

export function cosineSimilarity(idA: string, idB: string): number {
  const vecA = tfidfVectors.get(idA);
  const vecB = tfidfVectors.get(idB);
  if (!vecA || !vecB) return 0;
  let dot = 0;
  for (const [term, weightA] of vecA.terms.entries()) {
    const weightB = vecB.terms.get(term);
    if (weightB) dot += weightA * weightB;
  }
  return dot / (vecA.norm * vecB.norm);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function estimateRoadKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  // Empirical MP highway tortuosity factor (~1.28x straight line)
  return Math.round(haversineKm(lat1, lng1, lat2, lng2) * 1.28);
}

export function retrieveRelevantDestinations(query: string, limit = 8): Destination[] {
  const qTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

  if (qTokens.length === 0) {
    return DESTINATIONS.slice(0, limit);
  }

  const scored = DESTINATIONS.map((dest) => {
    const vec = tfidfVectors.get(dest.id);
    let score = 0;
    const nameLower = dest.name.toLowerCase();
    const districtLower = dest.district.toLowerCase();
    const regionLower = dest.region.toLowerCase();

    for (const qt of qTokens) {
      if (nameLower.includes(qt)) score += 3.2;
      if (districtLower.includes(qt) || regionLower.includes(qt)) score += 2.0;
      if (dest.category.toLowerCase().includes(qt)) score += 1.6;
      if (vec?.terms.has(qt)) score += (vec.terms.get(qt) ?? 0) * 6.0;
    }
    return { dest, score };
  });

  scored.sort((a, b) => b.score - a.score || b.dest.rating - a.dest.rating);
  const matched = scored.filter((s) => s.score > 0).slice(0, limit);
  return matched.length > 0 ? matched.map((m) => m.dest) : DESTINATIONS.slice(0, limit);
}

export function getSimilarDestinations(placeId: string, limit = 6): { destination: Destination; similarityScore: number }[] {
  const target = DESTINATIONS.find((d) => d.id === placeId);
  if (!target) return [];

  const results = DESTINATIONS.filter((d) => d.id !== placeId).map((candidate) => {
    const textSim = cosineSimilarity(placeId, candidate.id);
    const sameCategory = candidate.category === target.category ? 0.22 : 0;
    const sameRegion = candidate.region === target.region ? 0.12 : 0;
    const distKm = haversineKm(target.lat, target.lng, candidate.lat, candidate.lng);
    const geoBonus = distKm < 180 ? 0.1 : 0;
    const total = Number((textSim * 0.56 + sameCategory + sameRegion + geoBonus).toFixed(4));
    return { destination: candidate, similarityScore: total };
  });

  results.sort((a, b) => b.similarityScore - a.similarityScore);
  return results.slice(0, limit);
}

export interface HybridRecommendation {
  destination: Destination;
  score: number;
  reason: string;
  signals: {
    contentScore: number;
    collaborativeScore: number;
    preferenceScore: number;
    popularityScore: number;
  };
}

export function getHybridRecommendations(params: {
  user?: StoredUser | null;
  interactions: InteractionEvent[];
  interests?: DestinationCategory[];
  budgetTier?: BudgetTier;
  season?: string;
  limit?: number;
}): {
  items: HybridRecommendation[];
  mode: 'hybrid-personalized' | 'cold-start-popularity';
  modelVersion: string;
} {
  const { user, interactions, limit = 8 } = params;
  const interests = params.interests ?? user?.preferences?.interests ?? [];
  const budgetTier = params.budgetTier ?? user?.preferences?.budgetTier;
  const season = params.season ?? user?.preferences?.preferredSeason;

  const userInteractions = user
    ? interactions.filter((e) => e.userId === user.id)
    : [];

  // Build item-item co-occurrence map across all users for collaborative filtering
  const userPlaceMap = new Map<string, Set<string>>();
  const globalPop = new Map<string, number>();

  for (const ev of interactions) {
    if (!userPlaceMap.has(ev.userId)) userPlaceMap.set(ev.userId, new Set());
    userPlaceMap.get(ev.userId)!.add(ev.placeId);
    globalPop.set(ev.placeId, (globalPop.get(ev.placeId) ?? 0) + ev.weight);
  }

  const seedPlaceIds = new Set<string>([
    ...(user?.wishlist ?? []),
    ...(user?.visitedPlaceIds ?? []),
    ...userInteractions.map((i) => i.placeId),
  ]);

  const isColdStart = seedPlaceIds.size === 0 && interests.length === 0;

  const ranked: HybridRecommendation[] = DESTINATIONS.map((dest) => {
    // 1. Content-based similarity to user's saved/viewed places
    let contentScore = 0;
    if (seedPlaceIds.size > 0) {
      let maxSim = 0;
      for (const sid of seedPlaceIds) {
        if (sid === dest.id) continue;
        const sim = cosineSimilarity(sid, dest.id);
        if (sim > maxSim) maxSim = sim;
      }
      contentScore = maxSim;
    }

    // 2. Collaborative filtering co-occurrence signal
    let collabHits = 0;
    if (seedPlaceIds.size > 0) {
      for (const [uid, places] of userPlaceMap.entries()) {
        if (uid === user?.id) continue;
        if (!places.has(dest.id)) continue;
        let overlap = 0;
        for (const sid of seedPlaceIds) {
          if (places.has(sid)) overlap += 1;
        }
        if (overlap > 0) collabHits += overlap;
      }
    }
    const collaborativeScore = Math.min(collabHits / 3, 1);

    // 3. Explicit onboarding preference match
    let preferenceScore = 0;
    if (interests.length > 0) {
      if (interests.includes(dest.category)) preferenceScore += 0.65;
      if (dest.secondaryCategories.some((c) => interests.includes(c))) preferenceScore += 0.25;
    }
    if (budgetTier && dest.budgetTier === budgetTier) preferenceScore += 0.2;
    if (season && dest.seasons.some((s) => s.toLowerCase() === season.toLowerCase())) {
      preferenceScore += 0.15;
    }
    preferenceScore = Math.min(preferenceScore, 1);

    // 4. Popularity & quality prior
    const interactionBoost = Math.min((globalPop.get(dest.id) ?? 0) / 15, 0.3);
    const popularityScore = Number((((dest.rating - 4.0) / 1.0) * 0.7 + interactionBoost).toFixed(3));

    // Slightly downweight already visited places so recommendations encourage discovery
    const visitedPenalty = user?.visitedPlaceIds.includes(dest.id) ? 0.35 : 0;

    const finalScore = isColdStart
      ? popularityScore + (dest.imageUrl ? 0.15 : 0)
      : contentScore * 0.34 +
        collaborativeScore * 0.24 +
        preferenceScore * 0.28 +
        popularityScore * 0.14 -
        visitedPenalty;

    let reason = 'Highly rated across Madhya Pradesh';
    if (preferenceScore >= 0.65) {
      reason = `Matches your ${dest.category.toLowerCase()} interest in ${dest.region}`;
    } else if (collaborativeScore >= 0.33) {
      reason = 'Loved by travelers who explored similar MP circuits';
    } else if (contentScore >= 0.25) {
      reason = `Similar character to places you saved (${dest.region})`;
    } else if (dest.isHiddenGem) {
      reason = `Curated hidden gem in ${dest.district}`;
    }

    return {
      destination: dest,
      score: Number(finalScore.toFixed(4)),
      reason,
      signals: {
        contentScore: Number(contentScore.toFixed(3)),
        collaborativeScore: Number(collaborativeScore.toFixed(3)),
        preferenceScore: Number(preferenceScore.toFixed(3)),
        popularityScore: Number(popularityScore.toFixed(3)),
      },
    };
  });

  ranked.sort((a, b) => b.score - a.score);

  return {
    items: ranked.slice(0, limit),
    mode: isColdStart ? 'cold-start-popularity' : 'hybrid-personalized',
    modelVersion: 'mp-hybrid-tfidf-cf-1.2',
  };
}

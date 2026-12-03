import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { DESTINATIONS } from '../src/data/destinations.ts';
import { CULTURAL_EVENTS, EMERGENCY_SERVICES, FOOD_GUIDE, HANDICRAFTS_GUIDE } from '../src/data/cultureAndSafety.ts';
import type { ChatMessage, ItineraryDay, TripPlan } from '../src/types/mp.ts';
import { estimateRoadKm, retrieveRelevantDestinations } from './recommender.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface GenerateTripInput {
  startingCity: string;
  regionFocus: string;
  startDate: string;
  daysCount: number;
  adults: number;
  children: number;
  totalBudgetInr: number;
  travelStyle: string;
  interests: string[];
  accommodationPref: string;
  transportPref: string;
  mealPref: string;
  accessibilityNotes?: string;
  mustVisit?: string;
  avoidPlaces?: string;
  customPrompt?: string;
  language?: string;
}

const ITINERARY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Concise luxury editorial trip title' },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          theme: { type: Type.STRING },
          stops: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timeSlot: { type: Type.STRING, description: 'Morning, Afternoon, or Evening' },
                timeRange: { type: Type.STRING, description: 'e.g. 08:30 AM – 11:30 AM' },
                placeId: { type: Type.STRING, description: 'Exact matching id from catalog if applicable' },
                placeName: { type: Type.STRING },
                district: { type: Type.STRING },
                description: { type: Type.STRING },
                durationHours: { type: Type.NUMBER },
                distanceFromPrevKm: { type: Type.NUMBER },
                travelTimeMins: { type: Type.NUMBER },
                estimatedCostInr: { type: Type.NUMBER },
                category: { type: Type.STRING },
              },
              required: ['timeSlot', 'timeRange', 'placeName', 'district', 'description', 'durationHours', 'estimatedCostInr', 'category'],
            },
          },
          suggestedRestaurant: { type: Type.STRING },
          suggestedStay: { type: Type.STRING },
          dailyFoodCostInr: { type: Type.NUMBER },
          dailyStayCostInr: { type: Type.NUMBER },
          dailyTransportCostInr: { type: Type.NUMBER },
          dailyActivityCostInr: { type: Type.NUMBER },
          practicalNotes: { type: Type.STRING },
          safetyNote: { type: Type.STRING },
        },
        required: [
          'dayNumber',
          'title',
          'theme',
          'stops',
          'suggestedRestaurant',
          'suggestedStay',
          'dailyFoodCostInr',
          'dailyStayCostInr',
          'dailyTransportCostInr',
          'dailyActivityCostInr',
          'practicalNotes',
          'safetyNote',
        ],
      },
    },
    packingChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['title', 'days', 'packingChecklist'],
};

export async function generateAiItinerary(input: GenerateTripInput, userId?: string): Promise<TripPlan> {
  const ai = getClient();

  const searchQuery = [
    input.startingCity,
    input.regionFocus,
    input.mustVisit ?? '',
    input.customPrompt ?? '',
    ...input.interests,
    input.travelStyle,
  ].join(' ');

  const candidatePlaces = retrieveRelevantDestinations(searchQuery, 26);
  const catalogContext = candidatePlaces
    .map(
      (d) =>
        `- id: "${d.id}" | name: "${d.name}" | district: "${d.district}" | region: "${d.region}" | category: "${d.category}" | lat: ${d.lat}, lng: ${d.lng} | bestTime: "${d.bestTimeToVisit}" | estDailyCostInr: ${d.estimatedDailyCostInr}`
    )
    .join('\n');

  const prompt = `Design a realistic, geographically sensible, non-backtracking ${input.daysCount}-day Madhya Pradesh travel itinerary.

Traveler Request:
- Starting City: ${input.startingCity}
- Preferred Region / Circuit: ${input.regionFocus}
- Start Date: ${input.startDate}
- Travelers: ${input.adults} adult(s), ${input.children} child(ren)
- Total Budget Target: ₹${input.totalBudgetInr} INR
- Travel Style: ${input.travelStyle}
- Interests: ${input.interests.join(', ') || 'Heritage, Nature, Local Food'}
- Accommodation Preference: ${input.accommodationPref}
- Transport Preference: ${input.transportPref}
- Meal Preference: ${input.mealPref}
- Must-Visit Requests: ${input.mustVisit || 'None specified'}
- Places to Avoid: ${input.avoidPlaces || 'None specified'}
- Accessibility / Senior Notes: ${input.accessibilityNotes || 'Standard comfort pacing'}
- Natural-Language Note: ${input.customPrompt || 'Create a memorable, well-paced Madhya Pradesh journey.'}
- Output Language: ${input.language === 'hi' ? 'Hindi (Devanagari) with place names clearly recognizable' : 'English'}

Verified Madhya Pradesh Destination Catalog (MUST select real places from this catalog and copy their exact "id" into placeId when matched):
${catalogContext}

Strict Accuracy & Route Rules:
1. Group nearby districts per day to avoid unrealistic long drives or backtracking. Keep daily road travel reasonable.
2. Include Morning, Afternoon, and Evening stops for each day with realistic meal breaks and rest.
3. Never claim live hotel availability or confirmed wildlife safari permits; label all costs as realistic INR estimates tailored to the traveler's ₹${input.totalBudgetInr} budget.
4. For any tiger reserve (Kanha, Bandhavgarh, Pench, Satpura, Panna), remind the traveler to book official permits on forest.mponline.gov.in and note Wednesday afternoon/monsoon core closures.
5. For Ujjain Mahakaleshwar Bhasma Aarti, remind the traveler to book passes exclusively via the official temple portal.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the Principal Travel Architect for MP Explore (Madhya Pradesh, India). Produce accurate, grounded, budget-conscious itineraries using only real Madhya Pradesh destinations.',
      responseMimeType: 'application/json',
      responseSchema: ITINERARY_RESPONSE_SCHEMA,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty itinerary response.');
  }

  const parsed = JSON.parse(rawText) as {
    title: string;
    days: ItineraryDay[];
    packingChecklist: string[];
  };

  // Enrich stops with exact catalog coordinates & calibrated road-factor distances
  const placeById = new Map(DESTINATIONS.map((d) => [d.id, d]));
  const placeByName = new Map(DESTINATIONS.map((d) => [d.name.toLowerCase(), d]));

  let prevLat: number | undefined;
  let prevLng: number | undefined;

  const enrichedDays: ItineraryDay[] = (parsed.days ?? []).map((day, dIdx) => {
    const stops = (day.stops ?? []).map((stop, sIdx) => {
      const matched =
        (stop.placeId && placeById.get(stop.placeId)) ||
        placeByName.get(stop.placeName.toLowerCase()) ||
        DESTINATIONS.find((d) => d.name.toLowerCase().includes(stop.placeName.toLowerCase().slice(0, 10)));

      const lat = matched?.lat;
      const lng = matched?.lng;

      let distKm = stop.distanceFromPrevKm ?? 0;
      let travelMins = stop.travelTimeMins ?? 0;
      if (lat !== undefined && lng !== undefined && prevLat !== undefined && prevLng !== undefined) {
        const computed = estimateRoadKm(prevLat, prevLng, lat, lng);
        if (computed > 0) {
          distKm = computed;
          travelMins = Math.max(15, Math.round((computed / 48) * 60));
        }
      }
      if (lat !== undefined && lng !== undefined) {
        prevLat = lat;
        prevLng = lng;
      }

      const validSlot =
        stop.timeSlot === 'Morning' || stop.timeSlot === 'Afternoon' || stop.timeSlot === 'Evening'
          ? stop.timeSlot
          : sIdx === 0
            ? 'Morning'
            : sIdx === 1
              ? 'Afternoon'
              : 'Evening';

      return {
        ...stop,
        id: `stop_${dIdx + 1}_${sIdx + 1}_${crypto.randomBytes(3).toString('hex')}`,
        timeSlot: validSlot,
        placeId: matched?.id ?? stop.placeId,
        lat,
        lng,
        distanceFromPrevKm: distKm,
        travelTimeMins: travelMins,
        estimatedCostInr: Math.max(0, Math.round(stop.estimatedCostInr || 0)),
        locked: false,
      };
    });

    return {
      ...day,
      dayNumber: dIdx + 1,
      stops,
      dailyFoodCostInr: Math.max(0, Math.round(day.dailyFoodCostInr || 0)),
      dailyStayCostInr: Math.max(0, Math.round(day.dailyStayCostInr || 0)),
      dailyTransportCostInr: Math.max(0, Math.round(day.dailyTransportCostInr || 0)),
      dailyActivityCostInr: Math.max(0, Math.round(day.dailyActivityCostInr || 0)),
    };
  });

  return recalculateTripBudget({
    id: `trip_${crypto.randomBytes(6).toString('hex')}`,
    shareCode: crypto.randomBytes(4).toString('hex').toUpperCase(),
    userId,
    title: parsed.title || `${input.daysCount}-Day Madhya Pradesh Journey`,
    startingCity: input.startingCity,
    regionFocus: input.regionFocus,
    startDate: input.startDate,
    daysCount: enrichedDays.length || input.daysCount,
    adults: input.adults,
    children: input.children,
    totalBudgetInr: input.totalBudgetInr,
    travelStyle: input.travelStyle,
    interests: input.interests,
    accommodationPref: input.accommodationPref,
    transportPref: input.transportPref,
    mealPref: input.mealPref,
    accessibilityNotes: input.accessibilityNotes,
    days: enrichedDays,
    budgetSummary: {
      accommodationInr: 0,
      transportInr: 0,
      foodInr: 0,
      activitiesInr: 0,
      miscInr: 0,
      totalEstimatedInr: 0,
      perPersonInr: 0,
      remainingBudgetInr: 0,
      disclaimer:
        'All figures are planning estimates in INR, not live hotel or ticket tariffs. Please verify official ASI, temple, and MP Forest permit rates before booking.',
    },
    packingChecklist: (parsed.packingChecklist ?? [
      'Government Photo ID (mandatory for hotels & safari gates)',
      'Comfortable walking footwear for forts and sandstone steps',
      'Breathable cotton layers & sun protection',
      'Reusable water bottle (plastic-free travel)',
    ]).map((item) => ({ item, checked: false })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export function recalculateTripBudget(trip: TripPlan): TripPlan {
  let accommodationInr = 0;
  let transportInr = 0;
  let foodInr = 0;
  let activitiesInr = 0;

  for (const day of trip.days) {
    accommodationInr += Math.max(0, day.dailyStayCostInr || 0);
    transportInr += Math.max(0, day.dailyTransportCostInr || 0);
    foodInr += Math.max(0, day.dailyFoodCostInr || 0);
    const stopActivities = day.stops.reduce((acc, s) => acc + Math.max(0, s.estimatedCostInr || 0), 0);
    activitiesInr += Math.max(stopActivities, day.dailyActivityCostInr || 0);
  }

  const subtotal = accommodationInr + transportInr + foodInr + activitiesInr;
  const miscInr = Math.round(subtotal * 0.06);
  const totalEstimatedInr = subtotal + miscInr;
  const totalTravelers = Math.max(1, trip.adults + trip.children);
  const perPersonInr = Math.round(totalEstimatedInr / totalTravelers);
  const remainingBudgetInr = trip.totalBudgetInr - totalEstimatedInr;

  return {
    ...trip,
    daysCount: trip.days.length,
    updatedAt: new Date().toISOString(),
    budgetSummary: {
      accommodationInr,
      transportInr,
      foodInr,
      activitiesInr,
      miscInr,
      totalEstimatedInr,
      perPersonInr,
      remainingBudgetInr,
      disclaimer:
        'Estimated planning budget in INR — distinct from live vendor prices. Always verify current ASI, safari, and hotel rates before confirming.',
    },
  };
}

export async function regenerateSingleDay(trip: TripPlan, dayNumber: number, instruction?: string): Promise<ItineraryDay> {
  const ai = getClient();
  const targetDay = trip.days.find((d) => d.dayNumber === dayNumber);
  const lockedStops = (targetDay?.stops ?? []).filter((s) => s.locked);

  const candidates = retrieveRelevantDestinations(
    `${trip.regionFocus} ${trip.startingCity} ${trip.interests.join(' ')} ${instruction ?? ''}`,
    16
  );

  const catalogContext = candidates
    .map((d) => `- id: "${d.id}" | name: "${d.name}" | district: "${d.district}" | category: "${d.category}"`)
    .join('\n');

  const prompt = `Regenerate Day ${dayNumber} of the Madhya Pradesh itinerary "${trip.title}" (${trip.travelStyle}, budget ₹${trip.totalBudgetInr}, ${trip.adults} adults, ${trip.children} children).
Keep these locked stops intact: ${lockedStops.map((s) => s.placeName).join(', ') || 'None'}.
User refinement instruction: ${instruction || 'Suggest a fresher, well-paced day with authentic local food and heritage/nature highlights.'}

Catalog options:
${catalogContext}`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Return a single refreshed ItineraryDay JSON object grounded in real Madhya Pradesh destinations.',
      responseMimeType: 'application/json',
      responseSchema: ITINERARY_RESPONSE_SCHEMA.properties.days.items,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as ItineraryDay;
  const placeById = new Map(DESTINATIONS.map((d) => [d.id, d]));

  return {
    ...parsed,
    dayNumber,
    stops: (parsed.stops ?? []).map((stop, idx) => {
      const matched = stop.placeId ? placeById.get(stop.placeId) : DESTINATIONS.find((d) => d.name.toLowerCase() === stop.placeName.toLowerCase());
      return {
        ...stop,
        id: `stop_${dayNumber}_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`,
        placeId: matched?.id ?? stop.placeId,
        lat: matched?.lat,
        lng: matched?.lng,
        locked: lockedStops.some((ls) => ls.placeName.toLowerCase() === stop.placeName.toLowerCase()),
      };
    }),
  };
}

export async function chatWithMpMitra(params: {
  message: string;
  history: Pick<ChatMessage, 'role' | 'content'>[];
  language: string;
  userContext?: string;
}): Promise<{ reply: string; citations: { placeId: string; name: string; district: string }[] }> {
  const ai = getClient();

  // RAG retrieval over our real 100-destination MP database + culture & safety data
  const relevantPlaces = retrieveRelevantDestinations(params.message, 6);
  const placeContext = relevantPlaces
    .map(
      (d) =>
        `[${d.id}] ${d.name} (${d.nameHi}) — ${d.district}, ${d.region} | Category: ${d.category} | Best Time: ${d.bestTimeToVisit} | Est Daily Cost: ₹${d.estimatedDailyCostInr} | Summary: ${d.shortSummary} | Timings/Fee Note: ${d.entryFeeInfo} | Safety: ${d.safetyTips}`
    )
    .join('\n');

  const foodContext = FOOD_GUIDE.map((f) => `${f.name} (${f.originCity}): ${f.description}`).join('\n');
  const eventContext = CULTURAL_EVENTS.map((e) => `${e.name} (${e.city}, ${e.monthWindow} — ${e.scheduleStatus}): ${e.description}`).join('\n');
  const craftContext = HANDICRAFTS_GUIDE.map((h) => `${h.name} (${h.originHub}): ${h.craftStory}`).join('\n');
  const emergencyContext = EMERGENCY_SERVICES.slice(0, 5)
    .map((s) => `${s.name}: ${s.phone} (${s.city}) — ${s.verifiedNote}`)
    .join('\n');

  const systemInstruction = `You are MP Mitra, the warm, knowledgeable, trustworthy AI Travel Companion for MP Explore — The Heart of Incredible India (Madhya Pradesh).

Language & Tone:
- Respond fluently in the user's language: English, Hindi (हिन्दी), or Hinglish (mirror the user's style; current UI language code: ${params.language}).
- Be concise, hospitable, practical, and well-structured with clean readable paragraphs or short bullet points.

Strict Grounding & Safety Rules:
- Answer using the retrieved Madhya Pradesh catalog, food, handicrafts, events, and emergency context below.
- Never fabricate live ticket prices, hotel room availability, safari permit slots, or exact unverified dates. When asked about live fees/permits, clearly state they should be verified on official portals (ASI, forest.mponline.gov.in, or shrimahakaleshwar.com).
- For any urgent safety/medical question, prominently mention dialing 112 (Emergency) or 108 (Ambulance) immediately and note that MP Explore does not replace official emergency services.
- Politely redirect completely off-topic non-travel queries back to discovering and planning Madhya Pradesh.

User Context: ${params.userContext || 'Guest traveler exploring Madhya Pradesh'}

Retrieved Verified MP Destinations:
${placeContext}

Cuisine Highlights:
${foodContext}

Major Festivals:
${eventContext}

GI Handicrafts:
${craftContext}

Emergency Helplines:
${emergencyContext}`;

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Traveler' : 'MP Mitra'}: ${m.content}`)
    .join('\n');

  const contents = historyText
    ? `Recent conversation:\n${historyText}\n\nTraveler: ${params.message}`
    : params.message;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const reply = (response.text ?? '').trim() || 'Namaste! I could not process that right now. Please try asking about Madhya Pradesh destinations, trips, food, or safety.';

  // Extract citations for retrieved places actually referenced or directly matched
  const replyLower = reply.toLowerCase();
  const cited = relevantPlaces
    .filter(
      (p) =>
        replyLower.includes(p.name.toLowerCase().split(' ')[0]) ||
        replyLower.includes(p.district.toLowerCase()) ||
        params.message.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
    )
    .slice(0, 4)
    .map((p) => ({ placeId: p.id, name: p.name, district: p.district }));

  return {
    reply,
    citations: cited.length > 0 ? cited : relevantPlaces.slice(0, 2).map((p) => ({ placeId: p.id, name: p.name, district: p.district })),
  };
}

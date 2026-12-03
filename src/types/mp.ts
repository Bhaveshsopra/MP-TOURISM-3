export type LanguageCode = 'en' | 'hi' | 'mr' | 'gu' | 'bn' | 'ta' | 'te' | 'kn';

export type DestinationCategory =
  | 'Heritage'
  | 'Wildlife'
  | 'Spiritual'
  | 'Nature'
  | 'Adventure'
  | 'Food'
  | 'Handicrafts'
  | 'Lakes & Waterfalls'
  | 'Offbeat';

export type BudgetTier = 'Budget' | 'Moderate' | 'Premium' | 'Luxury';

export type AdventureLevel = 'Relaxed' | 'Moderate' | 'Active';

export interface Destination {
  id: string;
  slug: string;
  name: string;
  nameHi: string;
  district: string;
  region: 'Malwa' | 'Bundelkhand' | 'Mahakoshal' | 'Vindhya' | 'Gwalior-Chambal' | 'Nimar' | 'Bhopal & Central';
  category: DestinationCategory;
  secondaryCategories: DestinationCategory[];
  shortSummary: string;
  shortSummaryHi: string;
  historicalBackground: string;
  culturalSignificance: string;
  bestTimeToVisit: string;
  seasons: ('Winter' | 'Monsoon' | 'Summer' | 'All Year')[];
  entryFeeInfo: string;
  timings: string;
  visitDurationHours: number;
  lat: number;
  lng: number;
  howToReach: string;
  accessibility: string;
  familyFriendly: boolean;
  isHiddenGem: boolean;
  isUnesco: boolean;
  budgetTier: BudgetTier;
  estimatedDailyCostInr: number;
  adventureLevel: AdventureLevel;
  safetyTips: string;
  rating: number;
  reviewCount: number;
  tags: string[];
  imageUrl?: string;
  accentHue: 'forest' | 'saffron' | 'terracotta' | 'teal' | 'sage';
  sourceNote: string;
  lastVerified: string;
}

export interface ReviewItem {
  id: string;
  placeId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  visitedMonth: string;
  helpfulCount: number;
  createdAt: string;
}

export interface ItineraryStop {
  id: string;
  timeSlot: 'Morning' | 'Afternoon' | 'Evening';
  timeRange: string;
  placeId?: string;
  placeName: string;
  district: string;
  description: string;
  durationHours: number;
  distanceFromPrevKm: number;
  travelTimeMins: number;
  estimatedCostInr: number;
  category: string;
  lat?: number;
  lng?: number;
  locked?: boolean;
  notes?: string;
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  theme: string;
  stops: ItineraryStop[];
  suggestedRestaurant: string;
  suggestedStay: string;
  dailyFoodCostInr: number;
  dailyStayCostInr: number;
  dailyTransportCostInr: number;
  dailyActivityCostInr: number;
  practicalNotes: string;
  safetyNote: string;
}

export interface TripPlan {
  id: string;
  shareCode: string;
  userId?: string;
  title: string;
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
  days: ItineraryDay[];
  budgetSummary: {
    accommodationInr: number;
    transportInr: number;
    foodInr: number;
    activitiesInr: number;
    miscInr: number;
    totalEstimatedInr: number;
    perPersonInr: number;
    remainingBudgetInr: number;
    disclaimer: string;
  };
  packingChecklist: { item: string; checked: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'traveler' | 'vendor' | 'admin';
  preferredLanguage: LanguageCode;
  preferences?: {
    interests: DestinationCategory[];
    travelStyle: string;
    budgetTier: BudgetTier;
    groupType: string;
    preferredSeason: string;
  };
  wishlist: string[];
  visitedPlaceIds: string[];
  emergencyContacts: EmergencyContact[];
  createdAt: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface EmergencyService {
  id: string;
  name: string;
  type: 'Hospital' | 'Police' | 'Helpline' | 'Forest & Wildlife' | 'Pharmacy';
  city: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  hours: string;
  verifiedNote: string;
}

export interface IncidentReport {
  id: string;
  userId?: string;
  reporterName: string;
  category: 'Lost & Found' | 'Safety Alert' | 'Road Condition' | 'Medical Assistance' | 'Accessibility Issue';
  locationText: string;
  description: string;
  status: 'Received' | 'Under Review' | 'Resolved';
  createdAt: string;
}

export interface ExperienceListing {
  id: string;
  title: string;
  type: 'Heritage Stay' | 'Eco Resort' | 'Guided Heritage Walk' | 'Wildlife Safari Coordination' | 'Craft Workshop' | 'Food Trail';
  destinationId: string;
  city: string;
  vendorName: string;
  pricePerUnitInr: number;
  unitLabel: string;
  availableSlots: number;
  rating: number;
  highlights: string[];
  cancellationRule: string;
  imageUrl?: string;
}

export interface BookingRecord {
  id: string;
  bookingRef: string;
  userId: string;
  listingId: string;
  listingTitle: string;
  city: string;
  checkInDate: string;
  guests: number;
  nightsOrUnits: number;
  totalAmountInr: number;
  paymentMode: 'Sandbox Test Payment (Simulated)';
  status: 'Confirmed (Sandbox)' | 'Cancelled';
  guestName: string;
  guestEmail: string;
  createdAt: string;
}

export interface CulturalEvent {
  id: string;
  name: string;
  nameHi: string;
  city: string;
  monthWindow: string;
  scheduleStatus: 'Annual Schedule — Verify Exact Dates' | 'Tentative Window';
  category: 'Classical Dance & Music' | 'Tribal & Folk' | 'Spiritual Congregation' | 'Heritage & Food';
  venue: string;
  description: string;
  destinationId: string;
}

export interface FoodItem {
  id: string;
  name: string;
  nameHi: string;
  originCity: string;
  dietary: 'Vegetarian' | 'Vegan-Friendly' | 'Traditional Sweet' | 'Regional Specialty';
  description: string;
  whereToTry: string;
  bestTime: string;
}

export interface HandicraftItem {
  id: string;
  name: string;
  nameHi: string;
  originHub: string;
  giTag: boolean;
  craftStory: string;
  artisanNote: string;
  destinationId: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: { placeId: string; name: string; district: string }[];
  timestamp: string;
}

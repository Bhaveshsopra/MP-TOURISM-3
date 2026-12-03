import type {
  BookingRecord,
  ChatMessage,
  CulturalEvent,
  Destination,
  EmergencyService,
  ExperienceListing,
  FoodItem,
  HandicraftItem,
  IncidentReport,
  LanguageCode,
  ReviewItem,
  TripPlan,
  UserProfile,
} from '../types/mp';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  me: () => request<{ user: UserProfile | null }>('/api/v1/auth/me'),
  login: (email: string, password: string) =>
    request<{ user: UserProfile }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string, preferredLanguage: LanguageCode) =>
    request<{ user: UserProfile }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, preferredLanguage }),
    }),
  logout: () => request<{ ok: boolean }>('/api/v1/auth/logout', { method: 'POST' }),
  updatePreferences: (payload: Record<string, unknown>) =>
    request<{ user: UserProfile }>('/api/v1/users/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  toggleWishlist: (placeId: string) =>
    request<{ saved: boolean; wishlist: string[] }>(`/api/v1/users/wishlist/${placeId}`, { method: 'POST' }),
  checkInPassport: (placeId: string) =>
    request<{ visitedPlaceIds: string[] }>(`/api/v1/users/passport/checkin/${placeId}`, { method: 'POST' }),
  addEmergencyContact: (name: string, relation: string, phone: string) =>
    request<{ emergencyContacts: UserProfile['emergencyContacts'] }>('/api/v1/users/emergency-contacts', {
      method: 'POST',
      body: JSON.stringify({ name, relation, phone }),
    }),
  removeEmergencyContact: (id: string) =>
    request<{ emergencyContacts: UserProfile['emergencyContacts'] }>(`/api/v1/users/emergency-contacts/${id}`, {
      method: 'DELETE',
    }),

  // Destinations & Reviews
  getDestinations: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) qs.set(k, String(v));
    });
    return request<{ items: (Destination & { distanceKm?: number })[]; total: number; page: number; totalPages: number }>(
      `/api/v1/destinations?${qs.toString()}`
    );
  },
  getDestinationDetail: (id: string) =>
    request<{
      destination: Destination;
      reviews: ReviewItem[];
      similar: { destination: Destination; similarityScore: number }[];
      nearby: (Destination & { roadKm: number })[];
    }>(`/api/v1/destinations/${id}`),
  postReview: (placeId: string, body: { rating: number; title: string; comment: string; visitedMonth: string }) =>
    request<{ review: ReviewItem }>(`/api/v1/destinations/${placeId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Hybrid ML Recommendations
  getRecommendations: (body?: { interests?: string[]; budgetTier?: string; season?: string; limit?: number }) =>
    request<{
      items: {
        destination: Destination;
        score: number;
        reason: string;
        signals: { contentScore: number; collaborativeScore: number; preferenceScore: number; popularityScore: number };
      }[];
      mode: string;
      modelVersion: string;
    }>('/api/v1/recommendations', {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
    }),

  // AI Smart Trip Planner
  generateTrip: (payload: Record<string, unknown>) =>
    request<{ trip: TripPlan }>('/api/v1/trips/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  regenerateDay: (tripId: string, dayNumber: number, instruction?: string) =>
    request<{ trip: TripPlan }>(`/api/v1/trips/${tripId}/regenerate-day`, {
      method: 'POST',
      body: JSON.stringify({ dayNumber, instruction }),
    }),
  getTrips: () => request<{ trips: TripPlan[] }>('/api/v1/trips'),
  getSharedTrip: (code: string) => request<{ trip: TripPlan }>(`/api/v1/trips/share/${code}`),
  saveTrip: (trip: TripPlan) =>
    request<{ trip: TripPlan }>(`/api/v1/trips/${trip.id}`, {
      method: 'PUT',
      body: JSON.stringify(trip),
    }),

  // MP Mitra Chat
  chatMitra: (message: string, history: Pick<ChatMessage, 'role' | 'content'>[], language: string) =>
    request<{ reply: string; citations: { placeId: string; name: string; district: string }[] }>('/api/v1/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, language }),
    }),

  // Culture, Safety, Bookings & Admin
  getCulture: () =>
    request<{ events: CulturalEvent[]; food: FoodItem[]; handicrafts: HandicraftItem[] }>('/api/v1/culture'),
  getSafety: (lat?: number, lng?: number) => {
    const qs = lat !== undefined && lng !== undefined ? `?lat=${lat}&lng=${lng}` : '';
    return request<{ services: (EmergencyService & { distanceKm?: number })[]; incidents: IncidentReport[] }>(
      `/api/v1/safety/services${qs}`
    );
  },
  reportIncident: (body: { reporterName: string; category: IncidentReport['category']; locationText: string; description: string }) =>
    request<{ incident: IncidentReport }>('/api/v1/safety/incidents', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getExperiences: () => request<{ listings: ExperienceListing[] }>('/api/v1/experiences'),
  getBookings: () => request<{ bookings: BookingRecord[] }>('/api/v1/bookings'),
  createBooking: (body: {
    listingId: string;
    checkInDate: string;
    guests: number;
    nightsOrUnits: number;
    guestName: string;
    guestEmail: string;
  }) =>
    request<{ booking: BookingRecord; updatedSlots: number }>('/api/v1/bookings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  cancelBooking: (id: string) =>
    request<{ booking: BookingRecord }>(`/api/v1/bookings/${id}/cancel`, { method: 'PATCH' }),
  subscribeNewsletter: (email: string) =>
    request<{ subscribed: boolean }>('/api/v1/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  getAdminOverview: () =>
    request<{
      stats: Record<string, number>;
      incidents: IncidentReport[];
      recentBookings: BookingRecord[];
    }>('/api/v1/admin/overview'),
  updateIncidentStatus: (id: string, status: IncidentReport['status']) =>
    request<{ incident: IncidentReport }>(`/api/v1/admin/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

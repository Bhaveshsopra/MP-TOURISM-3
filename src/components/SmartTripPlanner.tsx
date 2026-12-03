import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Copy,
  Download,
  Lock,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { DESTINATIONS, DESTINATION_CATEGORIES, STARTING_CITIES } from '../data/destinations';
import { api } from '../lib/api';
import type { Destination, LanguageCode, TripPlan } from '../types/mp';

interface Props {
  language: LanguageCode;
  prefillDestination: Destination | null;
  activeTrip: TripPlan | null;
  onTripChange: (trip: TripPlan) => void;
  onViewTripOnMap: (trip: TripPlan) => void;
  onSelectPlace: (placeId: string) => void;
}

const TRAVEL_STYLES = [
  'Heritage & Slow Travel',
  'Family Comfort',
  'Wildlife & Nature',
  'Spiritual Circuit',
  'Luxury Retreat',
  'Budget Backpacker',
  'Romantic Getaway',
  'Photography & Architecture',
  'Food Exploration',
  'Senior-Friendly',
];

const REGIONS_CIRCUITS = [
  'Malwa Spiritual & Heritage (Ujjain · Omkareshwar · Maheshwar · Mandu)',
  'Bundelkhand Royal Trail (Orchha · Khajuraho · Panna)',
  'Tiger Reserves & Narmada Gorge (Jabalpur · Bhedaghat · Kanha · Bandhavgarh)',
  'Central UNESCO & Satpura Hills (Bhopal · Sanchi · Bhimbetka · Pachmarhi)',
  'Gwalior-Chambal Architecture (Gwalior · Morena · Datia · Shivpuri)',
  'Complete Madhya Pradesh Custom Route',
];

export function SmartTripPlanner({
  language,
  prefillDestination,
  activeTrip,
  onTripChange,
  onViewTripOnMap,
  onSelectPlace,
}: Props) {
  const [startingCity, setStartingCity] = useState('Bhopal');
  const [regionFocus, setRegionFocus] = useState(REGIONS_CIRCUITS[0]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [daysCount, setDaysCount] = useState(5);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(1);
  const [totalBudgetInr, setTotalBudgetInr] = useState(25000);
  const [travelStyle, setTravelStyle] = useState('Family Comfort');
  const [interests, setInterests] = useState<string[]>(['Spiritual', 'Heritage', 'Food']);
  const [accommodationPref, setAccommodationPref] = useState('Comfortable 3-Star / Heritage Mid-range');
  const [transportPref, setTransportPref] = useState('Private AC Sedan / SUV');
  const [mealPref, setMealPref] = useState('Authentic Vegetarian Malwa Cuisine');
  const [mustVisit, setMustVisit] = useState('Ujjain, Omkareshwar, Maheshwar');
  const [accessibilityNotes, setAccessibilityNotes] = useState('Relaxed travel schedule with comfortable meal breaks');
  const [customPrompt, setCustomPrompt] = useState('');

  const [generating, setGenerating] = useState(false);
  const [regenDayLoading, setRegenDayLoading] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Add stop selector state
  const [addingToDay, setAddingToDay] = useState<number | null>(null);
  const [addPlaceId, setAddPlaceId] = useState(DESTINATIONS[0].id);

  // Share code loader
  const [shareLookup, setShareLookup] = useState('');

  useEffect(() => {
    if (prefillDestination) {
      setMustVisit(prefillDestination.name);
      setRegionFocus(`${prefillDestination.region} Circuit (${prefillDestination.district})`);
      setInterests((prev) =>
        prev.includes(prefillDestination.category) ? prev : [...prev.slice(0, 2), prefillDestination.category]
      );
    }
  }, [prefillDestination]);

  const toggleInterest = (cat: string) => {
    setInterests((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const applySampleFamilyMalwa = () => {
    setStartingCity('Bhopal');
    setRegionFocus(REGIONS_CIRCUITS[0]);
    setDaysCount(5);
    setAdults(2);
    setChildren(2);
    setTotalBudgetInr(25000);
    setTravelStyle('Family Comfort');
    setInterests(['Spiritual', 'Heritage', 'Food']);
    setAccommodationPref('Comfortable 3-Star / Heritage Mid-range');
    setTransportPref('Private AC Sedan / SUV');
    setMealPref('Authentic Vegetarian Malwa Cuisine');
    setMustVisit('Ujjain, Omkareshwar, Maheshwar');
    setAccessibilityNotes('Relaxed family pacing with no rushed overnight drives');
    setCustomPrompt(
      'I have ₹25,000 for 5 days. Starting from Bhopal with my family. I want to visit Ujjain, Omkareshwar, and Maheshwar with comfortable hotels, authentic vegetarian food, and a relaxed schedule.'
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const { trip } = await api.generateTrip({
        startingCity,
        regionFocus,
        startDate,
        daysCount,
        adults,
        children,
        totalBudgetInr,
        travelStyle,
        interests,
        accommodationPref,
        transportPref,
        mealPref,
        mustVisit,
        accessibilityNotes,
        customPrompt,
        language,
      });
      onTripChange(trip);
      setStatusMsg('AI itinerary generated and saved. You can reorder, lock, add stops, or regenerate any day.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setGenerating(false);
    }
  };

  const persistUpdate = async (updated: TripPlan) => {
    onTripChange(updated);
    setSaving(true);
    try {
      const res = await api.saveTrip(updated);
      onTripChange(res.trip);
      setStatusMsg('Trip updated and budget recalculated.');
    } catch {
      // Keep client edits visible even if network fails temporarily
    } finally {
      setSaving(false);
    }
  };

  const moveStop = (dayIdx: number, stopIdx: number, dir: -1 | 1) => {
    if (!activeTrip) return;
    const days = activeTrip.days.map((d, i) => {
      if (i !== dayIdx) return d;
      const stops = [...d.stops];
      const nextIdx = stopIdx + dir;
      if (nextIdx < 0 || nextIdx >= stops.length) return d;
      const [moved] = stops.splice(stopIdx, 1);
      stops.splice(nextIdx, 0, moved);
      return { ...d, stops };
    });
    persistUpdate({ ...activeTrip, days });
  };

  const toggleLockStop = (dayIdx: number, stopId: string) => {
    if (!activeTrip) return;
    const days = activeTrip.days.map((d, i) =>
      i !== dayIdx
        ? d
        : { ...d, stops: d.stops.map((s) => (s.id === stopId ? { ...s, locked: !s.locked } : s)) }
    );
    persistUpdate({ ...activeTrip, days });
  };

  const removeStop = (dayIdx: number, stopId: string) => {
    if (!activeTrip) return;
    const days = activeTrip.days.map((d, i) =>
      i !== dayIdx ? d : { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
    );
    persistUpdate({ ...activeTrip, days });
  };

  const handleAddStop = (dayIdx: number) => {
    if (!activeTrip) return;
    const dest = DESTINATIONS.find((d) => d.id === addPlaceId);
    if (!dest) return;
    const newStop = {
      id: `stop_custom_${Date.now()}`,
      timeSlot: 'Afternoon' as const,
      timeRange: '03:00 PM – 05:30 PM',
      placeId: dest.id,
      placeName: dest.name,
      district: dest.district,
      description: dest.shortSummary,
      durationHours: dest.visitDurationHours,
      distanceFromPrevKm: 0,
      travelTimeMins: 30,
      estimatedCostInr: Math.round(dest.estimatedDailyCostInr * 0.25),
      category: dest.category,
      lat: dest.lat,
      lng: dest.lng,
      locked: true,
    };
    const days = activeTrip.days.map((d, i) =>
      i !== dayIdx ? d : { ...d, stops: [...d.stops, newStop] }
    );
    setAddingToDay(null);
    persistUpdate({ ...activeTrip, days });
  };

  const handleRegenerateDay = async (dayNumber: number) => {
    if (!activeTrip) return;
    setRegenDayLoading(dayNumber);
    setErrorMsg('');
    try {
      const { trip } = await api.regenerateDay(activeTrip.id, dayNumber);
      onTripChange(trip);
      setStatusMsg(`Day ${dayNumber} refreshed while preserving locked stops.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not regenerate day.');
    } finally {
      setRegenDayLoading(null);
    }
  };

  const toggleChecklist = (index: number) => {
    if (!activeTrip) return;
    const packingChecklist = activeTrip.packingChecklist.map((p, idx) =>
      idx === index ? { ...p, checked: !p.checked } : p
    );
    persistUpdate({ ...activeTrip, packingChecklist });
  };

  const handleExportIcs = () => {
    if (!activeTrip) return;
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MP Explore//Smart Trip Planner//EN',
    ];
    const baseDate = new Date(activeTrip.startDate || Date.now());
    activeTrip.days.forEach((day, idx) => {
      const d = new Date(baseDate.getTime() + idx * 86400000);
      const dt = d.toISOString().slice(0, 10).replace(/-/g, '');
      const summary = `MP Explore Day ${day.dayNumber}: ${day.title}`;
      const desc = day.stops.map((s) => `${s.timeRange} - ${s.placeName} (${s.district})`).join('\\n');
      lines.push(
        'BEGIN:VEVENT',
        `DTSTART;VALUE=DATE:${dt}`,
        `DTEND;VALUE=DATE:${dt}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${desc}`,
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTrip.shareCode}-mp-explore-itinerary.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadShared = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareLookup.trim()) return;
    setErrorMsg('');
    try {
      const { trip } = await api.getSharedTrip(shareLookup.trim());
      onTripChange(trip);
      setStatusMsg(`Loaded shared itinerary ${trip.shareCode}.`);
      setShareLookup('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Share code not found.');
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      <div className="flex flex-col gap-4 border-b border-[#252B28]/10 pb-6 dark:border-[#FAF7F0]/10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#123C32] dark:text-[#E9A23B]">
            Grounded AI Itinerary Architecture · Gemini-Powered
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            MP Smart Trip Planner
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#252B28]/75 dark:text-[#F4EFE6]/75">
            Generate geographically logical, budget-conscious Madhya Pradesh journeys grounded in our 100-place database — then edit stops, lock favorites, inspect routes on the atlas, and export.
          </p>
        </div>

        <form onSubmit={handleLoadShared} className="flex items-center gap-2">
          <input
            type="text"
            value={shareLookup}
            onChange={(e) => setShareLookup(e.target.value)}
            placeholder="Open share code (e.g. A1B2C3D4)"
            className="w-52 rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-xs font-mono uppercase dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#252B28]/15 px-3 py-2 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C] whitespace-nowrap"
          >
            Load Code
          </button>
        </form>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: PLANNER FORM */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-2xl border border-[#252B28]/10 bg-white p-6 dark:border-[#FAF7F0]/10 dark:bg-[#12221F] space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Trip Brief</h2>
            <button
              type="button"
              onClick={applySampleFamilyMalwa}
              className="text-xs font-medium text-[#123C32] hover:underline dark:text-[#E9A23B]"
            >
              Load ₹25k Family Malwa Sample
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Starting City</label>
              <select
                value={startingCity}
                onChange={(e) => setStartingCity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              >
                {STARTING_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Preferred Circuit / Region</label>
            <select
              value={regionFocus}
              onChange={(e) => setRegionFocus(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
            >
              {REGIONS_CIRCUITS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Days (1–14)</label>
              <input
                type="number"
                min={1}
                max={14}
                value={daysCount}
                onChange={(e) => setDaysCount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm tabular-nums dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Adults</label>
              <input
                type="number"
                min={1}
                max={20}
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm tabular-nums dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Children</label>
              <input
                type="number"
                min={0}
                max={20}
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm tabular-nums dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">
                Total Budget (INR)
              </label>
              <input
                type="number"
                min={3000}
                step={1000}
                value={totalBudgetInr}
                onChange={(e) => setTotalBudgetInr(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm font-mono tabular-nums dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Travel Style</label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              >
                {TRAVEL_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Interests</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DESTINATION_CATEGORIES.map((cat) => {
                const active = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                        : 'border border-[#252B28]/15 text-[#252B28]/75 hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:text-[#F4EFE6]/75 dark:hover:bg-[#19302C]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Stay Preference</label>
              <select
                value={accommodationPref}
                onChange={(e) => setAccommodationPref(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              >
                <option>Budget Homestays & Guesthouses</option>
                <option>Comfortable 3-Star / Heritage Mid-range</option>
                <option>MPT Resorts & Eco Jungle Lodges</option>
                <option>Luxury Palaces & Boutique Retreats</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Transport</label>
              <select
                value={transportPref}
                onChange={(e) => setTransportPref(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              >
                <option>Private AC Sedan / SUV</option>
                <option>Intercity Train + Local Cab</option>
                <option>Self-Drive Car</option>
                <option>Public Bus & Budget Rail</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">Must-Visit Places</label>
            <input
              type="text"
              value={mustVisit}
              onChange={(e) => setMustVisit(e.target.value)}
              placeholder="e.g. Ujjain, Omkareshwar, Maheshwar"
              className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252B28]/75 dark:text-[#F4EFE6]/75">
              Personal Notes, Meal or Senior-Friendly Needs
            </label>
            <textarea
              rows={3}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Describe pacing, vegetarian food, photography sunrise stops, or accessibility needs..."
              className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-[#BD684B]/30 bg-[#BD684B]/10 p-3 text-xs text-[#BD684B] dark:text-[#F0B66B]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#123C32] px-5 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#0D2928] disabled:opacity-60 dark:bg-[#E9A23B] dark:text-[#0D2928]"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? 'Crafting Route-Aware Itinerary…' : 'Generate AI Itinerary'}
          </button>
        </form>

        {/* RIGHT COLUMN: EDITABLE ITINERARY & BUDGET INTELLIGENCE */}
        <div className="lg:col-span-7 space-y-6">
          {!activeTrip ? (
            <div className="rounded-2xl border border-dashed border-[#252B28]/20 bg-[#EDE5D8]/35 p-12 text-center dark:border-[#FAF7F0]/20 dark:bg-[#12221F]/60 space-y-4">
              <Calendar className="mx-auto h-10 w-10 text-[#123C32]/60 dark:text-[#E9A23B]" />
              <h2 className="font-display text-2xl font-semibold">Your Custom Madhya Pradesh Plan Appears Here</h2>
              <p className="mx-auto max-w-md text-sm text-[#252B28]/70 dark:text-[#F4EFE6]/70">
                Complete the brief on the left — or click "Load ₹25k Family Malwa Sample" — to create an editable day-wise route with road distances, stays, and INR budget tracking.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Itinerary Header & Export Actions */}
              <div className="rounded-2xl border border-[#252B28]/10 bg-white p-6 dark:border-[#FAF7F0]/10 dark:bg-[#12221F] space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                      From {activeTrip.startingCity} · {activeTrip.days.length} Days · {activeTrip.adults} Adults
                      {activeTrip.children > 0 ? `, ${activeTrip.children} Children` : ''} · Share Code{' '}
                      <span className="font-mono font-semibold text-[#123C32] dark:text-[#E9A23B]">
                        {activeTrip.shareCode}
                      </span>
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold">{activeTrip.title}</h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => onViewTripOnMap(activeTrip)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#123C32] px-3 py-2 text-xs font-medium text-[#FAF7F0] hover:bg-[#0D2928] dark:bg-[#E9A23B] dark:text-[#0D2928] whitespace-nowrap"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Route Map
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(activeTrip.shareCode);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B28]/15 px-3 py-2 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C] whitespace-nowrap"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCode ? 'Copied Code' : 'Share Code'}
                    </button>
                    <button
                      onClick={handleExportIcs}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B28]/15 px-3 py-2 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C] whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .ICS
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B28]/15 px-3 py-2 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C] whitespace-nowrap"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print / PDF
                    </button>
                  </div>
                </div>

                {statusMsg && (
                  <p className="text-xs text-[#123C32] dark:text-[#E9A23B] flex items-center gap-1.5">
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving changes…' : statusMsg}
                  </p>
                )}

                {/* Budget Intelligence Strip */}
                <div className="grid grid-cols-2 gap-3 border-t border-[#252B28]/10 pt-4 dark:border-[#FAF7F0]/10 sm:grid-cols-4">
                  <div>
                    <p className="text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">Estimated Total</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                      ₹{activeTrip.budgetSummary.totalEstimatedInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">Per Person</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                      ₹{activeTrip.budgetSummary.perPersonInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">Stay + Food</p>
                    <p className="mt-0.5 font-mono text-sm font-medium tabular-nums">
                      ₹{(activeTrip.budgetSummary.accommodationInr + activeTrip.budgetSummary.foodInr).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">vs Target Budget</p>
                    <p
                      className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                        activeTrip.budgetSummary.remainingBudgetInr >= 0
                          ? 'text-[#123C32] dark:text-[#9BAE9A]'
                          : 'text-[#BD684B]'
                      }`}
                    >
                      {activeTrip.budgetSummary.remainingBudgetInr >= 0
                        ? `₹${activeTrip.budgetSummary.remainingBudgetInr.toLocaleString('en-IN')} under`
                        : `₹${Math.abs(activeTrip.budgetSummary.remainingBudgetInr).toLocaleString('en-IN')} over`}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                  {activeTrip.budgetSummary.disclaimer}
                </p>
              </div>

              {/* Day-by-Day Cards */}
              {activeTrip.days.map((day, dIdx) => (
                <div
                  key={day.dayNumber}
                  className="rounded-2xl border border-[#252B28]/10 bg-white p-6 dark:border-[#FAF7F0]/10 dark:bg-[#12221F] space-y-4"
                >
                  <div className="flex flex-col gap-2 border-b border-[#252B28]/10 pb-4 dark:border-[#FAF7F0]/10 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#BD684B] dark:text-[#E9A23B]">
                        Day {day.dayNumber} · {day.theme}
                      </p>
                      <h3 className="font-display text-xl font-semibold">{day.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setAddingToDay(addingToDay === dIdx ? null : dIdx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#252B28]/15 px-2.5 py-1.5 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Stop
                      </button>
                      <button
                        onClick={() => handleRegenerateDay(day.dayNumber)}
                        disabled={regenDayLoading === day.dayNumber}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#252B28]/15 px-2.5 py-1.5 text-xs font-medium hover:bg-[#EDE5D8] disabled:opacity-50 dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C]"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${regenDayLoading === day.dayNumber ? 'animate-spin' : ''}`} />
                        {regenDayLoading === day.dayNumber ? 'Refreshing…' : 'AI Refresh Day'}
                      </button>
                    </div>
                  </div>

                  {addingToDay === dIdx && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#252B28]/10 bg-[#EDE5D8]/50 p-3 dark:border-[#FAF7F0]/10 dark:bg-[#0D1C1A]">
                      <select
                        value={addPlaceId}
                        onChange={(e) => setAddPlaceId(e.target.value)}
                        className="flex-1 min-w-[200px] rounded-md border border-[#252B28]/15 bg-white px-2.5 py-1.5 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
                      >
                        {DESTINATIONS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.district})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAddStop(dIdx)}
                        className="rounded-md bg-[#123C32] px-3 py-1.5 text-xs font-medium text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]"
                      >
                        Confirm Add
                      </button>
                    </div>
                  )}

                  <div className="divide-y divide-[#252B28]/10 dark:divide-[#FAF7F0]/10">
                    {day.stops.map((stop, sIdx) => (
                      <div key={stop.id} className="py-3.5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60 tabular-nums">
                            <span className="font-semibold text-[#123C32] dark:text-[#E9A23B]">{stop.timeSlot}</span>
                            <span aria-hidden="true">·</span>
                            <span>{stop.timeRange}</span>
                            {stop.distanceFromPrevKm > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>~{stop.distanceFromPrevKm} km road ({stop.travelTimeMins} min)</span>
                              </>
                            )}
                          </div>
                          {stop.placeId ? (
                            <button
                              onClick={() => onSelectPlace(stop.placeId!)}
                              className="font-display text-base font-semibold text-left hover:text-[#123C32] hover:underline dark:hover:text-[#E9A23B]"
                            >
                              {stop.placeName}
                            </button>
                          ) : (
                            <p className="font-display text-base font-semibold">{stop.placeName}</p>
                          )}
                          <p className="text-xs leading-relaxed text-[#252B28]/75 dark:text-[#F4EFE6]/75">
                            {stop.description}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                            {stop.district} · Est. activity ₹{stop.estimatedCostInr.toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => moveStop(dIdx, sIdx, -1)}
                            disabled={sIdx === 0}
                            aria-label="Move stop earlier"
                            className="rounded p-1.5 hover:bg-[#EDE5D8] disabled:opacity-30 dark:hover:bg-[#19302C]"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => moveStop(dIdx, sIdx, 1)}
                            disabled={sIdx === day.stops.length - 1}
                            aria-label="Move stop later"
                            className="rounded p-1.5 hover:bg-[#EDE5D8] disabled:opacity-30 dark:hover:bg-[#19302C]"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => toggleLockStop(dIdx, stop.id)}
                            aria-label={stop.locked ? 'Unlock stop' : 'Lock stop against AI regeneration'}
                            title={stop.locked ? 'Locked (AI will preserve)' : 'Lock stop'}
                            className={`rounded p-1.5 ${
                              stop.locked
                                ? 'text-[#E9A23B] bg-[#E9A23B]/15'
                                : 'text-[#252B28]/55 hover:bg-[#EDE5D8] dark:text-[#F4EFE6]/55 dark:hover:bg-[#19302C]'
                            }`}
                          >
                            {stop.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            onClick={() => removeStop(dIdx, stop.id)}
                            aria-label="Remove stop"
                            className="rounded p-1.5 text-[#BD684B] hover:bg-[#BD684B]/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-3 border-t border-[#252B28]/10 pt-3 text-xs text-[#252B28]/75 dark:border-[#FAF7F0]/10 dark:text-[#F4EFE6]/75 sm:grid-cols-2">
                    <p>
                      <span className="font-semibold text-[#252B28] dark:text-[#FAF7F0]">Dining:</span> {day.suggestedRestaurant}
                    </p>
                    <p>
                      <span className="font-semibold text-[#252B28] dark:text-[#FAF7F0]">Stay Area:</span> {day.suggestedStay}
                    </p>
                    <p className="sm:col-span-2">
                      <span className="font-semibold text-[#252B28] dark:text-[#FAF7F0]">Note & Safety:</span> {day.practicalNotes} {day.safetyNote}
                    </p>
                  </div>
                </div>
              ))}

              {/* Packing Checklist */}
              {activeTrip.packingChecklist.length > 0 && (
                <div className="rounded-2xl border border-[#252B28]/10 bg-[#EDE5D8]/45 p-6 dark:border-[#FAF7F0]/10 dark:bg-[#12221F]">
                  <h3 className="font-display text-lg font-semibold">Packing & Readiness Checklist</h3>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {activeTrip.packingChecklist.map((entry, idx) => (
                      <label key={idx} className="flex items-start gap-2.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={entry.checked}
                          onChange={() => toggleChecklist(idx)}
                          className="mt-0.5 rounded accent-[#123C32]"
                        />
                        <span className={entry.checked ? 'line-through opacity-55' : ''}>{entry.item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

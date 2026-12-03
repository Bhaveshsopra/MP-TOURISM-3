import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Compass,
  Globe,
  MapPin,
  Moon,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import {
  DESTINATIONS,
  DESTINATION_CATEGORIES,
  HERO_IMAGE,
  MP_REGIONS,
} from '../data/destinations';
import { SUPPORTED_LANGUAGES, type UIStrings } from '../i18n/translations';
import { api } from '../lib/api';
import type {
  BudgetTier,
  Destination,
  DestinationCategory,
  LanguageCode,
  UserProfile,
} from '../types/mp';
import { DestinationArtwork } from './DestinationArtwork';

interface Props {
  t: UIStrings;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  user: UserProfile | null;
  onSelectPlace: (placeId: string) => void;
  onToggleWishlist: (placeId: string) => void;
  onGoToPlanner: (prefillDestination?: Destination) => void;
  onGoToMap: () => void;
  onRequireAuth: () => void;
}

export function HomeAndExplore({
  t,
  language,
  onChangeLanguage,
  darkMode,
  onToggleDarkMode,
  user,
  onSelectPlace,
  onToggleWishlist,
  onGoToPlanner,
  onGoToMap,
  onRequireAuth,
}: Props) {
  const [heroQuery, setHeroQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Explore catalog filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedRegion, setSelectedRegion] = useState<string>('All Regions');
  const [selectedBudget, setSelectedBudget] = useState<string>('All');
  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [unescoOnly, setUnescoOnly] = useState(false);
  const [sortBy, setSortBy] = useState('rating');
  const [page, setPage] = useState(1);

  const [catalogItems, setCatalogItems] = useState<(Destination & { distanceKm?: number })[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(DESTINATIONS.length);
  const [totalPages, setTotalPages] = useState(1);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Hybrid ML Recommendations + Onboarding Preference Quiz
  const [quizInterests, setQuizInterests] = useState<DestinationCategory[]>(
    user?.preferences?.interests ?? ['Heritage', 'Wildlife']
  );
  const [quizBudget, setQuizBudget] = useState<BudgetTier>(user?.preferences?.budgetTier ?? 'Moderate');
  const [quizSeason, setQuizSeason] = useState<string>(user?.preferences?.preferredSeason ?? 'Winter');
  const [recommendations, setRecommendations] = useState<
    { destination: Destination; score: number; reason: string }[]
  >([]);
  const [recMode, setRecMode] = useState<string>('hybrid-personalized');

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  // Autocomplete suggestions over the 100-place database
  const heroSuggestions = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return DESTINATIONS.slice(0, 5);
    return DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.nameHi.includes(q) ||
        d.district.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [heroQuery]);

  // Fetch filtered destinations from backend API
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    api
      .getDestinations({
        q: searchQuery,
        category: selectedCategory,
        region: selectedRegion,
        budget: selectedBudget,
        season: selectedSeason,
        hidden: hiddenOnly,
        unesco: unescoOnly,
        sort: sortBy,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setCatalogItems(res.items);
        setCatalogTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setCatalogItems(DESTINATIONS.slice(0, 12));
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, selectedRegion, selectedBudget, selectedSeason, hiddenOnly, unescoOnly, sortBy, page]);

  // Fetch ML Recommendations whenever quiz preferences or user wishlist change
  useEffect(() => {
    let active = true;
    api
      .getRecommendations({
        interests: quizInterests,
        budgetTier: quizBudget,
        season: quizSeason,
        limit: 6,
      })
      .then((res) => {
        if (!active) return;
        setRecommendations(res.items);
        setRecMode(res.mode);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [quizInterests, quizBudget, quizSeason, user?.wishlist.length]);

  const flagshipSix = useMemo(() => DESTINATIONS.slice(0, 6), []);
  const hiddenGems = useMemo(() => DESTINATIONS.filter((d) => d.isHiddenGem).slice(0, 4), []);

  const toggleQuizInterest = (cat: DestinationCategory) => {
    setQuizInterests((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(heroQuery);
    setPage(1);
    setShowSuggestions(false);
    document.getElementById('explore-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg('');
    try {
      await api.subscribeNewsletter(newsletterEmail);
      setNewsletterEmail('');
      setNewsletterMsg('Subscribed to seasonal Madhya Pradesh dispatches.');
    } catch (err) {
      setNewsletterMsg(err instanceof Error ? err.message : 'Please enter a valid email.');
    }
  };

  return (
    <div className="space-y-20 pb-16">
      {/* 1. CINEMATIC FULL-SCREEN HERO */}
      <section className="relative min-h-[82vh] w-full overflow-hidden flex items-end pb-14 pt-28">
        <img
          src={HERO_IMAGE}
          alt="Sunrise reflections of Orchha Royal Chhatris along the Betwa River in Madhya Pradesh"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2928] via-[#0D2928]/55 to-[#0D2928]/25" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-medium tracking-widest text-[#E9A23B]">
              {t.hero.kicker}
            </p>
            <h1
              className="font-display font-semibold tracking-tight text-[#FAF7F0] leading-[1.08]"
              style={{ fontSize: 'clamp(2.4rem, 4.8vw, 4.25rem)', textWrap: 'balance' }}
            >
              {t.hero.headline}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#FAF7F0]/88 sm:text-lg">
              {t.hero.subheading}
            </p>

            {/* Glassmorphism Destination Search Box */}
            <form onSubmit={handleHeroSearchSubmit} className="relative max-w-2xl pt-2">
              <div className="flex items-center rounded-xl border border-[#FAF7F0]/25 bg-[#0D2928]/65 p-1.5 backdrop-blur-md shadow-xl">
                <Search className="ml-3 h-5 w-5 shrink-0 text-[#E9A23B]" />
                <input
                  type="text"
                  value={heroQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  aria-label="Search Madhya Pradesh destinations"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FAF7F0] placeholder-[#FAF7F0]/65 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#E9A23B] px-5 py-2.5 text-xs font-semibold text-[#0D2928] transition-colors hover:bg-[#f1b14f] whitespace-nowrap shrink-0"
                >
                  {t.actions.search}
                </button>
              </div>

              {showSuggestions && heroSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-xl border border-[#252B28]/15 bg-[#FAF7F0] text-[#252B28] shadow-2xl dark:border-[#FAF7F0]/15 dark:bg-[#101F1D] dark:text-[#F4EFE6]">
                  {heroSuggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={() => onSelectPlace(item.id)}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-[#EDE5D8] dark:hover:bg-[#19302C]"
                    >
                      <span>
                        <span className="font-medium">{language === 'hi' ? item.nameHi : item.name}</span>
                        <span className="ml-2 text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                          {item.district} · {item.category}
                        </span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#123C32] dark:text-[#E9A23B]" />
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => document.getElementById('explore-catalog')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAF7F0] px-6 py-3 text-sm font-semibold text-[#123C32] transition-colors hover:bg-[#EDE5D8] whitespace-nowrap"
              >
                {t.hero.ctaExplore}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => onGoToPlanner()}
                className="inline-flex items-center gap-2 rounded-lg border border-[#FAF7F0]/35 bg-[#0D2928]/45 px-6 py-3 text-sm font-medium text-[#FAF7F0] backdrop-blur-sm transition-colors hover:bg-[#0D2928]/80 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-[#E9A23B]" />
                {t.hero.ctaPlan}
              </button>
            </div>
          </div>

          {/* Grounded Regional Fact Strip + Language / Theme Utility Row */}
          <div className="mt-12 flex flex-col gap-4 border-t border-[#FAF7F0]/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#FAF7F0]/80 tabular-nums">
              <span>100 Curated MP Destinations</span>
              <span aria-hidden="true">·</span>
              <span>3 UNESCO World Heritage Sites</span>
              <span aria-hidden="true">·</span>
              <span>7 Tiger Reserves</span>
              <span aria-hidden="true">·</span>
              <span>8 Indian Languages</span>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-[#FAF7F0]/85">
                <Globe className="h-3.5 w-3.5 text-[#E9A23B]" />
                <select
                  aria-label="Select display language"
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="rounded-md border border-[#FAF7F0]/25 bg-[#0D2928]/70 px-2.5 py-1 text-xs text-[#FAF7F0] focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel} ({l.label})
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Switch to warm ivory light theme' : 'Switch to dark forest theme'}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#FAF7F0]/25 bg-[#0D2928]/70 px-2.5 py-1 text-xs text-[#FAF7F0] transition-colors hover:bg-[#0D2928] whitespace-nowrap"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5 text-[#E9A23B]" /> : <Moon className="h-3.5 w-3.5 text-[#E9A23B]" />}
                {darkMode ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {t.fallbackNotice && (
        <div className="mx-auto max-w-7xl px-6 -mt-12">
          <p className="rounded-lg border border-[#252B28]/10 bg-[#EDE5D8]/60 px-4 py-2 text-xs text-[#252B28]/75 dark:border-[#FAF7F0]/10 dark:bg-[#132320] dark:text-[#F4EFE6]/75">
            {t.fallbackNotice}
          </p>
        </div>
      )}

      {/* 2. MOST LOVED FLAGSHIP DESTINATIONS (ASYMMETRIC EDITORIAL BENTO) */}
      <section className="mx-auto max-w-7xl px-6 space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#BD684B] dark:text-[#E9A23B]">Signature Circuits</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.sections.lovedTitle}
            </h2>
          </div>
          <button
            onClick={onGoToMap}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#123C32] hover:underline dark:text-[#E9A23B] whitespace-nowrap"
          >
            <MapPin className="h-4 w-4" />
            View All 100 Places on Interactive Atlas
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {flagshipSix.map((dest, index) => {
            const spanClass = index === 0 || index === 5 ? 'md:col-span-7' : 'md:col-span-5';
            const isSaved = Boolean(user?.wishlist.includes(dest.id));
            return (
              <article
                key={dest.id}
                className={`group relative overflow-hidden rounded-2xl border border-[#252B28]/10 bg-white transition-transform duration-200 hover:-translate-y-0.5 dark:border-[#FAF7F0]/10 dark:bg-[#12221F] ${spanClass}`}
              >
                <button
                  onClick={() => onSelectPlace(dest.id)}
                  className="block w-full text-left focus-visible:outline-none"
                >
                  <DestinationArtwork destination={dest} aspectClass="aspect-[16/10]" />
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                      <span>
                        {dest.category} · {dest.district} · {dest.bestTimeToVisit}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#252B28] dark:text-[#FAF7F0] tabular-nums shrink-0">
                        <Star className="h-3.5 w-3.5 fill-[#E9A23B] text-[#E9A23B]" />
                        {dest.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight group-hover:text-[#123C32] dark:group-hover:text-[#E9A23B] transition-colors">
                      {language === 'hi' ? dest.nameHi : dest.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#252B28]/75 dark:text-[#F4EFE6]/75 line-clamp-2">
                      {language === 'hi' ? dest.shortSummaryHi : dest.shortSummary}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => (user ? onToggleWishlist(dest.id) : onRequireAuth())}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                    isSaved
                      ? 'bg-[#E9A23B] text-[#0D2928]'
                      : 'bg-[#0D2928]/60 text-[#FAF7F0] hover:bg-[#0D2928]/85'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. HYBRID ML PERSONALIZED RECOMMENDATIONS + INTERACTIVE TASTE QUIZ */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="rounded-2xl border border-[#252B28]/10 bg-[#EDE5D8]/55 p-6 sm:p-10 dark:border-[#FAF7F0]/10 dark:bg-[#11221F] space-y-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#123C32] dark:text-[#E9A23B]">
                Hybrid Recommendation Engine · {recMode === 'hybrid-personalized' ? 'TF-IDF + Collaborative Signals' : 'Curated Popularity'}
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">
                {t.sections.recommendedTitle}
              </h2>
              <p className="mt-2 text-sm text-[#252B28]/75 dark:text-[#F4EFE6]/75">
                Tune your travel interests, budget comfort, and season to dynamically rank destinations across Madhya Pradesh using our real content-and-interaction engine.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Preferred budget tier"
                value={quizBudget}
                onChange={(e) => setQuizBudget(e.target.value as BudgetTier)}
                className="rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-xs font-medium dark:border-[#FAF7F0]/15 dark:bg-[#0B1715]"
              >
                <option value="Budget">Budget Comfort</option>
                <option value="Moderate">Moderate</option>
                <option value="Premium">Premium</option>
                <option value="Luxury">Luxury</option>
              </select>
              <select
                aria-label="Preferred season"
                value={quizSeason}
                onChange={(e) => setQuizSeason(e.target.value)}
                className="rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] px-3 py-2 text-xs font-medium dark:border-[#FAF7F0]/15 dark:bg-[#0B1715]"
              >
                <option value="Winter">Winter (Oct–Mar)</option>
                <option value="Monsoon">Monsoon (Jul–Sep)</option>
                <option value="Summer">Summer (Apr–Jun)</option>
              </select>
            </div>
          </div>

          {/* Interactive Interest Selector Buttons */}
          <div className="flex flex-wrap gap-2">
            {DESTINATION_CATEGORIES.map((cat) => {
              const active = quizInterests.includes(cat);
              return (
                <button
                  key={cat}
                  onClick={() => toggleQuizInterest(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                      : 'border border-[#252B28]/15 bg-[#FAF7F0]/80 text-[#252B28] hover:bg-white dark:border-[#FAF7F0]/15 dark:bg-[#0B1715]/60 dark:text-[#F4EFE6]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map(({ destination: rec, reason }) => (
              <div
                key={rec.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#252B28]/10 bg-[#FAF7F0] dark:border-[#FAF7F0]/10 dark:bg-[#0D1C1A]"
              >
                <button onClick={() => onSelectPlace(rec.id)} className="text-left flex-1 flex flex-col">
                  <DestinationArtwork destination={rec} aspectClass="aspect-[16/10]" />
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[11px] font-medium text-[#123C32] dark:text-[#E9A23B]">{reason}</p>
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug">
                      {language === 'hi' ? rec.nameHi : rec.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                      {rec.district} · {rec.region} · ₹{rec.estimatedDailyCostInr.toLocaleString('en-IN')}/day est.
                    </p>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. COMPLETE 100-DESTINATION DISCOVERY CATALOG WITH ADVANCED FILTERS */}
      <section id="explore-catalog" className="mx-auto max-w-7xl px-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#BD684B] dark:text-[#E9A23B]">Complete Directory</p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">
              {t.sections.experiencesTitle}
            </h2>
          </div>
          <p className="text-sm text-[#252B28]/70 dark:text-[#F4EFE6]/70 tabular-nums">
            Showing {catalogItems.length} of {catalogTotal} destinations
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#252B28]/10 pb-4 dark:border-[#FAF7F0]/10">
          <button
            onClick={() => {
              setSelectedCategory('All');
              setPage(1);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                : 'text-[#252B28]/75 hover:bg-[#EDE5D8] dark:text-[#F4EFE6]/75 dark:hover:bg-[#19302C]'
            }`}
          >
            {t.actions.filterAll}
          </button>
          {DESTINATION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                  : 'text-[#252B28]/75 hover:bg-[#EDE5D8] dark:text-[#F4EFE6]/75 dark:hover:bg-[#19302C]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="grid gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#252B28]/50 dark:text-[#F4EFE6]/50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by place, district, or keyword..."
              className="w-full rounded-lg border border-[#252B28]/15 bg-white py-2 pl-9 pr-3 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
            />
          </div>

          <select
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => {
              setSelectedRegion(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
          >
            {MP_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by budget"
            value={selectedBudget}
            onChange={(e) => {
              setSelectedBudget(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
          >
            <option value="All">All Budgets</option>
            <option value="Budget">Budget</option>
            <option value="Moderate">Moderate</option>
            <option value="Premium">Premium</option>
          </select>

          <select
            aria-label="Filter by season"
            value={selectedSeason}
            onChange={(e) => {
              setSelectedSeason(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
          >
            <option value="All">All Seasons</option>
            <option value="Winter">Winter</option>
            <option value="Monsoon">Monsoon</option>
            <option value="Summer">Summer</option>
          </select>

          <select
            aria-label="Sort destinations"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#12221F]"
          >
            <option value="rating">Top Rated</option>
            <option value="reviews">Most Reviewed</option>
            <option value="budget-low">Budget: Low to High</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hiddenOnly}
              onChange={(e) => {
                setHiddenOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded accent-[#123C32]"
            />
            Hidden Gems Only
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={unescoOnly}
              onChange={(e) => {
                setUnescoOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded accent-[#123C32]"
            />
            UNESCO World Heritage Only
          </label>
          {(searchQuery || selectedCategory !== 'All' || selectedRegion !== 'All Regions' || selectedBudget !== 'All' || selectedSeason !== 'All' || hiddenOnly || unescoOnly) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedRegion('All Regions');
                setSelectedBudget('All');
                setSelectedSeason('All');
                setHiddenOnly(false);
                setUnescoOnly(false);
                setPage(1);
              }}
              className="inline-flex items-center gap-1 text-[#BD684B] hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>

        {/* Grid */}
        {catalogLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-xl border border-[#252B28]/10 bg-[#EDE5D8]/60 dark:border-[#FAF7F0]/10 dark:bg-[#132320]"
              />
            ))}
          </div>
        ) : catalogItems.length === 0 ? (
          <div className="rounded-xl border border-[#252B28]/10 bg-white/60 p-10 text-center dark:border-[#FAF7F0]/10 dark:bg-[#12221F]">
            <Compass className="mx-auto h-8 w-8 text-[#123C32]/50 dark:text-[#E9A23B]/60" />
            <p className="mt-3 font-display text-lg font-semibold">No matching Madhya Pradesh places found</p>
            <p className="mt-1 text-sm text-[#252B28]/65 dark:text-[#F4EFE6]/65">
              Try broadening your region, budget, or season filters to discover all 100 destinations.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalogItems.map((dest) => {
              const isSaved = Boolean(user?.wishlist.includes(dest.id));
              return (
                <article
                  key={dest.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-[#252B28]/10 bg-white transition-transform duration-200 hover:-translate-y-0.5 dark:border-[#FAF7F0]/10 dark:bg-[#12221F]"
                >
                  <button
                    onClick={() => onSelectPlace(dest.id)}
                    className="flex flex-1 flex-col text-left"
                  >
                    <DestinationArtwork destination={dest} aspectClass="aspect-[4/3]" />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                        <span className="truncate">
                          {dest.category} · {dest.district}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#252B28] dark:text-[#FAF7F0] tabular-nums shrink-0">
                          <Star className="h-3.5 w-3.5 fill-[#E9A23B] text-[#E9A23B]" />
                          {dest.rating.toFixed(1)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug group-hover:text-[#123C32] dark:group-hover:text-[#E9A23B]">
                        {language === 'hi' ? dest.nameHi : dest.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#252B28]/70 dark:text-[#F4EFE6]/70 line-clamp-2">
                        {language === 'hi' ? dest.shortSummaryHi : dest.shortSummary}
                      </p>
                      <div className="mt-auto pt-3 flex items-center justify-between text-xs text-[#252B28]/65 dark:text-[#F4EFE6]/65 tabular-nums">
                        <span>{dest.bestTimeToVisit}</span>
                        <span className="font-mono">₹{dest.estimatedDailyCostInr.toLocaleString('en-IN')}/day</span>
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => (user ? onToggleWishlist(dest.id) : onRequireAuth())}
                    aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                    className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                      isSaved
                        ? 'bg-[#E9A23B] text-[#0D2928]'
                        : 'bg-[#0D2928]/55 text-[#FAF7F0] hover:bg-[#0D2928]/85'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-[#252B28]/15 px-4 py-2 text-xs font-medium disabled:opacity-40 hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C]"
            >
              Previous
            </button>
            <span className="text-xs text-[#252B28]/70 dark:text-[#F4EFE6]/70 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-[#252B28]/15 px-4 py-2 text-xs font-medium disabled:opacity-40 hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C]"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* 5. HIDDEN GEMS & SUSTAINABLE TOURISM + NEWSLETTER */}
      <section className="mx-auto max-w-7xl px-6 grid gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#252B28]/10 bg-white p-6 sm:p-8 dark:border-[#FAF7F0]/10 dark:bg-[#12221F] flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#123C32] dark:text-[#E9A23B]">Off the Beaten Path</p>
            <h2 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">
              {t.sections.hiddenGemsTitle}
            </h2>
            <p className="mt-2 text-sm text-[#252B28]/75 dark:text-[#F4EFE6]/75">
              Venture beyond headline circuits into restored Gurjara-Pratihara temple valleys, Gond art villages, and quiet Satpura coffee ridges.
            </p>
            <div className="mt-5 divide-y divide-[#252B28]/10 dark:divide-[#FAF7F0]/10">
              {hiddenGems.map((gem) => (
                <button
                  key={gem.id}
                  onClick={() => onSelectPlace(gem.id)}
                  className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-[#123C32] dark:hover:text-[#E9A23B]"
                >
                  <div>
                    <p className="text-sm font-semibold">{language === 'hi' ? gem.nameHi : gem.name}</p>
                    <p className="text-xs text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                      {gem.district} · {gem.category} · {gem.bestTimeToVisit}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#123C32] p-6 sm:p-8 text-[#FAF7F0] flex flex-col justify-between">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#E9A23B]">Responsible Madhya Pradesh</p>
            <h3 className="font-display text-2xl font-semibold leading-snug">
              Travel Lightly Across Forests, Rivers & Artisan Villages
            </h3>
            <p className="text-sm leading-relaxed text-[#FAF7F0]/80">
              Carry reusable bottles inside tiger reserves, support direct GI-certified handloom cooperatives in Chanderi and Maheshwar, and respect silence zones along the Narmada and Betwa.
            </p>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="mt-6 space-y-3 border-t border-[#FAF7F0]/15 pt-5">
            <label htmlFor="mp-newsletter" className="block text-xs font-medium text-[#FAF7F0]/85">
              Seasonal festival dates & offbeat trail dispatches
            </label>
            <div className="flex gap-2">
              <input
                id="mp-newsletter"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#FAF7F0]/25 bg-[#0D2928]/80 px-3.5 py-2.5 text-sm text-[#FAF7F0] placeholder-[#FAF7F0]/50 focus:outline-none focus:border-[#E9A23B]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#E9A23B] px-4 py-2.5 text-xs font-semibold text-[#0D2928] hover:bg-[#f0b04c] whitespace-nowrap shrink-0"
              >
                Subscribe
              </button>
            </div>
            {newsletterMsg && <p className="text-xs text-[#E9A23B]">{newsletterMsg}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Navigation,
  PlusCircle,
  ShieldAlert,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Destination, LanguageCode, ReviewItem, UserProfile } from '../types/mp';
import { DestinationArtwork } from './DestinationArtwork';

interface Props {
  placeId: string | null;
  language: LanguageCode;
  user: UserProfile | null;
  onClose: () => void;
  onSelectPlace: (id: string) => void;
  onToggleWishlist: (placeId: string) => void;
  onCheckInPassport: (placeId: string) => void;
  onPlanPlaceWithAi: (dest: Destination) => void;
  onRequireAuth: () => void;
}

export function DestinationDetailModal({
  placeId,
  language,
  user,
  onClose,
  onSelectPlace,
  onToggleWishlist,
  onCheckInPassport,
  onPlanPlaceWithAi,
  onRequireAuth,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    destination: Destination;
    reviews: ReviewItem[];
    similar: { destination: Destination; similarityScore: number }[];
    nearby: (Destination & { roadKm: number })[];
  } | null>(null);

  const [speaking, setSpeaking] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMonth, setReviewMonth] = useState('November 2026');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    if (!placeId) return;
    let active = true;
    setLoading(true);
    setError('');
    setReviewMsg('');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }

    api
      .getDestinationDetail(placeId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load destination details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [placeId]);

  if (!placeId) return null;

  const dest = data?.destination;
  const isSaved = Boolean(dest && user?.wishlist.includes(dest.id));
  const isVisited = Boolean(dest && user?.visitedPlaceIds.includes(dest.id));

  const handleToggleAudioGuide = () => {
    if (!dest || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const narration =
      language === 'hi'
        ? `${dest.nameHi}, ${dest.district}, मध्य प्रदेश। ${dest.shortSummaryHi}`
        : `${dest.name}, located in ${dest.district} district of ${dest.region}, Madhya Pradesh. ${dest.historicalBackground} ${dest.culturalSignificance} Best time to visit is ${dest.bestTimeToVisit}.`;
    const utter = new SpeechSynthesisUtterance(narration);
    utter.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmittingReview(true);
    setReviewMsg('');
    try {
      const { review } = await api.postReview(dest.id, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        visitedMonth: reviewMonth,
      });
      setData((prev) => (prev ? { ...prev, reviews: [review, ...prev.reviews] } : prev));
      setReviewTitle('');
      setReviewComment('');
      setReviewMsg('Thank you — your traveler review has been published.');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Could not publish review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2928]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={dest ? dest.name : 'Destination details'}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#252B28]/15 bg-[#FAF7F0] text-[#252B28] shadow-2xl dark:border-[#FAF7F0]/15 dark:bg-[#101F1D] dark:text-[#F4EFE6]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close destination detail"
          className="sticky top-4 float-right mr-4 mt-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF7F0]/90 text-[#123C32] shadow-md transition-colors hover:bg-[#EDE5D8] dark:bg-[#0D2928]/90 dark:text-[#FAF7F0]"
        >
          <X className="h-5 w-5" />
        </button>

        {loading && (
          <div className="p-12 text-center text-sm text-[#252B28]/70 dark:text-[#F4EFE6]/70">
            Loading destination dossier…
          </div>
        )}

        {error && (
          <div className="p-12 text-center text-sm text-[#BD684B]">{error}</div>
        )}

        {dest && !loading && (
          <div>
            <DestinationArtwork destination={dest} aspectClass="aspect-[21/9]" className="w-full" />

            <div className="p-6 sm:p-8 space-y-8">
              {/* Header */}
              <div className="flex flex-col gap-4 border-b border-[#252B28]/10 pb-6 dark:border-[#FAF7F0]/10 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                    <span className="font-medium text-[#123C32] dark:text-[#E9A23B]">{dest.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dest.district}, {dest.region}</span>
                    {dest.isUnesco && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>UNESCO World Heritage</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#E9A23B] text-[#E9A23B]" />
                      {dest.rating.toFixed(1)} ({dest.reviewCount})
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                    {language === 'hi' ? dest.nameHi : dest.name}
                  </h2>
                  <p className="text-sm text-[#252B28]/70 dark:text-[#F4EFE6]/75">
                    {language === 'hi' ? dest.name : dest.nameHi}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={handleToggleAudioGuide}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B28]/15 px-3 py-2 text-xs font-medium transition-colors hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C] whitespace-nowrap"
                  >
                    {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {speaking ? 'Stop Audio' : 'Audio Guide'}
                  </button>
                  <button
                    onClick={() => (user ? onToggleWishlist(dest.id) : onRequireAuth())}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      isSaved
                        ? 'border-[#123C32] bg-[#123C32] text-[#FAF7F0] dark:border-[#E9A23B] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                        : 'border-[#252B28]/15 hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:hover:bg-[#19302C]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                    {isSaved ? 'Saved' : 'Wishlist'}
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onPlanPlaceWithAi(dest);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#123C32] px-4 py-2 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#0D2928] dark:bg-[#E9A23B] dark:text-[#0D2928] dark:hover:bg-[#d8922f] whitespace-nowrap"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Plan Trip Here
                  </button>
                </div>
              </div>

              {/* Narrative & Essential Facts */}
              <div className="grid gap-8 md:grid-cols-3">
                <div className="space-y-5 md:col-span-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold">Historical Background</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#252B28]/85 dark:text-[#F4EFE6]/85">
                      {dest.historicalBackground}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold">Cultural Significance</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#252B28]/85 dark:text-[#F4EFE6]/85">
                      {dest.culturalSignificance}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold">How to Reach & Accessibility</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#252B28]/85 dark:text-[#F4EFE6]/85">
                      {dest.howToReach}
                    </p>
                    <p className="mt-2 text-xs text-[#252B28]/70 dark:text-[#F4EFE6]/70">
                      Accessibility: {dest.accessibility}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#BD684B]/25 bg-[#BD684B]/8 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#BD684B] dark:text-[#E9A23B]">
                      <ShieldAlert className="h-4 w-4" />
                      <span>Travel Safety & Verification Note</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#252B28]/80 dark:text-[#F4EFE6]/80">
                      {dest.safetyTips}
                    </p>
                    <p className="mt-2 text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                      Source: {dest.sourceNote} (Last catalog review: {dest.lastVerified})
                    </p>
                  </div>
                </div>

                {/* Essential Facts Column */}
                <div className="space-y-4 rounded-xl border border-[#252B28]/10 bg-[#EDE5D8]/45 p-5 dark:border-[#FAF7F0]/10 dark:bg-[#162926]">
                  <h3 className="font-display text-base font-semibold">Visitor Essentials</h3>
                  <dl className="space-y-3 text-xs">
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Best Time to Visit</dt>
                      <dd className="mt-0.5 font-medium">{dest.bestTimeToVisit}</dd>
                    </div>
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Estimated Duration</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-medium tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#123C32] dark:text-[#E9A23B]" />
                        ~{dest.visitDurationHours} hours
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Timings</dt>
                      <dd className="mt-0.5 leading-relaxed">{dest.timings}</dd>
                    </div>
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Entry Fee & Permits</dt>
                      <dd className="mt-0.5 leading-relaxed">{dest.entryFeeInfo}</dd>
                    </div>
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Estimated Daily Spend</dt>
                      <dd className="mt-0.5 font-mono tabular-nums font-medium">
                        ₹{dest.estimatedDailyCostInr.toLocaleString('en-IN')} / person ({dest.budgetTier})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#252B28]/60 dark:text-[#F4EFE6]/60">Coordinates</dt>
                      <dd className="mt-0.5 font-mono tabular-nums">
                        {dest.lat.toFixed(4)}° N, {dest.lng.toFixed(4)}° E
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-2 border-t border-[#252B28]/10 dark:border-[#FAF7F0]/10">
                    <button
                      onClick={() => (user ? onCheckInPassport(dest.id) : onRequireAuth())}
                      disabled={isVisited}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                        isVisited
                          ? 'bg-[#123C32]/12 text-[#123C32] dark:bg-[#9BAE9A]/20 dark:text-[#9BAE9A] cursor-default'
                          : 'border border-[#123C32]/30 text-[#123C32] hover:bg-[#123C32] hover:text-[#FAF7F0] dark:border-[#E9A23B]/40 dark:text-[#E9A23B] dark:hover:bg-[#E9A23B] dark:hover:text-[#0D2928]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isVisited ? 'Stamped in Traveler Passport' : 'Mark Visited in Passport'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Nearby & ML Similar Places */}
              <div className="grid gap-6 md:grid-cols-2 border-t border-[#252B28]/10 pt-6 dark:border-[#FAF7F0]/10">
                <div>
                  <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-[#123C32] dark:text-[#E9A23B]" />
                    Nearby Attractions
                  </h3>
                  <div className="mt-3 divide-y divide-[#252B28]/10 dark:divide-[#FAF7F0]/10">
                    {data.nearby.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => onSelectPlace(n.id)}
                        className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-[#123C32] dark:hover:text-[#E9A23B]"
                      >
                        <div>
                          <p className="text-sm font-medium">{n.name}</p>
                          <p className="text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                            {n.category} · {n.district}
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                          ~{n.roadKm} km
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#123C32] dark:text-[#E9A23B]" />
                    Because You Explored This (ML Similar)
                  </h3>
                  <div className="mt-3 divide-y divide-[#252B28]/10 dark:divide-[#FAF7F0]/10">
                    {data.similar.map(({ destination: sim, similarityScore }) => (
                      <button
                        key={sim.id}
                        onClick={() => onSelectPlace(sim.id)}
                        className="flex w-full items-center justify-between py-2.5 text-left transition-colors hover:text-[#123C32] dark:hover:text-[#E9A23B]"
                      >
                        <div>
                          <p className="text-sm font-medium">{sim.name}</p>
                          <p className="text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                            {sim.category} · {sim.region}
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#123C32] dark:text-[#E9A23B]">
                          {Math.round(similarityScore * 100)}% match
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Traveler Reviews */}
              <div className="border-t border-[#252B28]/10 pt-6 dark:border-[#FAF7F0]/10 space-y-5">
                <h3 className="font-display text-lg font-semibold">
                  Traveler Reviews ({data.reviews.length})
                </h3>

                {data.reviews.length === 0 ? (
                  <p className="text-sm text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                    No written reviews yet for {dest.name}. Share your firsthand impressions below.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {data.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#252B28]/10 bg-white/60 p-4 dark:border-[#FAF7F0]/10 dark:bg-[#162926]"
                      >
                        <div className="flex items-center justify-between text-xs text-[#252B28]/65 dark:text-[#F4EFE6]/65">
                          <span className="font-medium text-[#252B28] dark:text-[#FAF7F0]">{rev.userName}</span>
                          <span className="tabular-nums">{rev.visitedMonth}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-[#E9A23B] text-[#E9A23B]" />
                          ))}
                        </div>
                        <p className="mt-2 text-sm font-semibold">{rev.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#252B28]/80 dark:text-[#F4EFE6]/80">
                          {rev.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleReviewSubmit}
                  className="rounded-xl border border-[#252B28]/10 bg-[#EDE5D8]/40 p-5 dark:border-[#FAF7F0]/10 dark:bg-[#162926]/80 space-y-3"
                >
                  <p className="text-sm font-semibold">Write a Review</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs text-[#252B28]/70 dark:text-[#F4EFE6]/70">Rating</label>
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0F1E1C]"
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} Stars
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#252B28]/70 dark:text-[#F4EFE6]/70">Visited Month</label>
                      <input
                        type="text"
                        value={reviewMonth}
                        onChange={(e) => setReviewMonth(e.target.value)}
                        required
                        className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0F1E1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#252B28]/70 dark:text-[#F4EFE6]/70">Headline</label>
                      <input
                        type="text"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="Memorable sunrise view..."
                        required
                        className="mt-1 w-full rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0F1E1C]"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share practical tips on timings, weather, guides, or family comfort..."
                    required
                    className="w-full rounded-lg border border-[#252B28]/15 bg-white px-3 py-2 text-sm dark:border-[#FAF7F0]/15 dark:bg-[#0F1E1C]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {reviewMsg ? (
                      <p className="text-xs text-[#123C32] dark:text-[#E9A23B]">{reviewMsg}</p>
                    ) : (
                      <p className="text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {user ? `Posting as ${user.name}` : 'Sign in to publish your review'}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="rounded-lg bg-[#123C32] px-4 py-2 text-xs font-medium text-[#FAF7F0] hover:bg-[#0D2928] disabled:opacity-60 dark:bg-[#E9A23B] dark:text-[#0D2928]"
                    >
                      {submittingReview ? 'Publishing…' : 'Publish Review'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

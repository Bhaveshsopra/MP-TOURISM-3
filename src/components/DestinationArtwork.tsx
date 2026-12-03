import { useState } from 'react';
import type { Destination } from '../types/mp';

interface Props {
  destination: Pick<Destination, 'name' | 'district' | 'region' | 'category' | 'imageUrl' | 'accentHue' | 'lat' | 'lng'>;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

const PALETTES: Record<
  Destination['accentHue'],
  { bg: string; stroke: string; accent: string; text: string }
> = {
  forest: {
    bg: 'from-[#123C32] via-[#17483C] to-[#0D2928]',
    stroke: 'rgba(233, 162, 59, 0.28)',
    accent: '#E9A23B',
    text: '#FAF7F0',
  },
  saffron: {
    bg: 'from-[#2F2418] via-[#4D341C] to-[#1D1A16]',
    stroke: 'rgba(233, 162, 59, 0.34)',
    accent: '#E9A23B',
    text: '#FAF7F0',
  },
  terracotta: {
    bg: 'from-[#4E281F] via-[#6B3729] to-[#231917]',
    stroke: 'rgba(250, 247, 240, 0.24)',
    accent: '#F0B66B',
    text: '#FAF7F0',
  },
  teal: {
    bg: 'from-[#0D2928] via-[#174142] to-[#0B1E1E]',
    stroke: 'rgba(155, 174, 154, 0.32)',
    accent: '#9BAE9A',
    text: '#FAF7F0',
  },
  sage: {
    bg: 'from-[#22352C] via-[#2F483C] to-[#14221C]',
    stroke: 'rgba(237, 229, 216, 0.25)',
    accent: '#EDE5D8',
    text: '#FAF7F0',
  },
};

export function DestinationArtwork({ destination, className = '', aspectClass = 'aspect-[4/3]' }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[destination.accentHue] ?? PALETTES.forest;

  if (destination.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#123C32] ${aspectClass} ${className}`}>
        <img
          src={destination.imageUrl}
          alt={`${destination.name}, ${destination.district}, Madhya Pradesh`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      </div>
    );
  }

  // Editorial heritage/topographic plate for destinations beyond the 6 primary generated photographs
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} ${aspectClass} ${className} flex flex-col justify-between p-5`}
    >
      <svg
        viewBox="0 0 320 220"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90 transition-transform duration-500 ease-out group-hover:scale-105"
      >
        {destination.category === 'Heritage' || destination.category === 'Spiritual' ? (
          <g fill="none" stroke={palette.stroke} strokeWidth="1.2">
            <path d="M50 215 L50 118 Q160 28 270 118 L270 215" />
            <path d="M84 215 L84 128 Q160 60 236 128 L236 215" />
            <path d="M118 215 L118 140 Q160 95 202 140 L202 215" />
            <circle cx="160" cy="70" r="14" />
            <line x1="20" y1="196" x2="300" y2="196" />
          </g>
        ) : destination.category === 'Wildlife' || destination.category === 'Nature' ? (
          <g fill="none" stroke={palette.stroke} strokeWidth="1.2">
            <path d="M0 175 Q80 120 160 158 T320 132" />
            <path d="M0 198 Q95 148 185 180 T320 158" />
            <path d="M225 45 L225 145 M225 75 L205 95 M225 90 L247 108" />
            <path d="M268 62 L268 148 M268 88 L252 104 M268 100 L286 116" />
            <circle cx="72" cy="64" r="24" />
          </g>
        ) : (
          <g fill="none" stroke={palette.stroke} strokeWidth="1.2">
            <path d="M0 132 C70 105, 130 165, 200 135 C255 110, 290 130, 320 122" />
            <path d="M0 158 C75 132, 135 190, 205 162 C260 138, 290 156, 320 148" />
            <path d="M0 184 C80 160, 140 212, 210 186 C265 164, 295 182, 320 174" />
            <rect x="28" y="28" width="264" height="164" rx="2" strokeDasharray="3 5" />
          </g>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] tracking-wider text-[#FAF7F0]/75 font-mono tabular-nums">
        <span>{destination.region}</span>
        <span>
          {destination.lat.toFixed(2)}°N, {destination.lng.toFixed(2)}°E
        </span>
      </div>

      <div className="relative z-10 mt-auto pt-8">
        <p className="text-xs font-medium text-[#E9A23B]">{destination.category}</p>
        <p className="mt-1 font-display text-xl font-semibold leading-snug text-[#FAF7F0] line-clamp-2">
          {destination.name}
        </p>
        <p className="mt-1 text-xs text-[#FAF7F0]/75">{destination.district} District</p>
      </div>
    </div>
  );
}

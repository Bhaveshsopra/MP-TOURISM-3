import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Compass, Crosshair, Route, Search, Shield, Star } from 'lucide-react';
import { DESTINATIONS, DESTINATION_CATEGORIES } from '../data/destinations';
import { EMERGENCY_SERVICES } from '../data/cultureAndSafety';
import type { Destination, LanguageCode, TripPlan } from '../types/mp';

interface Props {
  language: LanguageCode;
  activeTrip: TripPlan | null;
  onSelectPlace: (placeId: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Heritage: '#BD684B',
  Wildlife: '#123C32',
  Spiritual: '#E9A23B',
  Nature: '#2F6B4F',
  'Lakes & Waterfalls': '#1E6F73',
  Adventure: '#0D2928',
  Food: '#C2742B',
  Handicrafts: '#8A4F3D',
  Offbeat: '#4A6857',
};

function haversineRoadKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.28);
}

export function InteractiveMap({ language, activeTrip, onSelectPlace }: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [showEmergency, setShowEmergency] = useState(false);
  const [showTripRoute, setShowTripRoute] = useState(Boolean(activeTrip));
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const filteredDestinations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = DESTINATIONS.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (q && !`${d.name} ${d.nameHi} ${d.district} ${d.region}`.toLowerCase().includes(q)) return false;
      return true;
    }).map((d) => ({
      ...d,
      distanceKm: userCoords ? haversineRoadKm(userCoords.lat, userCoords.lng, d.lat, d.lng) : undefined,
    }));

    if (userCoords) {
      list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [category, query, userCoords]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [23.47, 77.95],
      zoom: 6,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update destination & emergency markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    filteredDestinations.forEach((dest) => {
      const color = CATEGORY_COLORS[dest.category] ?? '#123C32';
      const isFocused = focusedId === dest.id;
      const marker = L.circleMarker([dest.lat, dest.lng], {
        radius: isFocused ? 10 : dest.imageUrl ? 8 : 6,
        fillColor: color,
        color: '#FAF7F0',
        weight: isFocused ? 3 : 1.75,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'p-3 min-w-[210px] space-y-1.5';
      popupEl.innerHTML = `
        <p style="font-size:11px;opacity:0.7;margin:0">${dest.category} · ${dest.district}</p>
        <p style="font-weight:600;font-size:14px;margin:0">${language === 'hi' ? dest.nameHi : dest.name}</p>
        <p style="font-size:11px;opacity:0.8;margin:0">Best: ${dest.bestTimeToVisit}</p>
      `;
      const btn = document.createElement('button');
      btn.textContent = 'Open Details →';
      btn.style.cssText =
        'margin-top:6px;padding:5px 10px;border-radius:6px;background:#123C32;color:#FAF7F0;font-size:11px;font-weight:600;border:none;cursor:pointer;';
      btn.onclick = () => onSelectPlace(dest.id);
      popupEl.appendChild(btn);

      marker.bindPopup(popupEl);
      marker.on('click', () => setFocusedId(dest.id));
      marker.addTo(layer);
    });

    if (showEmergency) {
      EMERGENCY_SERVICES.filter((s) => s.type !== 'Helpline').forEach((srv) => {
        L.circleMarker([srv.lat, srv.lng], {
          radius: 7,
          fillColor: '#DC2626',
          color: '#FFFFFF',
          weight: 2,
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="padding:10px;min-width:190px">
              <p style="font-size:11px;color:#DC2626;font-weight:600;margin:0">${srv.type}</p>
              <p style="font-weight:600;font-size:13px;margin:2px 0">${srv.name}</p>
              <p style="font-size:11px;margin:0">${srv.address}</p>
              <p style="font-size:11px;font-weight:600;margin-top:4px">Emergency Dial: ${srv.phone}</p>
            </div>`
          )
          .addTo(layer);
      });
    }

    if (userCoords) {
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 9,
        fillColor: '#2563EB',
        color: '#FFFFFF',
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup('<div style="padding:8px;font-size:12px;font-weight:600">Your Current Location</div>')
        .addTo(layer);
    }
  }, [filteredDestinations, focusedId, showEmergency, userCoords, language, onSelectPlace]);

  // Draw active trip route polyline when enabled
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();

    if (!showTripRoute || !activeTrip) return;

    const coords: [number, number][] = [];
    activeTrip.days.forEach((day) => {
      day.stops.forEach((stop) => {
        if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
          coords.push([stop.lat, stop.lng]);
        }
      });
    });

    if (coords.length >= 2) {
      const poly = L.polyline(coords, {
        color: '#E9A23B',
        weight: 3.5,
        dashArray: '8, 6',
      }).addTo(routeLayer);
      map.fitBounds(poly.getBounds(), { padding: [45, 45] });
    }
  }, [activeTrip, showTripRoute]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }
    setGeoMessage('Requesting location permission…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setGeoMessage('Sorted by estimated road distance from your current location.');
        mapRef.current?.setView([coords.lat, coords.lng], 8, { animate: true });
      },
      () => {
        setGeoMessage('Location permission denied — showing central Madhya Pradesh.');
      },
      { timeout: 8000 }
    );
  };

  const focusPlaceOnMap = (dest: Destination) => {
    setFocusedId(dest.id);
    mapRef.current?.setView([dest.lat, dest.lng], 10, { animate: true });
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#123C32] dark:text-[#E9A23B]">
            OpenStreetMap + Road-Factor Proximity Explorer
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Interactive Madhya Pradesh Atlas
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B28]/15 bg-white px-3.5 py-2 text-xs font-medium hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:bg-[#12221F] dark:hover:bg-[#19302C] whitespace-nowrap"
          >
            <Crosshair className="h-3.5 w-3.5 text-[#123C32] dark:text-[#E9A23B]" />
            Near My Location
          </button>
          <button
            onClick={() => setShowEmergency((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              showEmergency
                ? 'border-[#BD684B] bg-[#BD684B] text-white'
                : 'border-[#252B28]/15 bg-white hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/15 dark:bg-[#12221F]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {showEmergency ? 'Hospitals & Police Shown' : 'Show Hospitals & Police'}
          </button>
          {activeTrip && (
            <button
              onClick={() => setShowTripRoute((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                showTripRoute
                  ? 'border-[#123C32] bg-[#123C32] text-[#FAF7F0] dark:border-[#E9A23B] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                  : 'border-[#252B28]/15 bg-white dark:border-[#FAF7F0]/15 dark:bg-[#12221F]'
              }`}
            >
              <Route className="h-3.5 w-3.5" />
              {showTripRoute ? 'Active Trip Route On' : 'Overlay Trip Route'}
            </button>
          )}
        </div>
      </div>

      {geoMessage && (
        <p className="text-xs text-[#123C32] dark:text-[#E9A23B]">{geoMessage}</p>
      )}

      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setCategory('All')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            category === 'All'
              ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
              : 'border border-[#252B28]/15 bg-white dark:border-[#FAF7F0]/15 dark:bg-[#12221F]'
          }`}
        >
          All ({DESTINATIONS.length})
        </button>
        {DESTINATION_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                : 'border border-[#252B28]/15 bg-white dark:border-[#FAF7F0]/15 dark:bg-[#12221F]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Split Map + List Layout */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 flex flex-col rounded-2xl border border-[#252B28]/10 bg-white dark:border-[#FAF7F0]/10 dark:bg-[#12221F] overflow-hidden max-h-[620px]">
          <div className="border-b border-[#252B28]/10 p-3 dark:border-[#FAF7F0]/10">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#252B28]/50 dark:text-[#F4EFE6]/50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search places on atlas..."
                className="w-full rounded-lg border border-[#252B28]/15 bg-[#FAF7F0] py-2 pl-9 pr-3 text-xs dark:border-[#FAF7F0]/15 dark:bg-[#0D1C1A]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#252B28]/10 dark:divide-[#FAF7F0]/10">
            {filteredDestinations.map((dest) => (
              <div
                key={dest.id}
                className={`p-3.5 transition-colors ${
                  focusedId === dest.id
                    ? 'bg-[#EDE5D8]/80 dark:bg-[#1A312D]'
                    : 'hover:bg-[#FAF7F0] dark:hover:bg-[#162926]'
                }`}
              >
                <button
                  onClick={() => focusPlaceOnMap(dest)}
                  className="w-full text-left"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                    <span>
                      {dest.category} · {dest.district}
                    </span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <Star className="h-3 w-3 fill-[#E9A23B] text-[#E9A23B]" />
                      {dest.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-sm font-semibold">
                    {language === 'hi' ? dest.nameHi : dest.name}
                  </p>
                </button>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-mono tabular-nums text-[#252B28]/60 dark:text-[#F4EFE6]/60">
                    {dest.distanceKm !== undefined ? `~${dest.distanceKm} km road` : `${dest.lat.toFixed(2)}°N, ${dest.lng.toFixed(2)}°E`}
                  </span>
                  <button
                    onClick={() => onSelectPlace(dest.id)}
                    className="font-medium text-[#123C32] hover:underline dark:text-[#E9A23B]"
                  >
                    Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 relative rounded-2xl border border-[#252B28]/10 overflow-hidden min-h-[460px] lg:min-h-[620px] dark:border-[#FAF7F0]/10">
          <div ref={mapContainerRef} className="h-full w-full min-h-[460px] lg:min-h-[620px]" />
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-lg border border-[#252B28]/15 bg-[#FAF7F0]/92 px-3 py-1.5 text-[11px] text-[#252B28] backdrop-blur-sm dark:border-[#FAF7F0]/15 dark:bg-[#0D2928]/92 dark:text-[#FAF7F0] flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-[#E9A23B]" />
            <span className="tabular-nums">{filteredDestinations.length} places mapped · Click any marker to inspect</span>
          </div>
        </div>
      </div>
    </section>
  );
}

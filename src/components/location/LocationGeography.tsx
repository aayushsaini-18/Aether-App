import React, { useEffect, useRef } from 'react';
import { LocationItem } from '../../types/weather';
import {
  formatCoordinates,
  getHemisphere,
  getUtcOffsetString,
} from '../../utils/geographyHelpers';
import { useWeatherContext } from '../../context/WeatherContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LocationGeographyProps {
  location: LocationItem;
  timezone?: string;
  compact?: boolean;
  variant?: 'atmosphere' | 'light';
}

export const LocationGeography: React.FC<LocationGeographyProps> = ({
  location,
  timezone,
  compact = false,
  variant = 'atmosphere',
}) => {
  const { setActiveMode } = useWeatherContext();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const { latitude, longitude, elevation, name, admin1, country } = location;

  const formattedCoords = formatCoordinates(latitude, longitude);
  const hemisphere = getHemisphere(latitude);
  const utcOffset = getUtcOffsetString(timezone || location.timezone);
  const isAtmos = variant === 'atmosphere';

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    try {
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: compact ? 10 : 11,
        zoomControl: true,
        attributionControl: false,
      });

      const tileUrl = isAtmos
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

      let loadedCount = 0;
      let errorCount = 0;
      let switchedToFallback = false;

      const baseLayer = L.tileLayer(tileUrl, {
        subdomains: isAtmos ? 'abcd' : 'abc',
        maxZoom: 19,
        className: isAtmos ? 'carto-dark-tiles' : '',
      }).addTo(map);

      if (isAtmos) {
        baseLayer.on('tileload', () => {
          loadedCount += 1;
        });
        baseLayer.on('tileerror', () => {
          errorCount += 1;
          if (!switchedToFallback && loadedCount === 0 && errorCount >= 3) {
            switchedToFallback = true;
            map.removeLayer(baseLayer);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              subdomains: 'abc',
              maxZoom: 19,
              className: 'osm-dark-fallback-tiles',
            }).addTo(map);
          }
        });
      }

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `<div style="
          width: 16px;
          height: 16px;
          background-color: #F2B866;
          border: 2.5px solid #071120;
          border-radius: 50%;
          box-shadow: 0 2px 10px rgba(7,17,32,0.45);
        "></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      L.marker([latitude, longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(`<b style="font-family:Inter,sans-serif">${name}</b><br/>${formattedCoords}`);

      mapInstanceRef.current = map;
      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 360);
    } catch (e) {
      console.error('Leaflet map error:', e);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [latitude, longitude, name, formattedCoords, compact, isAtmos]);

  if (compact) {
    return (
      <section
        id="location-geography-section"
        className={isAtmos ? 'weather-glass p-5 sm:p-6 space-y-3' : 'space-y-2.5 pt-2'}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`font-mono text-[0.65rem] uppercase tracking-[0.12em] ${
              isAtmos ? 'text-white/70' : 'text-[#1A1A1A]/55'
            }`}
          >
            {formattedCoords} · Topographical View
          </span>
          <button
            type="button"
            onClick={() => setActiveMode('locations')}
            className={`font-mono text-[0.65rem] uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0 ${
              isAtmos
                ? 'text-[#F2B866] hover:text-white'
                : 'text-[#B28B67] hover:text-[#1A1A1A]'
            }`}
          >
            Dossier →
          </button>
        </div>

        <div
          className={`w-full h-[220px] rounded-xl overflow-hidden relative z-0 border ${
            isAtmos
              ? 'atmosphere-map bg-[#0A182B] border-white/14'
              : 'editorial-map bg-[#F0EEE9] border-[#1A1A1A]/10'
          }`}
        >
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      </section>
    );
  }

  return (
    <section id="location-geography-section" className="space-y-6">
      <div
        className={`flex items-center justify-between pb-3 border-b ${
          isAtmos ? 'border-white/12' : 'border-[#1A1A1A]/10'
        }`}
      >
        <span className={isAtmos ? 'weather-mono-label mb-0' : 'font-mono-label mb-0'}>
          Location &amp; Geography
        </span>
        <span
          className={`font-mono text-[0.65rem] uppercase tracking-[0.1em] ${
            isAtmos ? 'text-[#F2B866]' : 'text-[#B28B67]'
          }`}
        >
          {formattedCoords}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div>
            <h2
              className={`font-display text-4xl font-semibold leading-tight ${
                isAtmos ? 'text-white weather-hero-text-shadow' : 'text-[#1A1A1A]'
              }`}
            >
              {name}
            </h2>
            <p className={`text-sm mt-1 ${isAtmos ? 'text-white/65' : 'text-[#1A1A1A]/60'}`}>
              {[admin1, country].filter(Boolean).join(', ')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className={`pt-3 border-t ${isAtmos ? 'border-white/12' : 'border-[#1A1A1A]/10'}`}>
              <span className={isAtmos ? 'weather-mono-label block mb-1' : 'font-mono-label'}>
                Elevation
              </span>
              <div
                className={`font-display text-2xl font-semibold tabular-nums ${
                  isAtmos ? 'text-white' : 'text-[#1A1A1A]'
                }`}
              >
                {elevation != null ? `${Math.round(elevation)} m` : 'Sea level'}
              </div>
            </div>

            <div className={`pt-3 border-t ${isAtmos ? 'border-white/12' : 'border-[#1A1A1A]/10'}`}>
              <span className={isAtmos ? 'weather-mono-label block mb-1' : 'font-mono-label'}>
                UTC Offset
              </span>
              <div
                className={`font-display text-2xl font-semibold tabular-nums ${
                  isAtmos ? 'text-white' : 'text-[#1A1A1A]'
                }`}
              >
                {utcOffset}
              </div>
            </div>

            <div className={`pt-3 border-t ${isAtmos ? 'border-white/12' : 'border-[#1A1A1A]/10'}`}>
              <span className={isAtmos ? 'weather-mono-label block mb-1' : 'font-mono-label'}>
                Timezone
              </span>
              <div
                className={`text-xs font-mono truncate ${isAtmos ? 'text-white/90' : 'text-[#1A1A1A]'}`}
                title={timezone || location.timezone}
              >
                {timezone || location.timezone || 'Auto'}
              </div>
            </div>

            <div className={`pt-3 border-t ${isAtmos ? 'border-white/12' : 'border-[#1A1A1A]/10'}`}>
              <span className={isAtmos ? 'weather-mono-label block mb-1' : 'font-mono-label'}>
                Hemisphere
              </span>
              <div className={`text-xs font-mono ${isAtmos ? 'text-white/90' : 'text-[#1A1A1A]'}`}>
                {hemisphere}
              </div>
            </div>
          </div>
        </div>

        <div
          className={`lg:col-span-7 min-h-[280px] rounded-xl overflow-hidden relative z-0 border ${
            isAtmos
              ? 'atmosphere-map bg-[#0A182B] border-white/14'
              : 'editorial-map bg-[#F0EEE9] border-[#1A1A1A]/10'
          }`}
        >
          <div ref={mapContainerRef} className="w-full h-full min-h-[280px]" />
        </div>
      </div>
    </section>
  );
};

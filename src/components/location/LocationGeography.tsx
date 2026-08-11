import React, { useEffect, useRef } from 'react';
import { MapPin, Globe, Compass, Mountain, Clock } from 'lucide-react';
import { LocationItem } from '../../types/weather';
import {
  formatCoordinates,
  getHemisphere,
  getCountryFlagEmoji,
  getUtcOffsetString,
} from '../../utils/geographyHelpers';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LocationGeographyProps {
  location: LocationItem;
  timezone?: string;
}

export const LocationGeography: React.FC<LocationGeographyProps> = ({
  location,
  timezone,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const { latitude, longitude, elevation, name, admin1, country, country_code } = location;

  const flagEmoji = getCountryFlagEmoji(country_code);
  const formattedCoords = formatCoordinates(latitude, longitude);
  const hemisphere = getHemisphere(latitude);
  const utcOffset = getUtcOffsetString(timezone || location.timezone);

  // Initialize and update Leaflet mini map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Destroy existing instance if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    try {
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: 11,
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
      }).addTo(map);

      // Custom marker icon using inline SVG or standard pin
      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `<div style="
          width: 24px;
          height: 24px;
          background-color: #0284c7;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([latitude, longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(`<b>${name}</b><br/>${formattedCoords}`)
        .openPopup();

      mapInstanceRef.current = map;
    } catch (e) {
      console.error('Leaflet map error:', e);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [latitude, longitude, name, formattedCoords]);

  return (
    <div id="location-geography-section" className="glass p-5 sm:p-6 my-6 space-y-5 shadow-md">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Globe className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            Location &amp; Geography
          </h3>
        </div>
        <span className="text-xs font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5" /> GPS Coordinates
        </span>
      </div>

      {/* Grid: Geography Metadata Cards & Mini Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Left 7 Cols: Geographic Metadata */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          
          {/* Main City / Region Banner */}
          <div className="p-4 glass-subcard">
            <div className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white mb-1">
              <span>{flagEmoji}</span>
              <span>{name}</span>
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-white/60">
              {[admin1, country].filter(Boolean).join(', ')}
            </div>
            <div className="mt-3 inline-block text-xs font-mono font-bold px-3 py-1 rounded-full bg-sky-500/15 text-sky-800 dark:text-sky-300">
              {formattedCoords}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            
            <div className="p-3 glass-subcard">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-600 dark:text-white/50 mb-1">
                <Mountain className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> Elevation
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {elevation != null ? `${Math.round(elevation)} m` : 'Sea level'}
              </div>
            </div>

            <div className="p-3 glass-subcard">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-600 dark:text-white/50 mb-1">
                <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> Timezone
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate" title={timezone || location.timezone}>
                {timezone || location.timezone || 'Auto'}
              </div>
              <div className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 mt-0.5">
                {utcOffset}
              </div>
            </div>

            <div className="p-3 glass-subcard col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-slate-600 dark:text-white/50 mb-1">
                <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> Hemisphere
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {hemisphere}
              </div>
            </div>

          </div>
        </div>

        {/* Right 5 Cols: Mini Map */}
        <div className="lg:col-span-5 min-h-[220px] rounded-2xl overflow-hidden border border-sky-200/80 dark:border-white/10 shadow-sm relative z-0">
          <div ref={mapContainerRef} className="w-full h-full min-h-[220px]" />
        </div>

      </div>
    </div>
  );
};

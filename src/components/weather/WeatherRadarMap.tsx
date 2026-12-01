import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CloudRain,
  Crosshair,
  Loader2,
  LocateFixed,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatCoordinates } from '../../utils/geographyHelpers';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';

interface RadarFrame {
  time: number;
  path: string;
  isNowcast?: boolean;
}

interface WeatherRadarMapProps {
  weatherData: WeatherData;
}

type BasemapStyle = 'dark_all' | 'voyager';
type TileProvider = 'carto' | 'osm';

const RAINVIEWER_API_URL = 'https://api.rainviewer.com/public/weather-maps.json';
const CARTO_TILE_URLS: Record<BasemapStyle, string> = {
  dark_all: 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png',
  voyager: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
};
const OSM_FALLBACK_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

interface MapViewportControllerProps {
  center: [number, number];
  zoom: number;
  flyTrigger: number;
}

const MapViewportController: React.FC<MapViewportControllerProps> = ({
  center,
  zoom,
  flyTrigger,
}) => {
  const map = useMap();

  useEffect(() => {
    const refreshSize = () => map.invalidateSize();
    refreshSize();
    const timer = setTimeout(refreshSize, 380);
    window.addEventListener('resize', refreshSize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', refreshSize);
    };
  }, [map]);

  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.9, easeLinearity: 0.25 });
  }, [map, center[0], center[1], zoom, flyTrigger]);

  return null;
};

function createLocationMarkerIcon(variant: 'selected' | 'user' | 'favorite'): L.DivIcon {
  if (variant === 'user') {
    return L.divIcon({
      className: 'aether-map-marker-user',
      html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(56,189,248,0.28);border:1.5px solid rgba(56,189,248,0.75);"></span>
        <span style="position:relative;width:10px;height:10px;border-radius:9999px;background:#38BDF8;border:2px solid #071120;box-shadow:0 0 12px rgba(56,189,248,0.9);"></span>
      </div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -14],
    });
  }

  if (variant === 'favorite') {
    return L.divIcon({
      className: 'aether-map-marker-fav',
      html: `<div style="width:12px;height:12px;border-radius:9999px;background:rgba(248,250,252,0.85);border:2px solid #071120;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
      popupAnchor: [0, -8],
    });
  }

  return L.divIcon({
    className: 'aether-map-marker-selected',
    html: `<div style="position:relative;width:26px;height:26px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(242,184,102,0.25);border:1.5px solid rgba(242,184,102,0.8);"></span>
      <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#F2B866;border:2.5px solid #071120;box-shadow:0 0 14px rgba(242,184,102,0.85);"></span>
    </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

function formatRadarTimestamp(unixSec: number, timezone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone || undefined,
    }).format(new Date(unixSec * 1000));
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(unixSec * 1000));
  }
}

export const WeatherRadarMap: React.FC<WeatherRadarMapProps> = ({ weatherData }) => {
  const {
    unit,
    userCoordinates,
    setUserCoordinates,
    requestCurrentLocation,
    favorites,
    setSelectedLocation,
    setActiveMode,
  } = useWeatherContext();

  const { location, current, timezone } = weatherData;
  const [basemapStyle, setBasemapStyle] = useState<BasemapStyle>('dark_all');
  const [tileProvider, setTileProvider] = useState<TileProvider>('carto');
  const tileLoadStatsRef = useRef<{ loaded: number; errors: number }>({ loaded: 0, errors: 0 });
  const [showPrecipitation, setShowPrecipitation] = useState<boolean>(true);
  const [radarHost, setRadarHost] = useState<string>('https://tilecache.rainviewer.com');
  const [radarFrames, setRadarFrames] = useState<RadarFrame[]>([]);
  const [frameIndex, setFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [radarOpacity, setRadarOpacity] = useState<number>(0.72);
  const [isLoadingRadar, setIsLoadingRadar] = useState<boolean>(false);
  const [radarError, setRadarError] = useState<string | null>(null);

  const [isLocatingMap, setIsLocatingMap] = useState<boolean>(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [mapTarget, setMapTarget] = useState<{
    center: [number, number];
    zoom: number;
    trigger: number;
  }>({
    center: [location.latitude, location.longitude],
    zoom: 7,
    trigger: 0,
  });

  useEffect(() => {
    tileLoadStatsRef.current = { loaded: 0, errors: 0 };
    setTileProvider('carto');
  }, [basemapStyle]);

  // Sync map viewport whenever the selected weather location changes
  useEffect(() => {
    setMapTarget((prev) => ({
      center: [location.latitude, location.longitude],
      zoom: 7,
      trigger: prev.trigger + 1,
    }));
  }, [location.latitude, location.longitude]);

  // Fetch real live precipitation radar frames from RainViewer API
  const fetchRadarFrames = async () => {
    setIsLoadingRadar(true);
    setRadarError(null);
    try {
      const res = await fetch(RAINVIEWER_API_URL);
      if (!res.ok) throw new Error(`Radar service returned ${res.status}`);
      const json = await res.json();
      const host: string = json?.host || 'https://tilecache.rainviewer.com';
      const pastFrames: RadarFrame[] = Array.isArray(json?.radar?.past)
        ? json.radar.past.slice(-6).map((f: any) => ({
            time: f.time,
            path: f.path,
            isNowcast: false,
          }))
        : [];
      const nowcastFrames: RadarFrame[] = Array.isArray(json?.radar?.nowcast)
        ? json.radar.nowcast.slice(0, 2).map((f: any) => ({
            time: f.time,
            path: f.path,
            isNowcast: true,
          }))
        : [];

      const combined = [...pastFrames, ...nowcastFrames];
      setRadarHost(host);
      setRadarFrames(combined);
      // Default to the latest observed live radar frame
      const latestObservedIdx = Math.max(0, pastFrames.length - 1);
      setFrameIndex(latestObservedIdx);
    } catch (err) {
      console.error('Precipitation radar fetch error:', err);
      setRadarError('Live radar tiles are temporarily unavailable.');
    } finally {
      setIsLoadingRadar(false);
    }
  };

  useEffect(() => {
    fetchRadarFrames();
    const refreshId = setInterval(fetchRadarFrames, 5 * 60 * 1000);
    return () => clearInterval(refreshId);
  }, []);

  // Animate radar frames smoothly when playing
  useEffect(() => {
    if (!isPlaying || !showPrecipitation || radarFrames.length < 2) return;
    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % radarFrames.length);
    }, 850);
    return () => clearInterval(interval);
  }, [isPlaying, showPrecipitation, radarFrames.length]);

  const activeFrame = radarFrames[frameIndex] || null;
  const activeRadarTileUrl = activeFrame
    ? `${radarHost}${activeFrame.path}/256/{z}/{x}/{y}/2/1_1.png`
    : null;

  const selectedIcon = useMemo(() => createLocationMarkerIcon('selected'), []);
  const userIcon = useMemo(() => createLocationMarkerIcon('user'), []);
  const favoriteIcon = useMemo(() => createLocationMarkerIcon('favorite'), []);

  const weatherDetails = useMemo(
    () => getWeatherDetails(current.weatherCode, current.isDay),
    [current.weatherCode, current.isDay]
  );

  const formattedCoords = useMemo(
    () => formatCoordinates(location.latitude, location.longitude),
    [location.latitude, location.longitude]
  );

  // Check if user GPS marker is distinct from selected city (avoid stacked duplicate pins)
  const hasDistinctUserMarker = useMemo(() => {
    if (!userCoordinates) return false;
    const dLat = Math.abs(userCoordinates.latitude - location.latitude);
    const dLng = Math.abs(userCoordinates.longitude - location.longitude);
    return dLat > 0.03 || dLng > 0.03;
  }, [userCoordinates, location.latitude, location.longitude]);

  const otherFavorites = useMemo(
    () =>
      favorites.filter(
        (fav) =>
          fav.id !== location.id &&
          (Math.abs(fav.latitude - location.latitude) > 0.04 ||
            Math.abs(fav.longitude - location.longitude) > 0.04)
      ),
    [favorites, location.id, location.latitude, location.longitude]
  );

  const handleLocateMe = () => {
    setGeoMessage(null);
    if (userCoordinates) {
      setMapTarget((prev) => ({
        center: [userCoordinates.latitude, userCoordinates.longitude],
        zoom: 9,
        trigger: prev.trigger + 1,
      }));
      return;
    }

    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation is unavailable.');
      return;
    }

    setIsLocatingMap(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setUserCoordinates(coords);
        setMapTarget((prev) => ({
          center: [coords.latitude, coords.longitude],
          zoom: 9,
          trigger: prev.trigger + 1,
        }));
        setIsLocatingMap(false);
      },
      () => {
        setGeoMessage('Location permission denied — showing selected city marker.');
        setIsLocatingMap(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleRecenterSelected = () => {
    setMapTarget((prev) => ({
      center: [location.latitude, location.longitude],
      zoom: 7,
      trigger: prev.trigger + 1,
    }));
  };

  return (
    <section id="interactive-weather-radar-map" className="weather-glass p-5 sm:p-6 space-y-4">
      {/* Header & Interactive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="weather-mono-label block mb-0.5">
            Interactive Atmospheric Radar
          </span>
          <p className="font-mono text-[10px] tracking-[0.08em] text-white/60 tabular-nums">
            {location.name} · {formattedCoords}
            {activeFrame && showPrecipitation && (
              <>
                {' '}
                ·{' '}
                <span className="text-[#38BDF8]">
                  {activeFrame.isNowcast ? 'Forecast ' : 'Radar '}
                  {formatRadarTimestamp(activeFrame.time, timezone)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* CARTO Basemap Style Switcher (Dark Matter / Voyager) */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.06] border border-white/14"
            role="group"
            aria-label="Map style"
          >
            <button
              type="button"
              onClick={() => setBasemapStyle('dark_all')}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                basemapStyle === 'dark_all'
                  ? 'bg-[#F2B866] text-[#071120] font-bold'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Dark
            </button>
            <button
              type="button"
              onClick={() => setBasemapStyle('voyager')}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                basemapStyle === 'voyager'
                  ? 'bg-[#F2B866] text-[#071120] font-bold'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Voyager
            </button>
          </div>

          {/* Precipitation Intensity Overlay Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !showPrecipitation;
              setShowPrecipitation(next);
              if (!next) setIsPlaying(false);
            }}
            aria-pressed={showPrecipitation}
            className={`px-3 py-1.5 rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] border flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              showPrecipitation
                ? 'bg-[#38BDF8]/20 border-[#38BDF8]/70 text-white'
                : 'bg-white/[0.06] border-white/15 text-white/65 hover:text-white hover:border-white/30'
            }`}
          >
            <CloudRain className={`w-3.5 h-3.5 ${showPrecipitation ? 'text-[#38BDF8]' : 'text-white/55'}`} />
            <span>Precipitation {showPrecipitation ? 'On' : 'Off'}</span>
          </button>

          {/* Fly to User's Current GPS Location */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={isLocatingMap}
            className="px-3 py-1.5 rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 hover:border-[#38BDF8]/60 text-white/85 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            title="Show and center on your current GPS location"
          >
            {isLocatingMap ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5 text-[#38BDF8]" />
            )}
            <span>My Location</span>
          </button>

          {/* Recenter on Selected City */}
          <button
            type="button"
            onClick={handleRecenterSelected}
            className="px-2.5 py-1.5 rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 hover:border-[#F2B866]/60 text-white/80 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title={`Recenter on ${location.name}`}
          >
            <Crosshair className="w-3.5 h-3.5 text-[#F2B866]" />
            <span className="hidden sm:inline">{location.name}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('locations')}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F2B866] hover:text-white transition-colors cursor-pointer px-1.5 whitespace-nowrap shrink-0"
          >
            Dossier →
          </button>
        </div>
      </div>

      {/* Interactive Dark-Themed Leaflet Map Container */}
      <div
        className={`relative w-full h-[360px] sm:h-[420px] rounded-xl overflow-hidden border border-white/14 bg-[#070E1A] dark-radar-map z-0 ${
          basemapStyle === 'voyager' ? 'is-voyager' : ''
        }`}
      >
        <MapContainer
          center={[location.latitude, location.longitude]}
          zoom={7}
          minZoom={2}
          maxZoom={18}
          zoomControl={false}
          scrollWheelZoom={true}
          className="w-full h-full z-0"
        >
          <ZoomControl position="topright" />

          <MapViewportController
            center={mapTarget.center}
            zoom={mapTarget.zoom}
            flyTrigger={mapTarget.trigger}
          />

          {/* CARTO Direct CDN Basemap (works on static hosts like Vercel & Node servers) with OSM fallback */}
          <TileLayer
            key={`basemap-${tileProvider}-${basemapStyle}`}
            url={
              tileProvider === 'carto'
                ? CARTO_TILE_URLS[basemapStyle]
                : OSM_FALLBACK_TILE_URL
            }
            subdomains={tileProvider === 'carto' ? 'abcd' : 'abc'}
            maxZoom={19}
            className={
              basemapStyle === 'dark_all'
                ? tileProvider === 'carto'
                  ? 'carto-dark-tiles'
                  : 'osm-dark-fallback-tiles'
                : ''
            }
            attribution="&copy; OpenStreetMap &copy; CARTO"
            eventHandlers={
              tileProvider === 'carto'
                ? {
                    tileload: () => {
                      tileLoadStatsRef.current.loaded += 1;
                    },
                    tileerror: () => {
                      tileLoadStatsRef.current.errors += 1;
                      if (
                        tileLoadStatsRef.current.loaded === 0 &&
                        tileLoadStatsRef.current.errors >= 3
                      ) {
                        setTileProvider('osm');
                      }
                    },
                  }
                : undefined
            }
          />

          {/* Live Precipitation Intensity Radar Layer (Toggleable) */}
          {showPrecipitation && activeRadarTileUrl && (
            <TileLayer
              key={activeRadarTileUrl}
              url={activeRadarTileUrl}
              opacity={radarOpacity}
              maxNativeZoom={7}
              maxZoom={18}
              zIndex={400}
              attribution="Radar &copy; RainViewer"
            />
          )}

          {/* Selected Location Marker (also represents Current Location when GPS matches) */}
          <Marker position={[location.latitude, location.longitude]} icon={selectedIcon}>
            <Popup>
              <div className="space-y-1.5 min-w-[165px]">
                <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#F2B866]">
                  {hasDistinctUserMarker ? 'Selected Forecast' : 'Current Location'}
                </div>
                <div className="font-display text-lg font-semibold text-white leading-tight">
                  {location.name}
                </div>
                <div className="font-mono text-xs text-white/90 tabular-nums">
                  {formatTemperature(current.temperature, unit)} · {weatherDetails.label}
                </div>
                <div className="font-mono text-[10px] text-white/60 tabular-nums pt-1 border-t border-white/12">
                  Precip {current.rain.toFixed(1)} mm · Wind {Math.round(current.windSpeed)} km/h
                </div>
              </div>
            </Popup>
          </Marker>

          {/* Subtle Coverage Ring Around Selected Location */}
          <Circle
            center={[location.latitude, location.longitude]}
            radius={12000}
            pathOptions={{
              color: '#F2B866',
              weight: 1,
              opacity: 0.35,
              fillColor: '#F2B866',
              fillOpacity: 0.06,
            }}
          />

          {/* Distinct User Current GPS Location Marker & Accuracy Circle */}
          {userCoordinates && hasDistinctUserMarker && (
            <>
              <Marker
                position={[userCoordinates.latitude, userCoordinates.longitude]}
                icon={userIcon}
              >
                <Popup>
                  <div className="space-y-1.5 min-w-[165px]">
                    <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#38BDF8]">
                      Your GPS Location
                    </div>
                    <div className="font-mono text-[11px] text-white/90 tabular-nums">
                      {formatCoordinates(userCoordinates.latitude, userCoordinates.longitude)}
                    </div>
                    <button
                      type="button"
                      onClick={() => requestCurrentLocation()}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-md bg-[#38BDF8] text-[#071120] font-mono text-[10px] font-bold uppercase tracking-[0.08em] cursor-pointer"
                    >
                      Load Local Forecast
                    </button>
                  </div>
                </Popup>
              </Marker>
              <Circle
                center={[userCoordinates.latitude, userCoordinates.longitude]}
                radius={Math.min(18000, Math.max(1500, userCoordinates.accuracy || 3000))}
                pathOptions={{
                  color: '#38BDF8',
                  weight: 1,
                  opacity: 0.5,
                  fillColor: '#38BDF8',
                  fillOpacity: 0.1,
                }}
              />
            </>
          )}

          {/* Secondary Markers for Saved Cities */}
          {otherFavorites.map((fav) => (
            <Marker
              key={fav.id}
              position={[fav.latitude, fav.longitude]}
              icon={favoriteIcon}
            >
              <Popup>
                <div className="space-y-1.5 min-w-[140px]">
                  <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/55">
                    Saved Location
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {fav.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLocation(fav)}
                    className="w-full px-2.5 py-1 rounded-md bg-[#F2B866] text-[#071120] font-mono text-[10px] font-bold uppercase tracking-[0.08em] cursor-pointer"
                  >
                    View Weather
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Subtle Floating Loading / Error Indicator */}
        {isLoadingRadar && showPrecipitation && (
          <div className="absolute top-3 left-3 z-[450] px-2.5 py-1 rounded-lg bg-[#071120]/85 border border-white/15 backdrop-blur-md font-mono text-[10px] text-white/80 flex items-center gap-1.5 pointer-events-none">
            <Loader2 className="w-3 h-3 animate-spin text-[#38BDF8]" />
            <span>Syncing live radar...</span>
          </div>
        )}
      </div>

      {/* Bottom Telemetry Strip: Precipitation Timeline, Opacity & Intensity Scale Legend */}
      <div className="pt-2 border-t border-white/12 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Playback & Frame Scrubber when Precipitation Radar is ON */}
        <div className="flex flex-wrap items-center gap-3">
          {showPrecipitation && radarFrames.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/16 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                title={isPlaying ? 'Pause radar animation' : 'Play precipitation radar loop'}
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 text-[#38BDF8]" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-[#F2B866] fill-current" />
                )}
              </button>

              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, radarFrames.length - 1)}
                  value={frameIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setFrameIndex(Number(e.target.value));
                  }}
                  aria-label="Radar time frame"
                  className="w-28 sm:w-36 accent-[#38BDF8] cursor-pointer"
                />
                <span className="font-mono text-[10px] text-white/75 tabular-nums whitespace-nowrap">
                  {activeFrame ? formatRadarTimestamp(activeFrame.time, timezone) : '--'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 pl-2 border-l border-white/12">
                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/50">
                  Opacity
                </span>
                <input
                  type="range"
                  min={30}
                  max={90}
                  value={Math.round(radarOpacity * 100)}
                  onChange={(e) => setRadarOpacity(Number(e.target.value) / 100)}
                  aria-label="Precipitation overlay opacity"
                  className="w-16 accent-[#F2B866] cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={fetchRadarFrames}
                className="p-1.5 text-white/50 hover:text-white transition-colors cursor-pointer"
                title="Refresh radar frames"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRadar ? 'animate-spin' : ''}`} />
              </button>
            </>
          ) : (
            <span className="font-mono text-[10px] text-white/55">
              {radarError
                ? radarError
                : showPrecipitation
                ? 'Loading live precipitation intensity frames...'
                : 'Precipitation intensity overlay hidden — toggle above to enable live radar.'}
            </span>
          )}

          {geoMessage && (
            <span className="font-mono text-[10px] text-[#F2B866]">{geoMessage}</span>
          )}
        </div>

        {/* Right: Calibrated Precipitation Intensity Scale Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-white/65">
          <div className="flex items-center gap-2">
            <span className="uppercase tracking-[0.1em] text-white/50">Intensity</span>
            <div className="flex items-center gap-1">
              <span>Light</span>
              <div
                className="w-24 sm:w-28 h-2 rounded-full border border-white/12"
                style={{
                  background:
                    'linear-gradient(90deg, #38BDF8 0%, #2563EB 32%, #FACC15 62%, #F97316 82%, #EF4444 100%)',
                }}
              />
              <span>Heavy</span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.1em] text-white/60">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F2B866]" />
              Forecast
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              GPS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

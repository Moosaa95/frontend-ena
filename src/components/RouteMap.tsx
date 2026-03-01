import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { TripResult } from '../api/tripApi';

interface RouteMapProps {
    data: TripResult;
}

const ICON_CONFIGS: Record<string, { color: string; emoji: string }> = {
    current: { color: '#3b82f6', emoji: '📍' },
    pickup: { color: '#22c55e', emoji: '📦' },
    dropoff: { color: '#ef4444', emoji: '🏁' },
    fuel: { color: '#f59e0b', emoji: '⛽' },
    rest: { color: '#8b5cf6', emoji: '🛏️' },
    break: { color: '#06b6d4', emoji: '☕' },
};

function createIcon(emoji: string, color: string) {
    return L.divIcon({
        html: `<div style="
      background: ${color};
      width: 32px; height: 32px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 16px;
      border: 2px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">${emoji}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        className: '',
    });
}

export default function RouteMap({ data }: RouteMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<L.Map | null>(null);

    useEffect(() => {
        if (!mapRef.current) return;

        // Clean up existing map
        if (mapInstance.current) {
            mapInstance.current.remove();
            mapInstance.current = null;
        }

        const map = L.map(mapRef.current, {
            zoomControl: true,
            scrollWheelZoom: true,
        });
        mapInstance.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18,
        }).addTo(map);

        // Draw route polyline from GeoJSON
        if (data.route.geometry) {
            const coords: [number, number][] = data.route.geometry.coordinates.map(
                (c: number[]) => [c[1], c[0]] as [number, number]
            );

            L.polyline(coords, {
                color: '#6366f1',
                weight: 4,
                opacity: 0.85,
                smoothFactor: 1,
            }).addTo(map);

            // Fit map to route bounds
            if (coords.length > 0) {
                map.fitBounds(L.latLngBounds(coords), { padding: [40, 40] });
            }
        }

        // Add location markers
        const { current, pickup, dropoff } = data.locations;

        const addMarker = (loc: { lat: number; lon: number; display_name: string }, type: string) => {
            const cfg = ICON_CONFIGS[type] || ICON_CONFIGS.current;
            L.marker([loc.lat, loc.lon], { icon: createIcon(cfg.emoji, cfg.color) })
                .addTo(map)
                .bindPopup(`<strong>${type.charAt(0).toUpperCase() + type.slice(1)}</strong><br/>${loc.display_name}`);
        };

        addMarker(current, 'current');
        addMarker(pickup, 'pickup');
        addMarker(dropoff, 'dropoff');

        // Stop markers without coordinates are displayed in the schedule below

        return () => {
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, [data]);

    return (
        <div className="map-container">
            <div className="map-header">
                <h2>🗺️ Route Overview</h2>
                <div className="map-stats">
                    <span className="stat">
                        <strong>{data.route.total_distance_miles}</strong> miles
                    </span>
                    <span className="stat-divider">•</span>
                    <span className="stat">
                        <strong>{data.route.total_duration_hours}</strong> hrs drive time
                    </span>
                    <span className="stat-divider">•</span>
                    <span className="stat">
                        <strong>{data.daily_logs.length}</strong> {data.daily_logs.length === 1 ? 'day' : 'days'}
                    </span>
                </div>
            </div>
            <div ref={mapRef} className="map" />
            <div className="map-legend">
                {Object.entries(ICON_CONFIGS).map(([key, { color, emoji }]) => (
                    <span key={key} className="legend-item">
                        <span className="legend-dot" style={{ background: color }}>{emoji}</span>
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                    </span>
                ))}
            </div>
        </div>
    );
}

"use client";

import React, { useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";

interface LatLng {
  lat: number;
  lng: number;
}

interface LiveMapProps {
  center?: LatLng;
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  driverPos?: LatLng | null;
  driverType?: "BIKE" | "CAR";
  routeCoords?: [number, number][];
  onMapClick?: (latlng: LatLng) => void;
  className?: string;
}

const createPinIcon = (color: string, label: string) =>
  L.divIcon({
    className: "custom-pin",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${color};color:white;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.25);white-space:nowrap;border:2px solid white;">${label}</div>
      <div style="width:12px;height:12px;background:${color};border:2.5px solid white;border-radius:999px;margin-top:2px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });

const createDriverIcon = (type: "BIKE" | "CAR") =>
  L.divIcon({
    className: "driver-pin",
    html: `<div style="transform:translate(-50%,-50%);width:38px;height:38px;border-radius:999px;background:#059669;border:3px solid white;box-shadow:0 6px 16px rgba(5,150,105,0.45);display:flex;align-items:center;justify-content:center;color:white;font-size:18px;">
      ${type === "CAR" ? "🚗" : "🛵"}
    </div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });

function MapBoundsController({
  pickup,
  dropoff,
  driverPos,
  center,
}: {
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  driverPos?: LatLng | null;
  center: LatLng;
}) {
  const map = useMap();

  useEffect(() => {
    const points: [number, number][] = [];
    if (pickup) points.push([pickup.lat, pickup.lng]);
    if (dropoff) points.push([dropoff.lat, dropoff.lng]);
    if (driverPos) points.push([driverPos.lat, driverPos.lng]);

    if (points.length >= 2) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else if (points.length === 1) {
      map.flyTo(points[0], 15, { duration: 0.6 });
    } else {
      map.setView([center.lat, center.lng], 14);
    }
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, map]);

  return null;
}

function MapClickHandler({ onClick }: { onClick?: (latlng: LatLng) => void }) {
  useMapEvents({
    click(e) {
      if (onClick) {
        onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
}

/**
 * Smoothly interpolates driver marker position using requestAnimationFrame
 */
function SmoothDriverMarker({
  position,
  type,
}: {
  position: LatLng;
  type: "BIKE" | "CAR";
}) {
  const markerRef = useRef<L.Marker | null>(null);
  const prevPosRef = useRef<LatLng>(position);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const start = prevPosRef.current;
    const end = position;
    if (start.lat === end.lat && start.lng === end.lng) return;

    const duration = 1000;
    const startTime = performance.now();
    let frameId: number;

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const lat = start.lat + (end.lat - start.lat) * eased;
      const lng = start.lng + (end.lng - start.lng) * eased;
      marker.setLatLng([lat, lng]);

      if (t < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        prevPosRef.current = end;
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [position.lat, position.lng]);

  return (
    <Marker
      ref={markerRef}
      position={[position.lat, position.lng]}
      icon={createDriverIcon(type)}
    />
  );
}

export default function LiveMap({
  center = { lat: -6.1944, lng: 106.8229 },
  pickup,
  dropoff,
  driverPos,
  driverType = "BIKE",
  routeCoords = [],
  onMapClick,
  className = "h-full w-full",
}: LiveMapProps) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={14}
      zoomControl={false}
      className={className}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapBoundsController
        pickup={pickup}
        dropoff={dropoff}
        driverPos={driverPos}
        center={center}
      />
      <MapClickHandler onClick={onMapClick} />

      {routeCoords.length > 1 && (
        <Polyline
          positions={routeCoords}
          pathOptions={{
            color: "#059669",
            weight: 5,
            opacity: 0.85,
            lineCap: "round",
            lineJoin: "round",
          }}
        />
      )}

      {pickup && (
        <Marker
          position={[pickup.lat, pickup.lng]}
          icon={createPinIcon("#059669", "Jemput")}
        />
      )}

      {dropoff && (
        <Marker
          position={[dropoff.lat, dropoff.lng]}
          icon={createPinIcon("#e11d48", "Tujuan")}
        />
      )}

      {driverPos && <SmoothDriverMarker position={driverPos} type={driverType} />}
    </MapContainer>
  );
}

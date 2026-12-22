export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][]; // [lat, lng]
}

export interface NominatimPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export async function searchAddressNominatim(
  query: string
): Promise<NominatimPlace[]> {
  if (!query || query.trim().length < 3) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    query + ", Indonesia"
  )}&limit=5&addressdetails=1`;

  const res = await fetch(url, {
    headers: {
      "Accept-Language": "id",
    },
  });
  if (!res.ok) return [];
  return res.json();
}

export async function reverseGeocodeNominatim(
  lat: number,
  lng: number
): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      headers: { "Accept-Language": "id" },
    });
    if (!res.ok) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const data = await res.json();
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

export async function fetchOsrmRoute(
  start: LatLng,
  end: LatLng
): Promise<RouteResult> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("OSRM failed");
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) throw new Error("No route found");

    const coordinates: [number, number][] = route.geometry.coordinates.map(
      (c: [number, number]) => [c[1], c[0]]
    );

    return {
      distanceKm: Math.max(0.5, Number((route.distance / 1000).toFixed(2))),
      durationMin: Math.max(2, Math.ceil(route.duration / 60)),
      coordinates,
    };
  } catch {
    // Fallback Haversine straight-line route with intermediate points
    const R = 6371;
    const dLat = ((end.lat - start.lat) * Math.PI) / 180;
    const dLon = ((end.lng - start.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((start.lat * Math.PI) / 180) *
        Math.cos((end.lat * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = Math.max(0.8, Number((R * c * 1.25).toFixed(2)));
    const durationMin = Math.max(3, Math.ceil(distanceKm * 3));

    const steps = 20;
    const coordinates: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      coordinates.push([
        start.lat + (end.lat - start.lat) * t,
        start.lng + (end.lng - start.lng) * t,
      ]);
    }

    return { distanceKm, durationMin, coordinates };
  }
}

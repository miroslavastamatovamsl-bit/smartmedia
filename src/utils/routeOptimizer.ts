import type { Billboard } from '../types/billboard';

export interface RouteStop {
  order: number;
  billboard: Billboard;
  distanceFromPrevKm: number;
}

export interface OptimizedRoute {
  stops: RouteStop[];
  totalDistanceKm: number;
  estimatedTimeMin: number;
  googleMapsUrl: string;
}

export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function optimizeRoute(
  billboards: Billboard[],
  startPoint: { lat: number; lng: number } = { lat: 42.497, lng: 27.472 }
): OptimizedRoute {
  if (billboards.length === 0) {
    return { stops: [], totalDistanceKm: 0, estimatedTimeMin: 0, googleMapsUrl: '' };
  }

  const unvisited = [...billboards];
  const stops: RouteStop[] = [];
  let currentLat = startPoint.lat;
  let currentLng = startPoint.lng;
  let totalDistance = 0;
  let order = 1;

  while (unvisited.length > 0) {
    let nearestIndex = 0;
    let minDistance = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const dist = calculateDistanceKm(currentLat, currentLng, unvisited[i].lat, unvisited[i].lng);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIndex = i;
      }
    }

    const nextBillboard = unvisited.splice(nearestIndex, 1)[0];
    totalDistance += minDistance;
    stops.push({
      order: order++,
      billboard: nextBillboard,
      distanceFromPrevKm: Number(minDistance.toFixed(1))
    });

    currentLat = nextBillboard.lat;
    currentLng = nextBillboard.lng;
  }

  const drivingTimeMin = Math.round((totalDistance / 45) * 60);
  const serviceTimeMin = stops.length * 15;
  const totalTimeMin = drivingTimeMin + serviceTimeMin;

  const originStr = `${startPoint.lat},${startPoint.lng}`;
  const destinationStr = `${stops[stops.length - 1].billboard.lat},${stops[stops.length - 1].billboard.lng}`;
  const waypointsStr = stops
    .slice(0, stops.length - 1)
    .map((s) => `${s.billboard.lat},${s.billboard.lng}`)
    .join('|');

  const googleMapsUrl = waypointsStr
    ? `https://www.google.com/maps/dir/?api=1&origin=${originStr}&destination=${destinationStr}&waypoints=${waypointsStr}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&origin=${originStr}&destination=${destinationStr}&travelmode=driving`;

  return {
    stops,
    totalDistanceKm: Number(totalDistance.toFixed(1)),
    estimatedTimeMin: totalTimeMin,
    googleMapsUrl
  };
}

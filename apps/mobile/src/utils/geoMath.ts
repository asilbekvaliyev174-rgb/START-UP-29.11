/** Offline WGS84 GPS Perimeter -> GeoJSON Polygon & Hectares Calculator. */

export interface GpsPoint {
  lat: number;
  lon: number;
  timestamp: number;
}

const EARTH_RADIUS_M = 6371008.8;

/** Compute parcel area in hectares using spherical excess / projected Shoelace formula. */
export function computeAreaHectares(points: GpsPoint[]): number {
  if (points.length < 3) return 0;
  const meanLatRad =
    (points.reduce((acc, p) => acc + p.lat, 0) / points.length) * (Math.PI / 180);
  const mPerDegLat = (Math.PI / 180) * EARTH_RADIUS_M;
  const mPerDegLon = mPerDegLat * Math.cos(meanLatRad);

  let area2 = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    const x1 = points[i].lon * mPerDegLon;
    const y1 = points[i].lat * mPerDegLat;
    const x2 = points[j].lon * mPerDegLon;
    const y2 = points[j].lat * mPerDegLat;
    area2 += x1 * y2 - x2 * y1;
  }
  const areaM2 = Math.abs(area2) / 2;
  return Number((areaM2 / 10000).toFixed(2));
}

/** Convert recorded GPS waypoints into a valid closed RFC 7946 GeoJSON Feature. */
export function buildParcelGeoJSON(parcelId: string, points: GpsPoint[]) {
  if (points.length < 3) return null;
  const ring = points.map((p) => [p.lon, p.lat]);
  ring.push([points[0].lon, points[0].lat]); // close polygon ring
  return {
    type: "Feature",
    properties: {
      parcel_id: parcelId,
      area_ha: computeAreaHectares(points),
      recorded_offline: true,
    },
    geometry: {
      type: "Polygon",
      coordinates: [ring],
    },
  };
}

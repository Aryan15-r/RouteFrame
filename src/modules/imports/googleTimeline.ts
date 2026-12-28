export type TimelinePointKind = "track" | "visit" | "activity";

export interface TimelinePoint {
  id: string;
  latitude: number;
  longitude: number;
  timestamp: string | null;
  kind: TimelinePointKind;
  label: string;
  source: "phone" | "takeout-records" | "takeout-semantic";
  segmentId: string;
  accuracyMeters?: number;
}

export interface TimelineJourney {
  id: string;
  title: string;
  start: string | null;
  end: string | null;
  points: TimelinePoint[];
  distanceKm: number;
}

export interface TimelineImportResult {
  format: string;
  points: TimelinePoint[];
  visits: TimelinePoint[];
  journeys: TimelineJourney[];
  warnings: string[];
  skipped: number;
  dateRange: { start: string | null; end: string | null };
}

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

function parseCoordinatePair(value: unknown): { latitude: number; longitude: number } | null {
  if (isRecord(value)) {
    const lat = Number(value.latitude ?? value.lat ?? value.latE7);
    const lon = Number(value.longitude ?? value.lng ?? value.lon ?? value.lngE7);
    const scaleLat = "latE7" in value ? 10_000_000 : 1;
    const scaleLon = "lngE7" in value ? 10_000_000 : 1;
    return validCoordinates(lat / scaleLat, lon / scaleLon);
  }
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/^geo:/i, "").replace(/°/g, "");
  const match = normalized.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!match) return null;
  return validCoordinates(Number(match[1]), Number(match[2]));
}

function validCoordinates(latitude: number, longitude: number) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

function readLocation(value: unknown): { latitude: number; longitude: number } | null {
  if (!isRecord(value)) return parseCoordinatePair(value);
  const direct = parseCoordinatePair(value);
  if (direct) return direct;
  if (typeof value.latLng === "string") return parseCoordinatePair(value.latLng);
  if (typeof value.LatLng === "string") return parseCoordinatePair(value.LatLng);
  if (typeof value.placeLocation === "string") return parseCoordinatePair(value.placeLocation);
  if (isRecord(value.placeLocation)) {
    const nested = readLocation(value.placeLocation);
    if (nested) return nested;
  }
  if (isRecord(value.position)) {
    const nested = readLocation(value.position);
    if (nested) return nested;
  }
  if (isRecord(value.location)) {
    const nested = readLocation(value.location);
    if (nested) return nested;
  }
  if (typeof value.latitudeE7 === "number" && typeof value.longitudeE7 === "number") {
    return validCoordinates(value.latitudeE7 / 10_000_000, value.longitudeE7 / 10_000_000);
  }
  if (typeof value.latE7 === "number" && typeof value.lngE7 === "number") {
    return validCoordinates(value.latE7 / 10_000_000, value.lngE7 / 10_000_000);
  }
  return null;
}

function readTimestamp(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      const numeric = /^\\d{10,13}$/.test(value.trim()) ? Number(value.trim()) : null;
      const date = new Date(numeric === null ? value : (numeric > 10_000_000_000 ? numeric : numeric * 1000));
      if (Number.isFinite(date.getTime())) return date.toISOString();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      const millis = value > 10_000_000_000 ? value : value * 1000;
      const date = new Date(millis);
      if (Number.isFinite(date.getTime())) return date.toISOString();
    }
  }
  return null;
}

function readE7Location(value: unknown): { latitude: number; longitude: number } | null {
  if (!isRecord(value)) return null;
  if (typeof value.latitudeE7 === "number" && typeof value.longitudeE7 === "number") {
    return validCoordinates(value.latitudeE7 / 10_000_000, value.longitudeE7 / 10_000_000);
  }
  if (typeof value.latE7 === "number" && typeof value.lngE7 === "number") {
    return validCoordinates(value.latE7 / 10_000_000, value.lngE7 / 10_000_000);
  }
  return readLocation(value);
}

function makePoint(
  id: string,
  location: { latitude: number; longitude: number } | null,
  timestamp: string | null,
  kind: TimelinePointKind,
  label: string,
  source: TimelinePoint["source"],
  segmentId: string,
  accuracyMeters?: number,
): TimelinePoint | null {
  if (!location) return null;
  return { id, ...location, timestamp, kind, label, source, segmentId, ...(accuracyMeters !== undefined ? { accuracyMeters } : {}) };
}

function distanceKm(a: TimelinePoint, b: TimelinePoint): number {
  const rad = (degrees: number) => degrees * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function uniquePoints(points: TimelinePoint[]): TimelinePoint[] {
  const sorted = [...points].sort((a, b) => (a.timestamp ?? "").localeCompare(b.timestamp ?? ""));
  const result: TimelinePoint[] = [];
  for (const point of sorted) {
    const previous = result[result.length - 1];
    if (previous && previous.timestamp === point.timestamp &&
      Math.abs(previous.latitude - point.latitude) < 0.00005 &&
      Math.abs(previous.longitude - point.longitude) < 0.00005) continue;
    result.push(point);
  }
  return result;
}

function buildJourneys(points: TimelinePoint[]): TimelineJourney[] {
  const sorted = [...points].sort((a, b) => (a.timestamp ?? "").localeCompare(b.timestamp ?? ""));
  const groups: TimelinePoint[][] = [];
  for (const point of sorted) {
    const current = groups[groups.length - 1];
    const previous = current?.[current.length - 1];
    const gap = previous?.timestamp && point.timestamp
      ? new Date(point.timestamp).getTime() - new Date(previous.timestamp).getTime()
      : 0;
    const farJump = previous ? distanceKm(previous, point) > 500 : false;
    if (!current || (gap > 8 * 60 * 60 * 1000) || farJump) groups.push([point]);
    else current.push(point);
  }
  return groups.map((group, index) => {
    let distance = 0;
    for (let i = 1; i < group.length; i++) distance += distanceKm(group[i - 1], group[i]);
    const start = group[0]?.timestamp ?? null;
    const end = group[group.length - 1]?.timestamp ?? null;
    return { id: `journey-${index + 1}`, title: `Journey ${String(index + 1).padStart(2, "0")}`, start, end, points: group, distanceKm: distance };
  });
}

function extractPhoneSegments(root: unknown, warnings: string[]): TimelinePoint[] {
  const segments = Array.isArray(root) ? root : isRecord(root) ? asArray(root.semanticSegments) : [];
  const points: TimelinePoint[] = [];
  let skipped = 0;
  segments.forEach((item, segmentIndex) => {
    if (!isRecord(item)) return;
    const segmentId = `phone-${segmentIndex}`;
    const start = readTimestamp(item.startTime, item.startTimestamp, item.startTimestampMs);
    const visit = isRecord(item.visit) ? item.visit : null;
    if (visit) {
      const candidate = isRecord(visit.topCandidate) ? visit.topCandidate : {};
      const location = readLocation(candidate.placeLocation ?? visit.location ?? visit);
      const label = typeof candidate.semanticType === "string" ? candidate.semanticType.replaceAll("_", " ").toLowerCase() : "Visited place";
      const point = makePoint(`${segmentId}-visit`, location, start, "visit", label, "phone", segmentId);
      if (point) points.push(point); else skipped++;
    }
    const activity = isRecord(item.activity) ? item.activity : null;
    if (activity) {
      const candidate = isRecord(activity.topCandidate) ? activity.topCandidate : {};
      for (const [which, value] of [["start", activity.start], ["end", activity.end]] as const) {
        const location = readLocation(value);
        const time = readTimestamp(which === "start" ? item.startTime : item.endTime);
        const point = makePoint(`${segmentId}-activity-${which}`, location, time, "activity",
          typeof candidate.type === "string" ? candidate.type.replaceAll("_", " ").toLowerCase() : "Travel", "phone", segmentId);
        if (point) points.push(point);
      }
    }
    const path = asArray(item.timelinePath);
    path.forEach((pathItem, pointIndex) => {
      if (!isRecord(pathItem)) return;
      const location = readLocation(pathItem.point ?? pathItem);
      const offset = Number(pathItem.durationMinutesOffsetFromStartTime);
      const offsetTime = start && Number.isFinite(offset) ? new Date(new Date(start).getTime() + offset * 60_000).toISOString() : null;
      const timestamp = readTimestamp(pathItem.time, offsetTime);
      const point = makePoint(`${segmentId}-path-${pointIndex}`, location, timestamp ?? start, "track", "GPS track point", "phone", segmentId);
      if (point) points.push(point); else skipped++;
    });
  });

  if (isRecord(root) && points.length === 0) {
    const rawSignals = asArray(root.rawSignals);
    rawSignals.forEach((signal, index) => {
      if (!isRecord(signal)) return;
      const location = readLocation(signal.position ?? signal);
      const timestamp = readTimestamp(signal.timestamp, signal.timestampMs, signal.time);
      const accuracy = typeof signal.accuracyMeters === "number" ? signal.accuracyMeters : undefined;
      const point = makePoint(`raw-${index}`, location, timestamp, "track", "Raw location point", "phone", "raw-signals", accuracy);
      if (point) points.push(point); else skipped++;
    });
    if (rawSignals.length && points.length) warnings.push("No semantic journey points were found, so RouteFrame used raw GPS signals instead.");
  }
  if (skipped) warnings.push(`${skipped.toLocaleString()} entries were skipped because they did not contain usable coordinates.`);
  return points;
}

function extractRecords(root: unknown, warnings: string[]): TimelinePoint[] {
  if (!isRecord(root)) return [];
  const locations = asArray(root.locations);
  let skipped = 0;
  const points = locations.flatMap((item, index) => {
    if (!isRecord(item)) return [];
    const location = readE7Location(item);
    const timestamp = readTimestamp(item.timestamp, item.timestampMs);
    const point = makePoint(`record-${index}`, location, timestamp, "track", "Location record", "takeout-records", "records");
    if (!point) skipped++;
    else if (typeof item.accuracy === "number") point.accuracyMeters = item.accuracy;
    return point ? [point] : [];
  });
  if (skipped) warnings.push(`${skipped.toLocaleString()} legacy location records were skipped.`);
  return points;
}

function extractLegacySemantic(root: unknown, warnings: string[]): TimelinePoint[] {
  if (!isRecord(root)) return [];
  const objects = asArray(root.timelineObjects);
  const points: TimelinePoint[] = [];
  let skipped = 0;
  objects.forEach((item, index) => {
    if (!isRecord(item)) return;
    const segmentId = `semantic-${index}`;
    const visit = isRecord(item.placeVisit) ? item.placeVisit : null;
    if (visit) {
      const location = readE7Location(visit.location);
      const duration = isRecord(visit.duration) ? visit.duration : {};
      const timestamp = readTimestamp(duration.startTimestamp, duration.startTimestampMs);
      const name = isRecord(visit.location) && typeof visit.location.name === "string" ? visit.location.name : "Visited place";
      const point = makePoint(`${segmentId}-visit`, location, timestamp, "visit", name, "takeout-semantic", segmentId);
      if (point) points.push(point); else skipped++;
    }
    const activity = isRecord(item.activitySegment) ? item.activitySegment : null;
    if (activity) {
      const startLocation = readE7Location(activity.startLocation);
      const endLocation = readE7Location(activity.endLocation);
      const duration = isRecord(activity.duration) ? activity.duration : {};
      const start = readTimestamp(duration.startTimestamp, duration.startTimestampMs);
      const end = readTimestamp(duration.endTimestamp, duration.endTimestampMs);
      const mode = typeof activity.activityType === "string" ? activity.activityType.replaceAll("_", " ").toLowerCase() : "Travel";
      for (const [kind, location, timestamp] of [["start", startLocation, start], ["end", endLocation, end]] as const) {
        const point = makePoint(`${segmentId}-${kind}`, location, timestamp, "activity", mode, "takeout-semantic", segmentId);
        if (point) points.push(point); else skipped++;
      }
      const waypointPath = isRecord(activity.waypointPath) ? asArray(activity.waypointPath.waypoints) : [];
      const simplifiedPath = isRecord(activity.simplifiedRawPath) ? asArray(activity.simplifiedRawPath.points) : [];
      [...waypointPath, ...simplifiedPath].forEach((waypoint, waypointIndex) => {
        const point = makePoint(`${segmentId}-waypoint-${waypointIndex}`, readE7Location(waypoint), start, "track", "Route waypoint", "takeout-semantic", segmentId);
        if (point) points.push(point);
      });
    }
  });
  if (skipped) warnings.push(`${skipped.toLocaleString()} legacy semantic entries were skipped.`);
  return points;
}

export function parseGoogleTimeline(input: unknown): TimelineImportResult {
  const warnings: string[] = [];
  let format = "Unknown Google Timeline format";
  let extracted: TimelinePoint[] = [];

  if (Array.isArray(input) || (isRecord(input) && (Array.isArray(input.semanticSegments) || Array.isArray(input.rawSignals)))) {
    format = "Google Timeline · phone export";
    extracted = extractPhoneSegments(input, warnings);
  } else if (isRecord(input) && Array.isArray(input.locations)) {
    format = "Google Takeout · Records.json";
    extracted = extractRecords(input, warnings);
  } else if (isRecord(input) && Array.isArray(input.timelineObjects)) {
    format = "Google Takeout · Semantic Location History";
    extracted = extractLegacySemantic(input, warnings);
  } else {
    throw new Error("This JSON doesn't match a supported Google Timeline export. We support phone Timeline exports, Records.json, and Semantic Location History JSON files.");
  }

  const points = uniquePoints(extracted);
  if (!points.length) throw new Error("We recognized the file structure, but couldn't find usable latitude/longitude points. Try exporting Timeline data again or check that this is the correct JSON file.");
  const visits = points.filter((point) => point.kind === "visit");
  const journeys = buildJourneys(points);
  const dates = points.map((point) => point.timestamp).filter((value): value is string => value !== null).sort();
  if (!dates.length) warnings.push("No timestamps were found. RouteFrame can show the coordinates, but chronological journey grouping may be limited.");
  if (!visits.length) warnings.push("No visited-place records were found. The route preview will use recorded GPS points only.");
  return {
    format,
    points,
    visits,
    journeys,
    warnings,
    skipped: Math.max(0, extracted.length - points.length),
    dateRange: { start: dates[0] ?? null, end: dates[dates.length - 1] ?? null },
  };
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString(undefined, { maximumFractionDigits: 1 })} km`;
}

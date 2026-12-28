import { describe, expect, it } from "vitest";
import { parseGoogleTimeline } from "./googleTimeline";

describe("parseGoogleTimeline", () => {
  it("parses Android semantic segments, visits and route points", () => {
    const result = parseGoogleTimeline({
      semanticSegments: [
        {
          startTime: "2025-01-02T09:00:00.000+05:30",
          visit: { topCandidate: { semanticType: "INFERRED_PLACE", placeLocation: { latLng: "28.6139°, 77.2090°" } } },
        },
        {
          startTime: "2025-01-02T10:00:00.000+05:30",
          timelinePath: [
            { point: "28.6139°, 77.2090°", time: "2025-01-02T10:00:00.000+05:30" },
            { point: "27.1767°, 78.0081°", time: "2025-01-02T11:00:00.000+05:30" },
          ],
        },
      ],
    });
    expect(result.format).toContain("phone export");
    expect(result.points).toHaveLength(3);
    expect(result.visits).toHaveLength(1);
    expect(result.journeys.length).toBeGreaterThan(0);
    expect(result.points[0].latitude).toBeCloseTo(28.6139);
  });

  it("parses iPhone-style geo coordinates and minute offsets", () => {
    const result = parseGoogleTimeline([{
      startTime: "2025-05-01T08:00:00Z",
      timelinePath: [
        { point: "geo:19.0760,72.8777", durationMinutesOffsetFromStartTime: "5" },
        { point: "geo:18.5204,73.8567", durationMinutesOffsetFromStartTime: "65" },
      ],
    }]);
    expect(result.points).toHaveLength(2);
    expect(result.points[1].timestamp).toBe("2025-05-01T09:05:00.000Z");
  });

  it("parses older Google Takeout Records.json E7 coordinates", () => {
    const result = parseGoogleTimeline({
      locations: [
        { latitudeE7: 286139000, longitudeE7: 772090000, timestampMs: "1735800000000" },
      ],
    });
    expect(result.format).toContain("Records.json");
    expect(result.points[0].latitude).toBeCloseTo(28.6139);
    expect(result.points[0].longitude).toBeCloseTo(77.209);
  });

  it("rejects unrelated JSON with a useful error", () => {
    expect(() => parseGoogleTimeline({ hello: "world" })).toThrow("doesn't match a supported Google Timeline export");
  });
});

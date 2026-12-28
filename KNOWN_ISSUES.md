# Known issues

- The current import screen performs only basic file-type/content validation. It does not yet parse journeys.
- Apple export compatibility is not implemented; support will be limited to explicitly tested formats.
- The hero map is a visual illustration, not a live geographic map.
- No map animation or video export exists yet.
- External Google Fonts and the illustrative Unsplash image require internet access.

- Journey detection is currently heuristic: an 8-hour time gap or a location jump above 500 km starts a new group. Users cannot edit groups yet.
- Route preview is a coordinate plot, not a geographic basemap. MapLibre integration is a later phase.
- Older Takeout Semantic Location History support extracts visits, activity endpoints and available waypoint paths; format variants not covered by fixtures may need adjustments.
- Very large JSON files are read as a single browser string and parsed in memory. Streaming/worker-based parsing is still needed for very large histories.
- GPX, CSV and Apple imports are listed as planned sources but are not active yet.

# Progress

## 2026-12-28 — Initial foundation

- Created Vite + React + TypeScript project scaffold.
- Added RouteFrame cinematic landing page.
- Added responsive navigation and product overview.
- Added import workspace UI.
- Added local file selection, drag-and-drop, basic JSON/GPX/CSV checks.
- No travel parsing, map rendering, journey detection, or video export is implemented yet.

## Next
Install dependencies, run the production build, then implement and test the import adapters.

## 2026-12-28 — Google Timeline import milestone

- Added a local Google Timeline JSON parser for current phone exports (Android and iPhone-shaped JSON).
- Added support for older Google Takeout `Records.json` and monthly Semantic Location History JSON.
- Extracts place visits, activity endpoints, timeline path points, and raw GPS signals as a fallback.
- Normalizes coordinates and timestamps, removes near-identical same-time points, estimates journeys, and calculates approximate route distance.
- Connected the import screen to the parser and added a coordinate-based route preview, date range, point/place counts, journey list, and import warnings.
- Added parser tests for Android, iPhone, legacy Records.json, and invalid input.
- Added GitHub Actions verification for production build and tests.

## Validation status

The parser tests and production build are configured in GitHub Actions. They have **not yet been confirmed as passing** from this session.

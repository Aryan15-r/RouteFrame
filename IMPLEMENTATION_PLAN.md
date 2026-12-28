# RouteFrame implementation plan

## Phase 1 — Foundation
- [x] Repository initialized
- [x] React + TypeScript + Vite scaffold
- [x] Cinematic landing page and responsive design
- [x] Import workspace shell with local file selection and basic validation
- [ ] Install dependencies and run production build
- [ ] Browser QA at desktop and mobile widths

## Phase 2 — Import engine
- [x] Google Timeline JSON adapter (Android/iPhone phone exports and older Takeout shapes; tests added)
- [ ] GPX parser
- [ ] CSV parser with column mapping
- [ ] Apple export format discovery and adapters
- [ ] Normalized journey model and validation

## Phase 3 — Journey editor
- [ ] Stop and trip detection
- [ ] Editable journey timeline
- [ ] IndexedDB project persistence

## Phase 4 — Map engine
- [ ] MapLibre map integration and attribution
- [ ] Route rendering and camera controls
- [ ] Great-circle interpolation

## Phase 5 — Cinematic animation
- [ ] Deterministic animation timeline
- [ ] Camera transitions, route drawing, moving markers
- [ ] Destination cards and final overview

## Phase 6 — Customization
- [ ] Route, map, typography and duration controls
- [ ] Photo and audio support

## Phase 7 — Video export
- [ ] Capability detection
- [ ] WebCodecs and MP4 muxing
- [ ] MediaRecorder fallback
- [ ] Progress, cancellation and export QA

## Phase 8 — Quality assurance
- [ ] Automated tests
- [ ] Real sample import tests
- [ ] Long-journey and memory testing
- [ ] Responsive and browser compatibility checks

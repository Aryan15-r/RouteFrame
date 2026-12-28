# Technical decisions

- **No backend by default:** travel history is sensitive and should remain local.
- **React + TypeScript + Vite:** lightweight frontend foundation.
- **Import adapters:** each file format is parsed independently into one normalized model.
- **MapLibre:** geographic map rendering with explicit tile-provider attribution.
- **Three.js:** reserved for globe and advanced 3D presentation where useful.
- **GSAP:** deterministic animation timeline.
- **IndexedDB:** local project persistence.
- **WebCodecs + MP4 muxing:** primary export path when browser capabilities permit; MediaRecorder fallback with clear limitations.
- **No Google Maps scraping or unofficial Timeline API.**

# RouteFrame

**Your journey. Reimagined.**

RouteFrame is a privacy-first, browser-based cinematic travel film studio. Import travel history, turn it into editable journeys, preview animated routes, and export a 1080p video.

## Development

```bash
npm install
npm run dev
```

## Current status

The first Google Timeline import milestone is implemented: the browser can parse supported phone exports and older Takeout JSON locally, extract coordinates and visits, estimate journey groups, and show an initial route plot. GPX/CSV/Apple adapters, geographic basemaps, editable journeys, cinematic animation, and video export remain future milestones.

## Privacy

Travel files are processed locally in the browser. RouteFrame does not require an account or upload location history to a server.

## Planned imports

- Google Maps Timeline JSON
- GPX
- CSV
- Supported Apple location-history exports
- Manual destinations

## License

TBD.

import { useCallback, useRef, useState } from "react";
import { formatDistance, parseGoogleTimeline, type TimelineImportResult, type TimelinePoint } from "./modules/imports/googleTimeline";
import { ArrowDownRight, ArrowRight, Check, ChevronRight, CircleHelp, CloudUpload, Compass, FileJson, Film, FolderOpen, Globe2, LockKeyhole, MapPin, Menu, Play, Route, ShieldCheck, Upload, X } from "lucide-react";

type ImportFile = { name: string; size: number; kind: string };

const formats = [
  { label: "Google Maps Timeline", detail: "JSON export", ext: ".json", icon: FileJson },
  { label: "GPX track", detail: "Coming in the next milestone", ext: ".gpx", icon: Route },
  { label: "CSV locations", detail: "Coming in the next milestone", ext: ".csv", icon: FolderOpen },
  { label: "Apple location data", detail: "Format support under evaluation", ext: ".json", icon: Compass },
];


function RoutePreview({ points }: { points: TimelinePoint[] }) {
  const routePoints = points.filter((point) => point.kind !== "visit");
  const source = routePoints.length ? routePoints : points;
  const stride = Math.max(1, Math.ceil(source.length / 1800));
  const sampled = source.filter((_, index) => index % stride === 0);
  const bounds = points.reduce((value, point) => ({
    minLat: Math.min(value.minLat, point.latitude),
    maxLat: Math.max(value.maxLat, point.latitude),
    minLon: Math.min(value.minLon, point.longitude),
    maxLon: Math.max(value.maxLon, point.longitude),
  }), { minLat: Infinity, maxLat: -Infinity, minLon: Infinity, maxLon: -Infinity });
  const { minLat, maxLat, minLon, maxLon } = bounds;
  const latSpan = Math.max(maxLat - minLat, 0.0001);
  const lonSpan = Math.max(maxLon - minLon, 0.0001);
  const xy = (point: TimelinePoint) => ({
    x: 32 + ((point.longitude - minLon) / lonSpan) * 536,
    y: 28 + (1 - (point.latitude - minLat) / latSpan) * 264,
  });
  const path = sampled.map((point, index) => {
    const position = xy(point);
    return (index === 0 ? "M" : "L") + " " + position.x.toFixed(1) + " " + position.y.toFixed(1);
  }).join(" ");
  const markers = points.filter((point) => point.kind === "visit").slice(0, 60);
  return <div className="route-preview">
    <div className="route-preview-head"><span>COORDINATE ROUTE PREVIEW</span><span>{source.length.toLocaleString()} route points</span></div>
    <svg viewBox="0 0 600 320" role="img" aria-label="Route preview plotted from imported GPS coordinates">
      <defs><pattern id="previewGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" strokeOpacity=".07" strokeWidth="1"/></pattern><filter id="routeBlur"><feGaussianBlur stdDeviation="4" /></filter></defs>
      <rect width="600" height="320" fill="url(#previewGrid)" />
      {path && <><path d={path} fill="none" stroke="#d8a36e" strokeOpacity=".32" strokeWidth="8" filter="url(#routeBlur)" /><path d={path} fill="none" stroke="#e5b985" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></>}
      {markers.map((point) => { const position = xy(point); return <g key={point.id}><circle cx={position.x} cy={position.y} r="7" fill="#f0c38f" fillOpacity=".2"/><circle cx={position.x} cy={position.y} r="3.5" fill="#f0c38f" stroke="#17130f" strokeWidth="1.5"/></g>; })}
      {sampled.length > 0 && <><circle cx={xy(sampled[0]).x} cy={xy(sampled[0]).y} r="5" fill="#f3e7d4"/><circle cx={xy(sampled[sampled.length-1]).x} cy={xy(sampled[sampled.length-1]).y} r="5" fill="#d7a16c"/></>}
    </svg>
    <div className="route-preview-foot"><span><i className="legend-line" /> GPS path</span><span><i className="legend-dot" /> Visited places</span><span>Coordinate plot · basemap integration next</span></div>
  </div>;
}

function TimelineResults({ result, fileName }: { result: TimelineImportResult; fileName: string }) {
  const dateLabel = (value: string | null) => value
    ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "Date unavailable";
  return <section className="results-panel">
    <div className="results-heading"><div><div className="eyebrow left"><span className="eyebrow-line" /> IMPORT COMPLETE</div><h2>Your timeline,<br /><em>decoded.</em></h2><p>{fileName} · {result.format}</p></div><div className="parsed-stamp"><Check size={15}/> LOCAL PARSE SUCCESSFUL</div></div>
    <div className="stats-grid">
      <div className="stat-card"><span>LOCATION POINTS</span><strong>{result.points.length.toLocaleString()}</strong><small>Coordinates extracted</small></div>
      <div className="stat-card"><span>VISITED PLACES</span><strong>{result.visits.length.toLocaleString()}</strong><small>Place records detected</small></div>
      <div className="stat-card"><span>JOURNEYS DETECTED</span><strong>{result.journeys.length.toLocaleString()}</strong><small>Estimated time groups</small></div>
      <div className="stat-card"><span>DATE RANGE</span><strong className="stat-date">{dateLabel(result.dateRange.start)}</strong><small>to {dateLabel(result.dateRange.end)}</small></div>
    </div>
    <RoutePreview points={result.points} />
    {result.warnings.length > 0 && <div className="import-warnings"><strong>Import notes</strong>{result.warnings.map((warning) => <p key={warning}>{warning}</p>)}</div>}
    <div className="results-columns">
      <div className="result-list"><div className="result-list-title">VISITED PLACES <span>{result.visits.length}</span></div>
        {result.visits.length ? result.visits.slice(0, 12).map((visit) => <div className="result-row" key={visit.id}><span className="result-pin"><MapPin size={14}/></span><span><strong>{visit.label}</strong><small>{dateLabel(visit.timestamp)}</small></span><span className="result-coords">{visit.latitude.toFixed(3)}, {visit.longitude.toFixed(3)}</span></div>) : <p className="empty-result">This export contains GPS points but no separate place-visit records.</p>}
        {result.visits.length > 12 && <p className="more-results">And {(result.visits.length - 12).toLocaleString()} more places in this import.</p>}
      </div>
      <div className="result-list"><div className="result-list-title">DETECTED JOURNEYS <span>{result.journeys.length}</span></div>
        {result.journeys.slice(0, 10).map((journey) => <div className="journey-row" key={journey.id}><div><strong>{journey.title}</strong><small>{dateLabel(journey.start)}{journey.end && journey.end !== journey.start ? " — " + dateLabel(journey.end) : ""}</small></div><span>{formatDistance(journey.distanceKm)}</span></div>)}
        {result.journeys.length > 10 && <p className="more-results">Showing 10 of {result.journeys.length} groups.</p>}
      </div>
    </div>
    <p className="heuristic-note">Journey groups are an initial estimate based on time gaps and large location jumps. You’ll be able to merge, split and edit them in the journey editor.</p>
  </section>;
}

function App() {
  const [active, setActive] = useState<"home" | "import">("home");
  const [file, setFile] = useState<ImportFile | null>(null);
  const [importResult, setImportResult] = useState<TimelineImportResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptFile = useCallback(async (selected?: File) => {
    if (!selected) return;
    setError(""); setFile(null); setImportResult(null);
    const extension = selected.name.toLowerCase().split(".").pop() ?? "";
    if (extension !== "json") { setError("The Google Timeline parser currently accepts JSON exports. GPX and CSV imports are planned next."); return; }
    if (selected.size > 100 * 1024 * 1024) { setError("This file is larger than 100 MB. Please choose a smaller export."); return; }
    try {
      const content = await selected.text();
      const parsed = parseGoogleTimeline(JSON.parse(content));
      setImportResult(parsed);
      setFile({ name: selected.name, size: selected.size, kind: "GOOGLE TIMELINE JSON" });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "This file could not be read. Please check that it is a supported Google Timeline JSON export."); }
  }, []);

  const openImport = () => { setActive("import"); setMobileMenu(false); };
  const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={() => setActive("home")} aria-label="RouteFrame home">
          <span className="brand-mark"><Route size={19} strokeWidth={1.8} /></span>
          <span>routeframe<span className="brand-period">.</span></span>
        </button>
        <nav className={mobileMenu ? "nav-links nav-open" : "nav-links"}>
          <button className={active === "home" ? "nav-link selected" : "nav-link"} onClick={() => { setActive("home"); setMobileMenu(false); }}>Overview</button>
          <button className={active === "import" ? "nav-link selected" : "nav-link"} onClick={openImport}>Create a film</button>
          <a className="nav-link" href="#how-it-works" onClick={() => setMobileMenu(false)}>How it works</a>
        </nav>
        <div className="top-actions">
          <span className="privacy-note"><LockKeyhole size={13} /> Private by design</span>
          <button className="button button-small button-light" onClick={openImport}>Start creating <ArrowRight size={14} /></button>
        </div>
        <button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation">{mobileMenu ? <X /> : <Menu />}</button>
      </header>

      {active === "home" ? (
        <>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR LIFE, IN MOTION <span className="eyebrow-line" /></div>
              <h1>Everywhere<br />you've <em>been.</em></h1>
              <p className="hero-description">Turn the places you've been into a film worth remembering. Import your travel history, trace every mile, and relive the journey.</p>
              <div className="hero-actions">
                <button className="button button-primary" onClick={openImport}>Create your travel film <ArrowRight size={16} /></button>
                <a className="text-link" href="#how-it-works"><span className="play-icon"><Play size={11} fill="currentColor" /></span> See how it works</a>
              </div>
              <div className="hero-footnote"><ShieldCheck size={15} /> Your location history stays on your device.</div>
            </div>
            <div className="hero-visual" aria-label="Illustrative cinematic travel route map">
              <div className="visual-vignette" />
              <div className="map-coordinates">28° 36' 50.1" N&nbsp;&nbsp; 77° 12' 32.4" E</div>
              <div className="map-label label-delhi"><span className="map-dot" /> NEW DELHI <small>INDIA</small></div>
              <div className="map-label label-jaipur"><span className="map-dot" /> JAIPUR <small>RAJASTHAN</small></div>
              <div className="map-label label-agra"><span className="map-dot" /> AGRA <small>UTTAR PRADESH</small></div>
              <svg className="route-svg" viewBox="0 0 700 590" preserveAspectRatio="none" aria-hidden="true">
                <defs><linearGradient id="routeGlow" x1="0" x2="1"><stop offset="0%" stopColor="#d49a5a"/><stop offset="100%" stopColor="#f3d0a0"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
                <path className="route-shadow" d="M170 365 Q240 250 345 300 T510 170" />
                <path className="route-path" d="M170 365 Q240 250 345 300 T510 170" />
                <circle cx="170" cy="365" r="5" className="route-point" /><circle cx="345" cy="300" r="5" className="route-point" /><circle cx="510" cy="170" r="5" className="route-point" />
                <circle cx="170" cy="365" r="13" className="route-pulse" /><circle cx="510" cy="170" r="13" className="route-pulse" />
              </svg>
              <div className="map-card"><span className="map-card-kicker">A LITTLE BIT OF EVERYWHERE</span><strong>3 places</strong><span>One unforgettable journey</span><div className="map-card-line"><span>01</span><i /><span>03</span></div></div>
              <div className="map-compass">N<br /><span>⌖</span></div>
              <div className="map-bottom-label">INDIAN SUBCONTINENT <span>·</span> SAMPLE ROUTE</div>
            </div>
            <div className="hero-index"><span>01</span><i /> THE JOURNEY BEGINS</div>
          </section>

          <section className="trust-strip">
            <div><LockKeyhole size={16} /><span>LOCAL-FIRST PRIVACY</span></div><i />
            <div><Globe2 size={16} /><span>YOUR WORLD, MAPPED</span></div><i />
            <div><Film size={16} /><span>CINEMATIC 1080P FILMS</span></div>
          </section>

          <section className="how-section" id="how-it-works">
            <div className="section-heading"><div><div className="eyebrow left"><span className="eyebrow-line" /> A FEW SIMPLE STEPS</div><h2>From places to<br /><em>something personal.</em></h2></div><p>No more scattered screenshots or forgotten itineraries. Just your journey, brought together in one moving story.</p></div>
            <div className="steps-grid">
              <article className="step-card"><span className="step-number">01 / IMPORT</span><div className="step-icon"><CloudUpload /></div><h3>Bring your history</h3><p>Start with a Google Timeline export, GPX track, CSV, or add places yourself.</p><ArrowDownRight className="step-arrow" /></article>
              <article className="step-card"><span className="step-number">02 / SHAPE</span><div className="step-icon"><MapPin /></div><h3>Find your story</h3><p>Review the stops, arrange the route, and add the moments you want to remember.</p><ArrowDownRight className="step-arrow" /></article>
              <article className="step-card"><span className="step-number">03 / RELIVE</span><div className="step-icon"><Film /></div><h3>Make it a film</h3><p>Watch the map come alive, then export a cinematic 1080p video to keep or share.</p><ArrowDownRight className="step-arrow" /></article>
            </div>
          </section>
          <section className="closing-cta"><div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT STORY STARTS HERE</div><h2>The world is full of<br /><em>your moments.</em></h2><button className="button button-primary" onClick={openImport}>Start with your timeline <ArrowRight size={16} /></button></section>
        </>
      ) : (
        <section className="import-page">
          <div className="import-heading"><button className="back-link" onClick={() => setActive("home")}>← Back to overview</button><div className="eyebrow left"><span className="eyebrow-line" /> STEP 01 — IMPORT</div><h1>Let's start with<br /><em>where you've been.</em></h1><p>Bring in your travel history. We'll turn the raw coordinates into a journey you can shape into a film.</p></div>
          <div className="import-layout">
            <div className={dragging ? "dropzone dropzone-active" : "dropzone"} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); void acceptFile(e.dataTransfer.files[0]); }}>
              {!file ? <><div className="upload-symbol"><Upload size={23} /></div><h2>Drop your travel file here</h2><p>or choose a file from your device</p><button className="button button-primary" onClick={() => inputRef.current?.click()}>Choose a file <ArrowRight size={15} /></button><input ref={inputRef} type="file" accept=".json" hidden onChange={(e) => void acceptFile(e.target.files?.[0])} /><span className="drop-hint">Google Timeline JSON · Up to 100 MB</span></> : <><div className="upload-symbol success"><Check size={23} /></div><h2>File added</h2><p className="file-name">{file.name}</p><span className="drop-hint">{file.kind} · {formatSize(file.size)} · Parsed locally</span><button className="button button-outline" onClick={() => { setFile(null); setImportResult(null); setError(""); if (inputRef.current) inputRef.current.value = ""; }}>Choose another file</button></>}
              {error && <div className="error-message" role="alert">{error}</div>}
            </div>
            <aside className="format-panel"><div className="panel-kicker">SUPPORTED SOURCES</div><h3>Bring data from<br />your favourite places.</h3>{formats.map((f) => <div className="format-row" key={f.label}><span className="format-icon"><f.icon size={17} /></span><span><strong>{f.label}</strong><small>{f.detail}</small></span><ChevronRight size={15} /></div>)}<div className="privacy-callout"><LockKeyhole size={16} /><span><strong>Your data stays yours.</strong><small>Files are read in this browser. Nothing is uploaded to a RouteFrame server.</small></span></div></aside>
          </div>
          {importResult && <TimelineResults result={importResult} fileName={file?.name ?? ""} />}
          <div className="import-foot"><CircleHelp size={14} /> Need help exporting your Google Maps Timeline? <a href="https://support.google.com/maps/answer/6258979" target="_blank" rel="noreferrer">View Google's guide <ArrowRight size={12} /></a></div>
        </section>
      )}
      <footer className="footer"><button className="brand footer-brand" onClick={() => setActive("home")}><span className="brand-mark"><Route size={16} /></span><span>routeframe<span className="brand-period">.</span></span></button><span>YOUR JOURNEY. REIMAGINED.</span><span>BUILT FOR THE PLACES THAT STAY WITH YOU.</span></footer>
    </main>
  );
}

export default App;

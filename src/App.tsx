import { useCallback, useRef, useState } from "react";
import { ArrowDownRight, ArrowRight, Check, ChevronRight, CircleHelp, CloudUpload, Compass, FileJson, Film, FolderOpen, Globe2, LockKeyhole, MapPin, Menu, Play, Plus, Route, ShieldCheck, Sparkles, Upload, X } from "lucide-react";

type ImportFile = { name: string; size: number; kind: string; content: string };

const formats = [
  { label: "Google Maps Timeline", detail: "JSON export", ext: ".json", icon: FileJson },
  { label: "GPX track", detail: "GPS Exchange Format", ext: ".gpx", icon: Route },
  { label: "CSV locations", detail: "Latitude, longitude & time", ext: ".csv", icon: FolderOpen },
  { label: "Apple location data", detail: "Supported exports", ext: ".json,.gpx,.csv", icon: Compass },
];

function App() {
  const [active, setActive] = useState<"home" | "import">("home");
  const [file, setFile] = useState<ImportFile | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptFile = useCallback(async (selected?: File) => {
    if (!selected) return;
    setError("");
    const extension = selected.name.toLowerCase().split(".").pop() ?? "";
    if (!["json", "gpx", "csv"].includes(extension)) {
      setError("That file type isn't supported yet. Choose a JSON, GPX, or CSV file.");
      return;
    }
    if (selected.size > 100 * 1024 * 1024) {
      setError("This file is larger than 100 MB. Please choose a smaller export.");
      return;
    }
    try {
      const content = await selected.text();
      if (extension === "json") JSON.parse(content);
      if (extension === "gpx" && !content.trim().includes("<")) throw new Error("Invalid GPX");
      setFile({ name: selected.name, size: selected.size, kind: extension.toUpperCase(), content });
    } catch {
      setError(extension === "json" ? "This JSON file could not be read. Check that it is a valid export." : "This file could not be read. Please check its contents.");
    }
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
              {!file ? <><div className="upload-symbol"><Upload size={23} /></div><h2>Drop your travel file here</h2><p>or choose a file from your device</p><button className="button button-primary" onClick={() => inputRef.current?.click()}>Choose a file <ArrowRight size={15} /></button><input ref={inputRef} type="file" accept=".json,.gpx,.csv" hidden onChange={(e) => void acceptFile(e.target.files?.[0])} /><span className="drop-hint">JSON, GPX or CSV · Up to 100 MB</span></> : <><div className="upload-symbol success"><Check size={23} /></div><h2>File added</h2><p className="file-name">{file.name}</p><span className="drop-hint">{file.kind} · {formatSize(file.size)} · Read locally</span><button className="button button-outline" onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ""; }}>Choose another file</button></>}
              {error && <div className="error-message" role="alert">{error}</div>}
            </div>
            <aside className="format-panel"><div className="panel-kicker">SUPPORTED SOURCES</div><h3>Bring data from<br />your favourite places.</h3>{formats.map((f) => <div className="format-row" key={f.label}><span className="format-icon"><f.icon size={17} /></span><span><strong>{f.label}</strong><small>{f.detail}</small></span><ChevronRight size={15} /></div>)}<div className="privacy-callout"><LockKeyhole size={16} /><span><strong>Your data stays yours.</strong><small>Files are read in this browser. Nothing is uploaded to a RouteFrame server.</small></span></div></aside>
          </div>
          <div className="import-foot"><CircleHelp size={14} /> Need help exporting your Google Maps Timeline? <a href="https://support.google.com/maps/answer/6258979" target="_blank" rel="noreferrer">View Google's guide <ArrowRight size={12} /></a></div>
        </section>
      )}
      <footer className="footer"><button className="brand footer-brand" onClick={() => setActive("home")}><span className="brand-mark"><Route size={16} /></span><span>routeframe<span className="brand-period">.</span></span></button><span>YOUR JOURNEY. REIMAGINED.</span><span>BUILT FOR THE PLACES THAT STAY WITH YOU.</span></footer>
    </main>
  );
}

export default App;

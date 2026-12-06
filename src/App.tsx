import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Heart,
  Home,
  Play,
  RotateCcw,
  Sparkles,
  UserRound,
} from "lucide-react";
import {
  advanceMatch,
  defaultPreferences,
  eventsInWindow,
  favoriteOptions,
  initialMatches,
  ranked,
  recap,
  sports,
  tension,
  weights,
} from "./domain";
import type {
  Language,
  Match,
  MatchEvent,
  Preferences,
  RecapLevel,
  Sport,
} from "./domain";
import { ForYou } from "./ForYou";
import { StreamPanel } from "./StreamPanel";
import { useStream } from "./useStream";
import { sportCatalog } from "./sportCatalog";
import { SportGlyph } from "./SportGlyph";
import { saveProfile } from "./profile";

type Tab = "home" | "live" | "catchup" | "favorites" | "profile";
const languages: {
  id: Language;
  name: string;
  sample: string;
  short: string;
}[] = [
  {
    id: "en",
    name: "English",
    sample: "“City scored on a quick counterattack.”",
    short: "EN",
  },
  {
    id: "hi",
    name: "Hindi (हिन्दी)",
    sample: "“सिटी ने तेज़ काउंटर अटैक पर गोल किया।”",
    short: "HI",
  },
  {
    id: "hinglish",
    name: "Hinglish",
    sample: "“City ne counterattack par goal karke lead le li!”",
    short: "Hinglish",
  },
];
const windows: { label: string; value: number | "all" }[] = [
  { label: "2m", value: 2 },
  { label: "5m", value: 5 },
  { label: "Last 10m", value: 10 },
  { label: "15m", value: 15 },
  { label: "Since start", value: "all" },
];
const sportSubtitles: Record<Sport, string> = {
  cricket: "T20s, Tests, IPL",
  football: "Premier League, UCL",
  f1: "Grands Prix & Sprints",
};

function readPrefs(): Preferences {
  try {
    const value = JSON.parse(
      localStorage.getItem("sync-preferences") || "null",
    );
    if (value && Array.isArray(value.sports) && ["en", "hi", "hinglish"].includes(value.language))
      return { ...value, interests: Array.isArray(value.interests) ? value.interests : [] };
  } catch {
    /* use demo defaults */
  }
  return { ...defaultPreferences, sports: [] };
}
function PulseIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />
    </svg>
  );
}
function SportIcon({ sport, size = 22 }: { sport: Sport; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {sport === "football" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <polygon points="12 7.5 16 10.4 14.5 15 9.5 15 8 10.4" />
        </>
      ) : sport === "cricket" ? (
        <>
          <path d="M14.5 4.5l5 5-8.5 8.5-5-5 8.5-8.5z" />
          <path d="M6 18l-2.5 2.5" />
          <circle cx="17.5" cy="17.5" r="2.5" />
        </>
      ) : (
        <>
          <path d="M4 16a8 8 0 0116 0" />
          <path d="M12 16l4-5" />
          <circle cx="12" cy="16" r="1.5" />
        </>
      )}
    </svg>
  );
}
function Brand({ updated }: { updated?: string }) {
  return (
    <div className="brand">
      <span className="brand-icon">
        <PulseIcon />
      </span>
      <span className="brand-copy">
        <strong>SYNC</strong>
        {updated && <small>Demo · {updated}</small>}
      </span>
    </div>
  );
}
function isFavorite(match: Match, prefs: Preferences) {
  return (
    prefs.favorites.includes(match.home) || prefs.favorites.includes(match.away)
  );
}
function matchSubline(match: Match) {
  if (match.sport === "f1") return `${match.clock.replace(" / ", "/")} · +0.6s`;
  if (match.sport === "cricket")
    return `${match.score.replaceAll(" ", "")} · ${match.clock.split(" · ")[0]}`;
  return `${match.score.replaceAll(" ", "")} · ${match.clock}`;
}

export default function App() {
  const stream = useStream();
  const [prefs, setPrefs] = useState<Preferences>(readPrefs);
  const [step, setStep] = useState(0);
  const [showSignup, setShowSignup] = useState(() =>
    new URLSearchParams(location.search).get("signup") === "1",
  );
  const [displayName, setDisplayName] = useState(() =>
    localStorage.getItem("sync-display-name") || "",
  );
  const [nameError, setNameError] = useState(false);
  const [sportSearch, setSportSearch] = useState("");
  const [sportDetail, setSportDetail] = useState<string | null>(null);
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [tab, setTab] = useState<Tab>("home");
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const id = new URLSearchParams(location.search).get("match");
    return initialMatches.some((match) => match.id === id) ? id : null;
  });
  const [filter, setFilter] = useState<Sport | "all">("all");
  const [window, setWindow] = useState<number | "all">(10);
  const [custom, setCustom] = useState("");
  const [level, setLevel] = useState<RecapLevel>("standard");
  const [explained, setExplained] = useState<string | null>(null);
  const [showFactors, setShowFactors] = useState(false);
  const [updated, setUpdated] = useState("12s ago");
  const [sortFavorites, setSortFavorites] = useState(false);
  const visible = useMemo(
    () => ranked(matches, prefs.sports),
    [matches, prefs.sports],
  );
  const filtered = visible.filter(
    (match) => filter === "all" || match.sport === filter,
  );
  const top = filtered[0];
  const selected = matches.find((match) => match.id === selectedId) || null;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  function save(next: Preferences) {
    setPrefs(next);
    localStorage.setItem("sync-preferences", JSON.stringify(next));
  }
  function toggleSport(sport: Sport) {
    const next = prefs.sports.includes(sport)
      ? prefs.sports.filter((item) => item !== sport)
      : [...prefs.sports, sport];
    if (next.length || prefs.interests.length)
      save({
        ...prefs,
        sports: next,
        favorites: prefs.favorites.filter((f) =>
          next.some((s) => favoriteOptions[s].includes(f)),
        ),
      });
  }
  function toggleFavorite(name: string) {
    save({
      ...prefs,
      favorites: prefs.favorites.includes(name)
        ? prefs.favorites.filter((item) => item !== name)
        : [...prefs.favorites, name],
    });
  }
  function toggleInterest(id: string) {
    if (prefs.interests.length === 1 && prefs.interests[0] === id && prefs.sports.length === 0) return;
    save({
      ...prefs,
      interests: prefs.interests.includes(id)
        ? prefs.interests.filter((item) => item !== id)
        : [...prefs.interests, id],
    });
  }
  function openMatch(id: string) {
    setSelectedId(id);
    setExplained(null);
    setShowFactors(false);
  }
  function simulate(id?: string) {
    setMatches((old) =>
      old.map((match) =>
        !id || match.id === id ? advanceMatch(match) : match,
      ),
    );
    setUpdated("just now");
  }
  function reset() {
    setMatches(initialMatches);
    setUpdated("12s ago");
  }
  function navigate(next: Tab) {
    setTab(next);
    setSelectedId(null);
    setFilter("all");
  }
  function nextOnboardingStep() {
    if (step === 1 && !displayName.trim()) {
      setNameError(true);
      return;
    }
    if (step === 5) {
      const mergedSports = [...new Set([...prefs.sports, ...prefs.interests])];
      save({ ...prefs, onboarded: true });
      saveProfile({
        signedIn: true,
        mode: "user",
        displayName: displayName.trim(),
        sports: mergedSports,
        favorites: prefs.favorites,
        language: prefs.language,
      });
      location.assign('/');
      return;
    }
    if (step === 2 && prefs.sports.length + prefs.interests.length === 0) return;
    setNameError(false);
    setStep(step + 1);
  }
  function closeSignup() {
    location.assign('/');
  }

  if (!prefs.onboarded || showSignup)
    return (
      <div className="phone-frame onboarding-frame">
        <header className="onboard-header">
          <div className="onboard-brand-line">
            <Brand />
            {showSignup ? (
              <button className="signup-exit" onClick={closeSignup}>Back to feed</button>
            ) : (
              <span className="demo-badge">DEMO</span>
            )}
          </div>
          {step > 0 && (
            <div className="signup-progress">
              <button type="button" onClick={() => setStep(step - 1)} aria-label="Previous step">
                <ArrowLeft size={20} />
              </button>
              <div>
                <span>Step {step} of 5</span>
                <div className="signup-progress-track" role="progressbar" aria-valuenow={step} aria-valuemin={0} aria-valuemax={5} aria-label="Signup progress">
                  <i style={{ width: `${step * 20}%` }} />
                </div>
              </div>
            </div>
          )}
        </header>
        <main className="onboard-main">
          {step === 0 && (
            <section className="signup-welcome">
              <div className="signup-hero-mark"><PulseIcon size={44} /></div>
              <span className="signup-eyebrow">YOUR LIVE SPORTS COMPANION</span>
              <h1>Feel every moment.</h1>
              <p>
                Follow what you love. Catch up on what you miss. Find the match that matters right now.
              </p>
              <div className="signup-preview"><Sparkles size={19} /><span>A feed built around your sports, teams and language.</span></div>
            </section>
          )}
          {step === 1 && (
            <section className="signup-details">
              <div className="signup-form-icon"><UserRound size={25} /></div>
              <span className="signup-eyebrow">CREATE YOUR PROFILE</span>
              <h1>Welcome to SYNC.</h1>
              <p>Tell us your name to personalize your sports feed.</p>
              <label htmlFor="signup-name">Your name</label>
              <input
                id="signup-name"
                type="text"
                value={displayName}
                maxLength={40}
                autoComplete="nickname"
                placeholder="Enter your name"
                aria-invalid={nameError}
                aria-describedby={nameError ? "signup-name-error" : undefined}
                onChange={(event) => { setDisplayName(event.target.value); setNameError(false); }}
                onKeyDown={(event) => { if (event.key === "Enter") nextOnboardingStep(); }}
              />
              {nameError && <small id="signup-name-error" className="signup-error">Enter your name to continue.</small>}
              <p className="signup-demo-note">This is a local demo profile. No account or password is created.</p>
            </section>
          )}
          {step === 2 && (
            <section>
              <span className="signup-eyebrow">MAKE IT YOURS</span>
              <h1>Your sports. Your world.</h1>
              <p>Explore the sports you love. Choose at least one to shape your feed.</p>
              <label className="sport-search-label" htmlFor="sport-search">Find a sport</label>
              <input id="sport-search" className="sport-search" type="search" value={sportSearch} onChange={(event) => setSportSearch(event.target.value)} placeholder="Search 15 sports" />
              <div className="sport-catalog">
                {sportCatalog.filter((sport) => `${sport.label} ${sport.tagline} ${sport.competitions}`.toLowerCase().includes(sportSearch.toLowerCase())).map((sport) => {
                  const selected = sport.demoSport ? prefs.sports.includes(sport.demoSport) : prefs.interests.includes(sport.id);
                  const expanded = sportDetail === sport.id;
                  return (
                    <div className={`sport-catalog-item ${selected ? "selected" : ""}`} key={sport.id}>
                      <button className="sport-catalog-choice" type="button" aria-pressed={selected} onClick={() => sport.demoSport ? toggleSport(sport.demoSport) : toggleInterest(sport.id)}>
                        <span className="sport-catalog-icon" aria-hidden="true"><SportGlyph id={sport.id} size={25}/></span>
                        <span className="sport-catalog-copy"><strong>{sport.label}</strong><small>{sport.tagline}</small></span>
                        <span className="round-check">{selected && <Check size={16} strokeWidth={3} />}</span>
                      </button>
                      <div className="sport-catalog-meta">
                        <span>DEMO FEED</span>
                        <button type="button" aria-expanded={expanded} aria-controls={`sport-detail-${sport.id}`} onClick={() => setSportDetail(expanded ? null : sport.id)}>{expanded ? "Hide details" : "Sport details"}</button>
                      </div>
                      {expanded && <div className="sport-catalog-detail" id={`sport-detail-${sport.id}`}><p>{sport.about}</p><div><b>Popular events</b><span>{sport.competitions}</span></div><div><b>Moments to watch</b><span>{sport.watchFor}</span></div></div>}
                    </div>
                  );
                })}
              </div>
              <p className="sport-catalog-note">All 15 sports have grouped sample matches. Stream analysis starts when you connect a broadcast.</p>
            </section>
          )}
          {step === 3 && (
            <section>
              <div className="section-intro">
                <div>
                  <h2>Pick your teams</h2>
                  <p>
                    Optional. We'll prioritize matches featuring your favorites.
                  </p>
                </div>
                <button className="plain-link" onClick={() => setStep(4)}>
                  Skip
                </button>
              </div>
              <div className="team-groups">
                {prefs.sports.length === 0 && <p className="sport-catalog-note">Your sports are saved. Favorite teams and players for these sports can be added later.</p>}
                {prefs.sports.map((sport) => (
                  <div key={sport}>
                    <h3>{sports.find((item) => item.id === sport)?.label}</h3>
                    <div className="chip-line">
                      {favoriteOptions[sport].map((name) => (
                        <button
                          key={name}
                          className={`pill ${prefs.favorites.includes(name) ? "active" : ""}`}
                          onClick={() => toggleFavorite(name)}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {step === 4 && (
            <section>
              <h2>Update language</h2>
              <p>
                AI recaps and explanations adapt naturally to your language.
              </p>
              <div className="language-options">
                {languages.map((lang) => (
                  <button
                    key={lang.id}
                    className={`language-choice ${prefs.language === lang.id ? "selected" : ""}`}
                    onClick={() => save({ ...prefs, language: lang.id })}
                  >
                    <span>
                      <strong>{lang.name}</strong>
                      <small>{lang.sample}</small>
                    </span>
                    <span
                      className={
                        prefs.language === lang.id
                          ? "round-check active"
                          : "lang-code"
                      }
                    >
                      {prefs.language === lang.id ? (
                        <Check size={15} />
                      ) : (
                        lang.short
                      )}
                    </span>
                  </button>
                ))}
              </div>
              <p className="also-supported">
                Also supported in future: Marathi, Tamil, Telugu, Bengali,
                Kannada, Malayalam.
              </p>
            </section>
          )}
          {step === 5 && (
            <section className="signup-finish">
              <div className="signup-hero-mark"><Check size={38} /></div>
              <span className="signup-eyebrow">READY TO GO</span>
              <h1>You're all set, {displayName.trim()}.</h1>
              <p>Your live sports feed is ready. You can change these choices anytime in Profile.</p>
              <div className="signup-summary">
                <div><span>Sports</span><strong>{[...prefs.sports, ...prefs.interests].map((id) => sportCatalog.find((item) => item.id === id)?.label).join(", ")}</strong></div>
                <div><span>Favorites</span><strong>{prefs.favorites.length ? `${prefs.favorites.length} picked` : "None yet"}</strong></div>
                <div><span>Language</span><strong>{languages.find((item) => item.id === prefs.language)?.name}</strong></div>
              </div>
            </section>
          )}
        </main>
        <footer className="onboard-footer">
          {step === 0 && <p>Set up your demo profile in a few quick steps.</p>}
          {step === 3 && <p>Favorites are optional. You can add them later.</p>}
          <button
            className="primary-cta"
            onClick={nextOnboardingStep}
            disabled={step === 2 && prefs.sports.length + prefs.interests.length === 0}
          >
            {step === 0 ? "Get started" : step === 5 ? "Explore my feed" : "Continue"}{" "}
            <ArrowRight size={17} />
          </button>
        </footer>
      </div>
    );

  return (
    <div className="phone-frame app-frame">
      <header className="app-header">
        {selected ? (
          <>
            <div className="detail-header-left">
              <button
                className="circle-back"
                onClick={() => setSelectedId(null)}
                aria-label="Back to matches"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <strong>{selected.title}</strong>
                <small>Demo · {updated}</small>
              </div>
            </div>
            <div
              className="lang-switch"
              role="group"
              aria-label="Recap language"
            >
              {languages.map((lang) => (
                <button
                  key={lang.id}
                  className={prefs.language === lang.id ? "active" : ""}
                  onClick={() => save({ ...prefs, language: lang.id })}
                >
                  {lang.short}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <Brand updated={updated} />
            <button className="simulate-pill" onClick={() => simulate()}>
              <Sparkles size={16} /> Simulate Event
            </button>
          </>
        )}
      </header>
      <main className="app-main">
        {selected ? (
          <>
            <section className="scoreboard">
              <div className="scoreboard-top">
                <span>
                  {selected.tournament} · {selected.clock}
                </span>
                <button
                  title="Show tension score factors"
                  aria-label="Show tension score factors"
                  onClick={() => setShowFactors(!showFactors)}
                >
                  {tension(selected)}
                </button>
              </div>
              <div className="scoreboard-teams">
                <strong>
                  {selected.home === "Manchester City"
                    ? "Man City"
                    : selected.home}
                </strong>
                <span>{selected.score}</span>
                <strong>{selected.away}</strong>
              </div>
              <div className="trending">
                <span>Why is this trending?</span>
                <p>{selected.reason[prefs.language]}</p>
                {showFactors && (
                  <div className="factor-list">
                    {(Object.keys(weights) as (keyof typeof weights)[]).map(
                      (key) => (
                        <div key={key}>
                          <span>{key.replace(/([A-Z])/g, " $1")}</span>
                          <b>{selected.factors[key]}</b>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </section>
            <StreamPanel
              stream={stream}
              match={selected.title}
              windowMinutes={window}
              language={prefs.language}
              level={level}
            />
            <section className="catchup-section">
              <div className="section-head">
                <h1>What Did I Miss?</h1>
                <span>Away time</span>
              </div>
              <div className="window-scroll">
                {windows.map((item) => (
                  <button
                    key={item.label}
                    className={`pill ${window === item.value ? "active" : ""}`}
                    onClick={() => setWindow(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div
                className="length-tabs"
                role="tablist"
                aria-label="Recap length"
              >
                {(["quick", "standard", "detailed"] as RecapLevel[]).map(
                  (item) => (
                    <button
                      key={item}
                      role="tab"
                      aria-selected={level === item}
                      className={level === item ? "active" : ""}
                      onClick={() => setLevel(item)}
                    >
                      {item[0].toUpperCase() + item.slice(1)}
                    </button>
                  ),
                )}
              </div>
              <div className="recap-card">
                <div className="recap-top">
                  <span>
                    <Sparkles size={16} />{" "}
                    {
                      eventsInWindow(selected, window).filter(
                        (event) => event.importance >= 55,
                      ).length
                    }{" "}
                    moments (
                    {window === "all" ? "since start" : `last ${window}m`})
                  </span>
                  <span>
                    {languages
                      .find((lang) => lang.id === prefs.language)
                      ?.short.toUpperCase()}
                  </span>
                </div>
                {level === "quick" ? (
                  <p className="recap-lead">
                    {recap(selected, window, prefs.language, level)[0]}
                  </p>
                ) : (
                  <>
                    <p className="recap-lead">
                      {recap(selected, window, prefs.language, level)
                        .slice(-2)
                        .join(" ")}
                    </p>
                    <ul>
                      {eventsInWindow(selected, window)
                        .filter((event) => event.importance >= 55)
                        .sort((a, b) => b.importance - a.importance)
                        .slice(0, level === "standard" ? 3 : 7)
                        .sort((a, b) => b.age - a.age)
                        .map((event) => (
                          <li key={event.id}>
                            <time>{event.time}</time>
                            <span>{event.text[prefs.language]}</span>
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </div>
              <div className="custom-window">
                <label htmlFor="custom-minutes">Custom away time</label>
                <input
                  id="custom-minutes"
                  type="number"
                  min="1"
                  max="180"
                  placeholder="Minutes"
                  value={custom}
                  onChange={(event) => setCustom(event.target.value)}
                />
                <button
                  disabled={!custom || +custom < 1 || +custom > 180}
                  onClick={() => setWindow(+custom)}
                >
                  Apply
                </button>
              </div>
            </section>
            <section className="timeline-section">
              <h2>Timeline</h2>
              <div className="timeline-cards">
                {[...selected.events].reverse().map((event) => (
                  <TimelineCard
                    key={event.id}
                    event={event}
                    language={prefs.language}
                    open={explained === event.id}
                    onToggle={() =>
                      setExplained(explained === event.id ? null : event.id)
                    }
                  />
                ))}
              </div>
              <button
                className="secondary-action"
                onClick={() => simulate(selected.id)}
              >
                <Play size={15} /> Simulate next moment
              </button>
            </section>
          </>
        ) : tab === "home" ? (
          <>
            <section className="greeting">
              <div>
                <span>{greeting}{displayName ? `, ${displayName}` : ""}</span>
                <h1>What matters now</h1>
              </div>
              <span className="live-count">
                <i />
                {filtered.length} LIVE
              </span>
            </section>
            <div className="filter-scroll" aria-label="Filter by sport">
              <button
                className={`pill ${filter === "all" ? "active" : ""}`}
                onClick={() => setFilter("all")}
              >
                All ({visible.length})
              </button>
              {(["football", "f1", "cricket"] as Sport[])
                .filter((s) => prefs.sports.includes(s))
                .map((s) => (
                  <button
                    key={s}
                    className={`pill ${filter === s ? "active" : ""}`}
                    onClick={() => setFilter(s)}
                  >
                    <SportIcon sport={s} size={16} />
                    {s === "f1" ? "F1" : sports.find((x) => x.id === s)?.label}
                  </button>
                ))}
            </div>
            {top && (
              <section className="hero-match">
                <div className="hero-head">
                  <div>
                    <span>Highest Tension · {top.clock}</span>
                    <h2>{top.title}</h2>
                    <strong>{top.score}</strong>
                  </div>
                  <b>{tension(top)}</b>
                </div>
                <p>{top.reason[prefs.language]}</p>
                <div className="hero-actions">
                  <button onClick={() => openMatch(top.id)}>
                    What Did I Miss?
                  </button>
                  <button
                    onClick={() => {
                      openMatch(top.id);
                      setShowFactors(true);
                    }}
                  >
                    Why {tension(top)}?
                  </button>
                </div>
              </section>
            )}
            <ForYou
              matches={filtered}
              prefs={prefs}
              onOpen={openMatch}
              onManage={() => navigate("favorites")}
              onConnect={() => top && openMatch(top.id)}
            />
            <section className="meter-section">
              <div className="section-head">
                <h2>Tension Meter</h2>
                <span>Highest first</span>
              </div>
              <div className="meter-list">
                {filtered.map((match) => (
                  <button
                    key={match.id}
                    className="meter-row"
                    onClick={() => openMatch(match.id)}
                  >
                    <span className="meter-sport-icon">
                      <SportIcon sport={match.sport} size={20} />
                    </span>
                    <span className="meter-match">
                      <strong>{match.title}</strong>
                      <small>{matchSubline(match)}</small>
                    </span>
                    <b>{tension(match)}</b>
                  </button>
                ))}
              </div>
            </section>
            <section className="brief-card">
              <div>
                <h2>Today's Briefing</h2>
                <span>YOUR DAILY READ</span>
              </div>
              <p>
                {visible
                  .map(
                    (match) =>
                      match.events[match.events.length - 1]?.text[
                        prefs.language
                      ],
                  )
                  .join(" ")}
              </p>
            </section>
          </>
        ) : tab === "live" ? (
          <>
            <div className="secondary-heading">
              <span>Live demo</span>
              <h1>Live Matches</h1>
              <p>See which match needs your attention now.</p>
            </div>
            <div className="filter-scroll">
              <button
                className={`pill ${filter === "all" ? "active" : ""}`}
                onClick={() => setFilter("all")}
              >
                All ({visible.length})
              </button>
              {prefs.sports.map((s) => (
                <button
                  key={s}
                  className={`pill ${filter === s ? "active" : ""}`}
                  onClick={() => setFilter(s)}
                >
                  <SportIcon sport={s} size={16} />
                  {sports.find((x) => x.id === s)?.label}
                </button>
              ))}
            </div>
            <button
              className="sort-button"
              onClick={() => setSortFavorites(!sortFavorites)}
            >
              {sortFavorites ? "Favorites first" : "Highest tension first"} ·
              Change order
            </button>
            <div className="meter-list">
              {[...filtered]
                .sort((a, b) =>
                  sortFavorites
                    ? Number(isFavorite(b, prefs)) -
                        Number(isFavorite(a, prefs)) || tension(b) - tension(a)
                    : tension(b) - tension(a),
                )
                .map((match) => (
                  <button
                    key={match.id}
                    className="meter-row"
                    onClick={() => openMatch(match.id)}
                  >
                    <span className="meter-sport-icon">
                      <SportIcon sport={match.sport} />
                    </span>
                    <span className="meter-match">
                      <strong>{match.title}</strong>
                      <small>
                        {match.score} · {match.clock}
                      </small>
                    </span>
                    <b>{tension(match)}</b>
                  </button>
                ))}
            </div>
          </>
        ) : tab === "catchup" ? (
          <>
            <div className="secondary-heading">
              <span>Catch-up</span>
              <h1>What Did I Miss?</h1>
              <p>Pick a match to review its important moments.</p>
            </div>
            <div className="meter-list">
              {visible.map((match) => (
                <button
                  key={match.id}
                  className="meter-row"
                  onClick={() => openMatch(match.id)}
                >
                  <span className="meter-sport-icon">
                    <SportIcon sport={match.sport} />
                  </span>
                  <span className="meter-match">
                    <strong>{match.title}</strong>
                    <small>
                      {match.score} · {match.clock}
                    </small>
                  </span>
                  <ArrowRight size={18} />
                </button>
              ))}
            </div>
            <p className="fine-print">
              You choose the away window. SYNC does not track what you watched.
            </p>
          </>
        ) : tab === "favorites" ? (
          <>
            <div className="secondary-heading">
              <span>Favorites</span>
              <h1>Pick your teams</h1>
              <p>Matches featuring favorites stay close at hand.</p>
            </div>
            <div className="team-groups">
              {prefs.sports.map((sport) => (
                <div key={sport}>
                  <h3>{sports.find((x) => x.id === sport)?.label}</h3>
                  <div className="chip-line">
                    {favoriteOptions[sport].map((name) => (
                      <button
                        key={name}
                        className={`pill ${prefs.favorites.includes(name) ? "active" : ""}`}
                        onClick={() => toggleFavorite(name)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="meter-list favorites-list">
              {visible
                .filter((match) => isFavorite(match, prefs))
                .map((match) => (
                  <button
                    key={match.id}
                    className="meter-row"
                    onClick={() => openMatch(match.id)}
                  >
                    <span className="meter-sport-icon">
                      <SportIcon sport={match.sport} />
                    </span>
                    <span className="meter-match">
                      <strong>{match.title}</strong>
                      <small>
                        {match.score} · {match.clock}
                      </small>
                    </span>
                    <b>{tension(match)}</b>
                  </button>
                ))}
            </div>
          </>
        ) : (
          <>
            <div className="secondary-heading">
              <span>Profile</span>
              <h1>{displayName ? `${displayName}'s preferences` : "Your preferences"}</h1>
              <p>Make this feed yours.</p>
            </div>
            <button className="signup-replay" onClick={() => { setStep(0); setShowSignup(true); }}>
              <RotateCcw size={17} /> View signup journey <ArrowRight size={17} />
            </button>
            <h2 className="settings-title">Sports</h2>
            <div className="sport-select-list">
              {sports.map((sport) => (
                <button
                  key={sport.id}
                  className={`sport-select-card ${prefs.sports.includes(sport.id) ? "selected" : ""}`}
                  onClick={() => toggleSport(sport.id)}
                >
                  <span className="sport-icon-box">
                    <SportIcon sport={sport.id} />
                  </span>
                  <span className="sport-option-text">
                    <strong>{sport.label}</strong>
                    <small>{sportSubtitles[sport.id]}</small>
                  </span>
                  <span className="round-check">
                    {prefs.sports.includes(sport.id) && <Check size={17} />}
                  </span>
                </button>
              ))}
            </div>
            {prefs.interests.length > 0 && (
              <>
                <h2 className="settings-title">More sports you follow</h2>
                <div className="chip-line profile-interests">
                  {prefs.interests.map((id) => (
                    <button key={id} className="pill active" onClick={() => toggleInterest(id)} aria-label={`Remove ${sportCatalog.find((item) => item.id === id)?.label} from interests`}>
                      {sportCatalog.find((item) => item.id === id)?.label} ×
                    </button>
                  ))}
                </div>
              </>
            )}
            <h2 className="settings-title">Language</h2>
            <div className="language-options">
              {languages.map((lang) => (
                <button
                  key={lang.id}
                  className={`language-choice ${prefs.language === lang.id ? "selected" : ""}`}
                  onClick={() => save({ ...prefs, language: lang.id })}
                >
                  <span>
                    <strong>{lang.name}</strong>
                    <small>{lang.sample}</small>
                  </span>
                  <span
                    className={
                      prefs.language === lang.id
                        ? "round-check active"
                        : "lang-code"
                    }
                  >
                    {prefs.language === lang.id ? (
                      <Check size={15} />
                    ) : (
                      lang.short
                    )}
                  </span>
                </button>
              ))}
            </div>
            <button className="reset-button" onClick={reset}>
              <RotateCcw size={16} /> Reset demo matches
            </button>
          </>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Primary navigation">
        {(
          [
            { id: "home", label: "Home", icon: Home },
            { id: "live", label: "Live", icon: PulseIcon },
            { id: "catchup", label: "Catch-up", icon: Clock3 },
            { id: "favorites", label: "Favorites", icon: Heart },
            { id: "profile", label: "Profile", icon: UserRound },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            className={
              (selected ? item.id === "catchup" : tab === item.id)
                ? "active"
                : ""
            }
            onClick={() => navigate(item.id)}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
function TimelineCard({
  event,
  language,
  open,
  onToggle,
}: {
  event: MatchEvent;
  language: Language;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="timeline-card">
      <div className="timeline-card-head">
        <div>
          <time className={event.importance >= 85 ? "major" : ""}>
            {event.time}
          </time>
          <strong>{event.type}</strong>
        </div>
        <button onClick={onToggle}>
          <Sparkles size={15} /> Explain
        </button>
      </div>
      <p>{event.text[language]}</p>
      {open && (
        <div className="timeline-explanation">
          {event.explanation[language]}
        </div>
      )}
    </article>
  );
}

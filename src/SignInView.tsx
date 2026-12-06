import { useMemo, useState } from 'react';
import { Activity, ArrowRight, Check, Sparkles, UserCheck, Users, Zap } from 'lucide-react';
import type { Language } from './domain';
import { sportCatalog } from './sportCatalog';
import { SportGlyph } from './SportGlyph';
import { demoPresets, saveProfile, signInWithDemo, sportFavoriteOptions } from './profile';
import type { DemoPreset, UserProfile } from './profile';

const languageChoices: { id: Language; label: string; hint: string }[] = [
  { id: 'en', label: 'English', hint: 'Crisp play-by-play recaps' },
  { id: 'hi', label: 'Hindi', hint: 'हिन्दी में लाइव सारांश' },
  { id: 'hinglish', label: 'Hinglish', hint: 'Conversational match catch-ups' },
];

export function SignInView({
  initialProfile,
  pendingMatchTitle,
  hasRoomInvite,
  onSignedIn,
}: {
  initialProfile: UserProfile;
  pendingMatchTitle?: string;
  hasRoomInvite?: boolean;
  onSignedIn: (profile: UserProfile) => void;
}) {
  const [name, setName] = useState(
    initialProfile.mode === 'demo' ? '' : initialProfile.displayName,
  );
  const [selectedSports, setSelectedSports] = useState<string[]>(
    initialProfile.sports.length ? initialProfile.sports : ['cricket', 'football', 'f1'],
  );
  const [favorites, setFavorites] = useState<string[]>(initialProfile.favorites);
  const [language, setLanguage] = useState<Language>(initialProfile.language);
  const [selectedPreset, setSelectedPreset] = useState<DemoPreset>(demoPresets[0]);
  const [error, setError] = useState('');

  const availableFavorites = useMemo(() => {
    const seen = new Set<string>();
    const list: { sportLabel: string; name: string }[] = [];
    for (const id of selectedSports) {
      const sportLabel = sportCatalog.find((s) => s.id === id)?.label || id;
      for (const option of sportFavoriteOptions[id] || []) {
        if (!seen.has(option)) {
          seen.add(option);
          list.push({ sportLabel, name: option });
        }
      }
    }
    return list;
  }, [selectedSports]);

  function toggleSport(id: string) {
    setError('');
    setSelectedSports((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      const validFavorites = new Set(
        next.flatMap((sportId) => sportFavoriteOptions[sportId] || []),
      );
      setFavorites((curr) => curr.filter((fav) => validFavorites.has(fav)));
      return next;
    });
  }

  function toggleFavorite(item: string) {
    setFavorites((prev) =>
      prev.includes(item) ? prev.filter((fav) => fav !== item) : [...prev, item],
    );
  }

  function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter your name to sign in and curate your dashboard.');
      return;
    }
    if (!selectedSports.length) {
      setError('Pick at least one sport to curate your live matches.');
      return;
    }
    const next = saveProfile({
      signedIn: true,
      mode: 'user',
      displayName: name.trim(),
      sports: selectedSports,
      favorites,
      language,
    });
    onSignedIn(next);
  }

  function handleDemoSignIn(preset: DemoPreset = selectedPreset) {
    onSignedIn(signInWithDemo(preset));
  }

  return (
    <div className="sp-auth-shell">
      <header className="sp-auth-header">
        <div className="sp-brand">
          <span className="sp-brand-icon">
            <Activity size={22} strokeWidth={3} />
          </span>
          <strong>SYNC</strong>
          <span className="sp-brand-tag">SPORTS</span>
        </div>
        <span className="sp-demo-pill">
          <i /> SIGN IN OR DEMO
        </span>
      </header>

      <main className="sp-auth-main">
        <section className="sp-auth-intro">
          <span className="sp-kicker">PERSONALIZED LIVE SPORTS COMPANION</span>
          <h1>Sign in to curate your live sports dashboard.</h1>
          <p>
            Follow your sports, track live suspense with the Multi-Sport Tension Meter, catch up on missed moments, and watch together in SYNC Rooms.
          </p>
          <div className="sp-auth-highlights">
            <span><Zap size={15} /> Multi-sport tension meter</span>
            <span><Sparkles size={15} /> AI audio catch-up</span>
            <span><Users size={15} /> Shared SYNC watch rooms</span>
          </div>
          {pendingMatchTitle && (
            <div className="sp-auth-invite" role="status">
              <strong>{hasRoomInvite ? 'Watch Room invite ready' : 'Match selected'}:</strong>{' '}
              Sign in or use Demo Sign In to open <b>{pendingMatchTitle}</b>.
            </div>
          )}
        </section>

        <div className="sp-auth-grid">
          <section className="sp-auth-card sp-demo-card" aria-label="Demo sign in">
            <div className="sp-auth-card-head">
              <span className="sp-kicker">INSTANT PREVIEW</span>
              <h2>Use Demo Sign In</h2>
              <p>
                Jump straight in with a pre-configured fan profile—no setup needed. Pick a demo persona or sign in immediately.
              </p>
            </div>

            <div className="sp-demo-presets" role="radiogroup" aria-label="Demo fan personas">
              {demoPresets.map((preset) => {
                const active = selectedPreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`sp-demo-preset ${active ? 'active' : ''}`}
                    onClick={() => setSelectedPreset(preset)}
                  >
                    <div>
                      <strong>{preset.label}</strong>
                      <small>{preset.summary}</small>
                    </div>
                    <span className="sp-check-dot">{active && <Check size={14} strokeWidth={3} />}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="sp-demo-cta"
              onClick={() => handleDemoSignIn(selectedPreset)}
            >
              <UserCheck size={18} />
              <span>Use Demo Sign In as {selectedPreset.displayName}</span>
              <ArrowRight size={17} />
            </button>
            <small className="sp-auth-footnote">
              Demo Sign In curates your dashboard with simulated live matches for the selected sports. You can switch profiles or sign out anytime.
            </small>
          </section>

          <form className="sp-auth-card sp-signin-card" onSubmit={handleSignIn} noValidate>
            <div className="sp-auth-card-head">
              <span className="sp-kicker">CUSTOM SIGN IN</span>
              <h2>Sign in &amp; curate your feed</h2>
              <p>Choose your name, sports, favorite teams, and catch-up language.</p>
            </div>

            <label className="sp-field" htmlFor="signin-name">
              <span>Your name</span>
              <input
                id="signin-name"
                type="text"
                maxLength={40}
                value={name}
                placeholder="e.g. Aditya"
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError('');
                }}
              />
            </label>

            <div className="sp-field-group">
              <div className="sp-field-label-row">
                <span>Your sports ({selectedSports.length} selected)</span>
                <small>Curates tension meter &amp; live feed</small>
              </div>
              <div className="sp-signin-sports">
                {sportCatalog.map((sport) => {
                  const active = selectedSports.includes(sport.id);
                  return (
                    <button
                      key={sport.id}
                      type="button"
                      aria-pressed={active}
                      className={`sp-sport-chip ${active ? 'active' : ''}`}
                      onClick={() => toggleSport(sport.id)}
                    >
                      <SportGlyph id={sport.id} size={16} />
                      <span>{sport.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {availableFavorites.length > 0 && (
              <div className="sp-field-group">
                <div className="sp-field-label-row">
                  <span>Favorite teams &amp; players (optional)</span>
                  <small>Boosted to the top of your feed</small>
                </div>
                <div className="sp-fav-chips">
                  {availableFavorites.map((item) => {
                    const active = favorites.includes(item.name);
                    return (
                      <button
                        key={item.name}
                        type="button"
                        aria-pressed={active}
                        className={`sp-fav-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleFavorite(item.name)}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="sp-field-group">
              <div className="sp-field-label-row">
                <span>Preferred catch-up language</span>
              </div>
              <div className="sp-lang-pills">
                {languageChoices.map((choice) => {
                  const active = language === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={active}
                      className={`sp-lang-pill ${active ? 'active' : ''}`}
                      onClick={() => setLanguage(choice.id)}
                    >
                      <strong>{choice.label}</strong>
                      <small>{choice.hint}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <p className="sp-auth-error" role="alert">{error}</p>}

            <button type="submit" className="sp-signin-cta">
              <span>Sign in &amp; open my dashboard</span>
              <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

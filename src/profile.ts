import type { Language, Preferences, Sport } from './domain';
import type { LiveFixture } from './liveFeed';
import { sportCatalog } from './sportCatalog';

export type AuthMode = 'user' | 'demo';

export type UserProfile = {
  signedIn: boolean;
  mode: AuthMode;
  displayName: string;
  sports: string[];
  favorites: string[];
  language: Language;
};

export type DemoPreset = {
  id: string;
  label: string;
  summary: string;
  displayName: string;
  sports: string[];
  favorites: string[];
  language: Language;
};

const PROFILE_KEY = 'sync-profile';
const NAME_KEY = 'sync-display-name';
const PREFS_KEY = 'sync-preferences';
const CORE_SPORTS: Sport[] = ['cricket', 'football', 'f1'];

export const sportFavoriteOptions: Record<string, string[]> = {
  cricket: ['India', 'Australia', 'Mumbai', 'Chennai', 'England', 'South Africa'],
  football: ['Man City', 'Arsenal', 'Barcelona', 'Real Madrid', 'Brazil', 'Argentina'],
  f1: ['Ferrari', 'McLaren', 'Mercedes', 'Red Bull'],
  basketball: ['Boston', 'New York', 'Madrid', 'Barcelona'],
  tennis: ['Sinner', 'Alcaraz', 'Swiatek', 'Gauff'],
  badminton: ['Axelsen', 'Ginting', 'China', 'Indonesia'],
  hockey: ['India', 'Netherlands', 'Amsterdam', 'Berlin'],
  baseball: ['Yankees', 'Dodgers', 'Japan', 'USA'],
  'american-football': ['Kansas City', 'Buffalo', 'Texas', 'Georgia'],
  rugby: ['Ireland', 'France', 'Blues', 'Chiefs'],
  volleyball: ['Italy', 'Poland', 'Perugia', 'ZAKSA'],
  golf: ['Final Round', 'Featured Group'],
  boxing: ['Lightweight', 'Welterweight'],
  mma: ['UFC', 'ONE Championship'],
  kabaddi: ['Jaipur', 'Patna', 'India', 'Iran'],
};

export const demoPresets: DemoPreset[] = [
  {
    id: 'all-rounder',
    label: 'Multi-Sport Demo',
    summary: 'Cricket, Football, F1 & Basketball · Hinglish',
    displayName: 'Aarav (Demo)',
    sports: ['cricket', 'football', 'f1', 'basketball'],
    favorites: ['India', 'Man City', 'Ferrari', 'Boston'],
    language: 'hinglish',
  },
  {
    id: 'football-f1',
    label: 'Football & F1 Demo',
    summary: 'Football, F1 & Tennis · English',
    displayName: 'Maya (Demo)',
    sports: ['football', 'f1', 'tennis'],
    favorites: ['Arsenal', 'Real Madrid', 'Ferrari', 'Alcaraz'],
    language: 'en',
  },
  {
    id: 'indian-sports',
    label: 'Desi Fan Demo',
    summary: 'Cricket, Kabaddi, Badminton & Hockey · Hindi',
    displayName: 'Kabir (Demo)',
    sports: ['cricket', 'kabaddi', 'badminton', 'hockey'],
    favorites: ['India', 'Mumbai', 'Jaipur'],
    language: 'hi',
  },
];

export const emptyProfile: UserProfile = {
  signedIn: false,
  mode: 'user',
  displayName: '',
  sports: ['cricket', 'football', 'f1'],
  favorites: [],
  language: 'en',
};

function sanitizeSports(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const valid = new Set(sportCatalog.map((s) => s.id));
  return [...new Set(ids.filter((id): id is string => typeof id === 'string' && valid.has(id)))];
}

function sanitizeFavorites(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  return [...new Set(items.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))];
}

function sanitizeLanguage(lang: unknown): Language {
  return lang === 'hi' || lang === 'hinglish' || lang === 'en' ? lang : 'en';
}

export function readProfile(): UserProfile {
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const sports = sanitizeSports(raw.sports);
      return {
        signedIn: Boolean(raw.signedIn) && typeof raw.displayName === 'string' && raw.displayName.trim().length > 0 && sports.length > 0,
        mode: raw.mode === 'demo' ? 'demo' : 'user',
        displayName: typeof raw.displayName === 'string' ? raw.displayName.trim() : '',
        sports: sports.length ? sports : [...emptyProfile.sports],
        favorites: sanitizeFavorites(raw.favorites),
        language: sanitizeLanguage(raw.language),
      };
    }

    const legacyPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') as Partial<Preferences> | null;
    const legacyName = (localStorage.getItem(NAME_KEY) || '').trim();
    if (legacyPrefs?.onboarded && legacyName) {
      const mergedSports = sanitizeSports([...(legacyPrefs.sports || []), ...(legacyPrefs.interests || [])]);
      if (mergedSports.length) {
        return {
          signedIn: true,
          mode: 'user',
          displayName: legacyName,
          sports: mergedSports,
          favorites: sanitizeFavorites(legacyPrefs.favorites),
          language: sanitizeLanguage(legacyPrefs.language),
        };
      }
    }
  } catch {
    /* ignore malformed storage */
  }
  return { ...emptyProfile };
}

export function saveProfile(profile: UserProfile): UserProfile {
  const sports = sanitizeSports(profile.sports);
  const normalized: UserProfile = {
    signedIn: Boolean(profile.signedIn) && profile.displayName.trim().length > 0 && sports.length > 0,
    mode: profile.mode === 'demo' ? 'demo' : 'user',
    displayName: profile.displayName.trim(),
    sports: sports.length ? sports : ['cricket', 'football', 'f1'],
    favorites: sanitizeFavorites(profile.favorites),
    language: sanitizeLanguage(profile.language),
  };

  localStorage.setItem(PROFILE_KEY, JSON.stringify(normalized));
  if (normalized.signedIn) {
    localStorage.setItem(NAME_KEY, normalized.displayName);
    const coreSports = normalized.sports.filter((id): id is Sport => CORE_SPORTS.includes(id as Sport));
    const interests = normalized.sports.filter((id) => !CORE_SPORTS.includes(id as Sport));
    const legacyPrefs: Preferences = {
      sports: coreSports,
      interests,
      favorites: normalized.favorites,
      language: normalized.language,
      onboarded: true,
    };
    localStorage.setItem(PREFS_KEY, JSON.stringify(legacyPrefs));
  }
  return normalized;
}

export function signInWithDemo(preset: DemoPreset = demoPresets[0]): UserProfile {
  return saveProfile({
    signedIn: true,
    mode: 'demo',
    displayName: preset.displayName,
    sports: preset.sports,
    favorites: preset.favorites,
    language: preset.language,
  });
}

export function signOutProfile(): UserProfile {
  const current = readProfile();
  const next: UserProfile = {
    ...current,
    signedIn: false,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  try {
    const legacyPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (legacyPrefs && typeof legacyPrefs === 'object') {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...legacyPrefs, onboarded: false }));
    }
  } catch {
    /* ignore */
  }
  return next;
}

export function fixtureMatchesFavorite(fixture: LiveFixture, favorites: string[]): boolean {
  if (!favorites.length) return false;
  const hay = `${fixture.title} ${fixture.competition}`.toLowerCase();
  return favorites.some((fav) => hay.includes(fav.toLowerCase()));
}

export function curatedRankScore(fixture: LiveFixture, profile: UserProfile): number {
  const sportBoost = profile.sports.includes(fixture.sportId) ? 20 : 0;
  const favBoost = fixtureMatchesFavorite(fixture, profile.favorites) ? 12 : 0;
  return fixture.tension + sportBoost + favBoost;
}

export function sortCuratedFixtures(fixtures: LiveFixture[], profile: UserProfile): LiveFixture[] {
  return [...fixtures].sort((a, b) => {
    const diff = curatedRankScore(b, profile) - curatedRankScore(a, profile);
    return diff !== 0 ? diff : b.tension - a.tension;
  });
}

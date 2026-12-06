import {
  mdiBadminton,
  mdiBaseball,
  mdiBasketball,
  mdiBoxingGlove,
  mdiCricket,
  mdiFlagCheckered,
  mdiFootball,
  mdiGolf,
  mdiHockeySticks,
  mdiKabaddi,
  mdiMixedMartialArts,
  mdiRugby,
  mdiSoccer,
  mdiTennis,
  mdiVolleyball,
} from '@mdi/js';

const sportPaths: Record<string, string> = {
  cricket: mdiCricket,
  football: mdiSoccer,
  f1: mdiFlagCheckered,
  basketball: mdiBasketball,
  tennis: mdiTennis,
  badminton: mdiBadminton,
  hockey: mdiHockeySticks,
  baseball: mdiBaseball,
  'american-football': mdiFootball,
  rugby: mdiRugby,
  volleyball: mdiVolleyball,
  golf: mdiGolf,
  boxing: mdiBoxingGlove,
  mma: mdiMixedMartialArts,
  kabaddi: mdiKabaddi,
};

export function SportGlyph({ id, size = 22 }: { id: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d={sportPaths[id] || mdiSoccer}/></svg>;
}

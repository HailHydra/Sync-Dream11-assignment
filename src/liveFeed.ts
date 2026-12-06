import { sportCatalog } from './sportCatalog';

export type LiveFixture = {
  id: string;
  sportId: string;
  category: string;
  competition: string;
  title: string;
  score: string;
  clock: string;
  moment: string;
  tension: number;
  art?: string;
};

const rows: Omit<LiveFixture, 'id' | 'tension'>[] = [
  { sportId:'football', category:'Club football', competition:'Premier League', title:'Man City vs Arsenal', score:'2 – 1', clock:"72′", moment:'City lead after a late counterattack.', art:'football' },
  { sportId:'football', category:'Club football', competition:'Champions League', title:'Barcelona vs Real Madrid', score:'1 – 1', clock:"64′", moment:'Level heading into the final stretch.' },
  { sportId:'football', category:'International', competition:'World Cup Qualifier', title:'Brazil vs Argentina', score:'0 – 0', clock:"55′", moment:'Both sides are looking for a breakthrough.' },
  { sportId:'cricket', category:'T20 cricket', competition:'T20 International', title:'India vs Australia', score:'145/4', clock:'16.0 ov', moment:'India need 36 from 24 balls.', art:'cricket' },
  { sportId:'cricket', category:'T20 cricket', competition:'IPL', title:'Mumbai vs Chennai', score:'172/6', clock:'19.0 ov', moment:'Final over of the innings.' },
  { sportId:'cricket', category:'Test cricket', competition:'Test Match', title:'England vs South Africa', score:'284/7', clock:'Day 4', moment:'A late partnership is holding firm.' },
  { sportId:'f1', category:'Grand Prix', competition:'Grand Prix · Race', title:'Ferrari vs McLaren', score:'P3 ↔ P4', clock:'Lap 44/58', moment:'Only 0.6 seconds separates the cars.', art:'f1' },
  { sportId:'f1', category:'Sprint', competition:'Sprint Race', title:'Mercedes vs Red Bull', score:'P5 ↔ P6', clock:'Lap 17/24', moment:'A position fight is developing.' },
  { sportId:'basketball', category:'NBA', competition:'NBA · Regular Season', title:'Boston vs New York', score:'94 – 91', clock:'Q4 04:22', moment:'A one-possession game late in the fourth.', art:'basketball' },
  { sportId:'basketball', category:'EuroLeague', competition:'EuroLeague', title:'Madrid vs Barcelona', score:'73 – 72', clock:'Q4 06:18', moment:'The lead has changed twice this quarter.' },
  { sportId:'tennis', category:'Grand Slams', competition:'Grand Slam · Singles', title:'Sinner vs Alcaraz', score:'6–4, 4–5', clock:'Set 2', moment:'A break point could level the match.', art:'tennis' },
  { sportId:'tennis', category:'Tour events', competition:'WTA Tour', title:'Swiatek vs Gauff', score:'7–6, 2–2', clock:'Set 2', moment:'Both players are holding serve.' },
  { sportId:'badminton', category:'World Tour', competition:'BWF World Tour', title:'Axelsen vs Ginting', score:'21–18, 18–19', clock:'Game 2', moment:'A tight finish in the second game.', art:'badminton' },
  { sportId:'badminton', category:'International', competition:'World Championship', title:'China vs Indonesia', score:'1 – 1', clock:'Decider', moment:'The deciding match is underway.' },
  { sportId:'hockey', category:'International', competition:'FIH Pro League', title:'India vs Netherlands', score:'2 – 2', clock:'Q4 08:12', moment:'A penalty corner could break the tie.', art:'hockey' },
  { sportId:'hockey', category:'Club hockey', competition:'European League', title:'Amsterdam vs Berlin', score:'1 – 0', clock:'Q3 04:31', moment:'Berlin are pushing for an equalizer.' },
  { sportId:'baseball', category:'MLB', competition:'MLB · Regular Season', title:'Yankees vs Dodgers', score:'4 – 3', clock:'8th inning', moment:'A runner is in scoring position.', art:'baseball' },
  { sportId:'baseball', category:'International', competition:'World Baseball Classic', title:'Japan vs USA', score:'2 – 2', clock:'7th inning', moment:'The game remains tied.' },
  { sportId:'american-football', category:'NFL', competition:'NFL', title:'Kansas City vs Buffalo', score:'24 – 21', clock:'Q4 06:43', moment:'Buffalo have possession late.', art:'american-football' },
  { sportId:'american-football', category:'College', competition:'College Football', title:'Texas vs Georgia', score:'17 – 17', clock:'Q3 03:14', moment:'The teams are level after a turnover.' },
  { sportId:'rugby', category:'International', competition:'Six Nations', title:'Ireland vs France', score:'21 – 19', clock:"68′", moment:'A conversion has made it a two-point match.', art:'rugby' },
  { sportId:'rugby', category:'Club rugby', competition:'Super Rugby', title:'Blues vs Chiefs', score:'28 – 24', clock:"73′", moment:'A late try could change the lead.' },
  { sportId:'volleyball', category:'International', competition:'Nations League', title:'Italy vs Poland', score:'2 – 2', clock:'Set 5', moment:'The deciding set is underway.', art:'volleyball' },
  { sportId:'volleyball', category:'Club volleyball', competition:'Champions League', title:'Perugia vs ZAKSA', score:'1 – 1', clock:'Set 3', moment:'Both teams are trading points.' },
  { sportId:'golf', category:'Majors', competition:'Major Championship', title:'Final Round · Leaders', score:'−11 / −10', clock:'Hole 16', moment:'One stroke separates the leaders.', art:'golf' },
  { sportId:'golf', category:'Tour events', competition:'PGA Tour', title:'Featured Group', score:'−7 / −6', clock:'Hole 14', moment:'The group is approaching the final holes.' },
  { sportId:'boxing', category:'Title fights', competition:'World Title Bout', title:'Lightweight Title Fight', score:'Round 9', clock:'01:18', moment:'Both fighters are still pressing forward.', art:'boxing' },
  { sportId:'boxing', category:'Undercard', competition:'International Card', title:'Welterweight Bout', score:'Round 5', clock:'00:42', moment:'The round is nearing its end.' },
  { sportId:'mma', category:'UFC', competition:'UFC Fight Night', title:'Main Event · Lightweight', score:'Round 4', clock:'03:21', moment:'The fight has moved to the ground.', art:'mma' },
  { sportId:'mma', category:'ONE Championship', competition:'ONE Championship', title:'Flyweight Title Bout', score:'Round 3', clock:'02:11', moment:'A close exchange is underway.' },
  { sportId:'kabaddi', category:'Pro Kabaddi', competition:'Pro Kabaddi League', title:'Jaipur vs Patna', score:'28 – 27', clock:'2nd half', moment:'One point separates the teams.', art:'kabaddi' },
  { sportId:'kabaddi', category:'International', competition:'Asian Games', title:'India vs Iran', score:'32 – 30', clock:'2nd half', moment:'The final raids could decide it.' },
];

const tensionScores = [94,85,74,82,78,69,89,73,92,88,84,72,87,76,91,70,79,75,90,71,86,81,95,67,83,68,80,62,77,66,93,89];
export const liveFixtures: LiveFixture[] = rows.map((row, index) => ({ ...row, id:`fixture-${index + 1}`, tension:tensionScores[index] }));
export const sportIds = sportCatalog.map(sport => sport.id);
export function sportFor(id: string) { return sportCatalog.find(sport => sport.id === id); }
export function categoriesFor(sportId: string) { return [...new Set(liveFixtures.filter(fixture => fixture.sportId === sportId).map(fixture => fixture.category))]; }

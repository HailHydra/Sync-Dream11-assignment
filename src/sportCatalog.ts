import type { Sport } from "./domain";

export type CatalogSport = {
  id: string;
  label: string;
  icon: string;
  tagline: string;
  about: string;
  competitions: string;
  watchFor: string;
  demoSport?: Sport;
};

export const sportCatalog: CatalogSport[] = [
  { id: "cricket", label: "Cricket", icon: "🏏", tagline: "Runs, wickets and last-over drama", about: "Two sides bat and bowl. In limited-overs cricket, the chasing side must reach a target before its overs or wickets run out.", competitions: "World Cup, IPL, Test cricket", watchFor: "Wickets, boundaries, required run rate", demoSport: "cricket" },
  { id: "football", label: "Football", icon: "⚽", tagline: "Ninety minutes, one big moment", about: "Two teams try to score goals over two halves. A single goal, red card or late chance can change a match quickly.", competitions: "World Cup, Premier League, Champions League", watchFor: "Goals, red cards, late chances", demoSport: "football" },
  { id: "f1", label: "Formula 1", icon: "🏎️", tagline: "Every lap changes the race", about: "Drivers race over a set number of laps. Strategy, pit stops and overtakes can reorder the field in seconds.", competitions: "Grand Prix races, Sprint races", watchFor: "Overtakes, pit stops, safety cars", demoSport: "f1" },
  { id: "basketball", label: "Basketball", icon: "🏀", tagline: "Fast breaks and tight fourth quarters", about: "Teams score by shooting into a basket. Possessions move quickly, and short scoring runs can overturn a lead.", competitions: "NBA, WNBA, EuroLeague", watchFor: "Lead changes, scoring runs, final possessions" },
  { id: "tennis", label: "Tennis", icon: "🎾", tagline: "Every point can swing a set", about: "Singles or doubles players win points, games and sets. Break points and match points carry the highest pressure.", competitions: "Grand Slams, ATP and WTA tours", watchFor: "Break points, tiebreaks, match points" },
  { id: "badminton", label: "Badminton", icon: "🏸", tagline: "Rallies decided in a blink", about: "Players hit a shuttle over a net and race to win games. Long rallies and game points can turn momentum.", competitions: "World Championships, BWF World Tour", watchFor: "Long rallies, game points, deciding games" },
  { id: "hockey", label: "Field hockey", icon: "🏑", tagline: "Quick attacks and penalty corners", about: "Teams move the ball with sticks and score from inside the shooting circle. Penalty corners are major chances.", competitions: "Olympics, Hockey World Cup, Pro League", watchFor: "Penalty corners, cards, late goals" },
  { id: "baseball", label: "Baseball", icon: "⚾", tagline: "One swing can change an inning", about: "Teams alternate batting and fielding across innings. Runners on base make each pitch more consequential.", competitions: "MLB, World Baseball Classic", watchFor: "Home runs, strikeouts, runners in scoring position" },
  { id: "american-football", label: "American football", icon: "🏈", tagline: "Every drive has a turning point", about: "Teams advance the ball in limited downs to score touchdowns or field goals. Clock management shapes close finishes.", competitions: "NFL, college football", watchFor: "Touchdowns, turnovers, fourth downs" },
  { id: "rugby", label: "Rugby", icon: "🏉", tagline: "Tries, tackles and late comebacks", about: "Teams carry or kick the ball to score tries and goals. Territory and discipline often decide close matches.", competitions: "Rugby World Cup, Six Nations", watchFor: "Tries, penalties, yellow cards" },
  { id: "volleyball", label: "Volleyball", icon: "🏐", tagline: "Set points under pressure", about: "Teams rally a ball over a net and win sets by reaching a point target with a two-point margin.", competitions: "Olympics, Volleyball Nations League", watchFor: "Set points, blocks, deciding sets" },
  { id: "golf", label: "Golf", icon: "⛳", tagline: "A leaderboard that can flip", about: "Players complete holes in as few strokes as possible. Birdies, bogeys and late-round pressure move the leaderboard.", competitions: "The Masters, The Open, PGA Tour", watchFor: "Birdies, eagles, final-hole putts" },
  { id: "boxing", label: "Boxing", icon: "🥊", tagline: "Rounds, counters and knockdowns", about: "Two fighters contest timed rounds with punches. Judges score rounds unless the fight ends early.", competitions: "World title bouts, Olympic boxing", watchFor: "Knockdowns, big exchanges, final rounds" },
  { id: "mma", label: "Mixed martial arts", icon: "🥋", tagline: "Stand-up and ground battles", about: "Fighters combine striking, wrestling and submissions. A finish can happen suddenly from either position.", competitions: "UFC, PFL, ONE Championship", watchFor: "Knockdowns, takedowns, submissions" },
  { id: "kabaddi", label: "Kabaddi", icon: "🤼", tagline: "Raid by raid tension", about: "A raider enters the opposing half to tag defenders and return safely. Tackles and all-outs swing the score.", competitions: "Pro Kabaddi League, Asian Games", watchFor: "Super raids, tackles, all-outs" },
];

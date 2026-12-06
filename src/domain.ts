export type Sport = 'football' | 'cricket' | 'f1';
export type Language = 'en' | 'hi' | 'hinglish';
export type RecapLevel = 'quick' | 'standard' | 'detailed';
export type Factors = { competitiveness: number; timePressure: number; recentEvents: number; momentum: number; significance: number };
export type LocalText = Record<Language, string>;
export type MatchEvent = {
  id: string; age: number; time: string; type: string; importance: number;
  text: LocalText; explanation: LocalText;
};
export type Match = {
  id: string; sport: Sport; tournament: string; title: string; home: string; away: string;
  score: string; clock: string; status: 'Live'; updated: string;
  factors: Factors; reason: LocalText; events: MatchEvent[]; simulationStep: number;
};
export type Preferences = { sports: Sport[]; interests: string[]; favorites: string[]; language: Language; onboarded: boolean };

export const sports: { id: Sport; label: string; icon: string; description: string }[] = [
  { id: 'cricket', label: 'Cricket', icon: '🏏', description: 'Every over, every turning point' },
  { id: 'football', label: 'Football', icon: '⚽', description: 'From kickoff to final whistle' },
  { id: 'f1', label: 'Formula 1', icon: '🏎️', description: 'Every lap, every position' }
];
export const favoriteOptions: Record<Sport, string[]> = {
  cricket: ['India', 'Australia', 'Mumbai Indians', 'Chennai Super Kings'],
  football: ['Manchester City', 'Arsenal', 'Barcelona', 'Real Madrid'],
  f1: ['Ferrari', 'McLaren', 'Mercedes', 'Red Bull Racing']
};
export const defaultPreferences: Preferences = { sports: ['cricket', 'football', 'f1'], interests: [], favorites: [], language: 'hinglish', onboarded: false };
const tx = (en: string, hi: string, hinglish: string): LocalText => ({ en, hi, hinglish });

export const weights: Factors = { competitiveness: .25, timePressure: .15, recentEvents: .25, momentum: .20, significance: .15 };
export function tension(match: Match): number {
  return Math.round((Object.keys(weights) as (keyof Factors)[]).reduce((sum, key) => sum + match.factors[key] * weights[key], 0));
}
export function ranked(matches: Match[], selected: Sport[]): Match[] {
  return matches.filter(match => selected.includes(match.sport)).sort((a, b) => tension(b) - tension(a));
}
export function eventsInWindow(match: Match, window: number | 'all'): MatchEvent[] {
  return match.events.filter(event => window === 'all' || event.age <= window).sort((a, b) => b.age - a.age);
}
export function recap(match: Match, window: number | 'all', language: Language, level: RecapLevel): string[] {
  const events = eventsInWindow(match, window).filter(event => event.importance >= 55).sort((a, b) => b.importance - a.importance);
  if (!events.length) return [tx('No significant moments in this window.','इस दौरान कोई बड़ा पल नहीं आया।','Is window mein koi bada moment nahi hua.')[language]];
  const limit = level === 'quick' ? 1 : level === 'standard' ? 3 : 7;
  return events.slice(0, limit).sort((a, b) => b.age - a.age).map(event => event.text[language]);
}

export const initialMatches: Match[] = [
  {
    id: 'city-arsenal', sport: 'football', tournament: 'Premier League', title: 'Man City vs Arsenal', home: 'Manchester City', away: 'Arsenal',
    score: '2 – 1', clock: "72'", status: 'Live', updated: 'Demo clock 72′', simulationStep: 0,
    factors: { competitiveness: 96, timePressure: 91, recentEvents: 100, momentum: 90, significance: 90 },
    reason: tx('City have regained the lead on a counterattack. Arsenal need an immediate response.','सिटी ने काउंटरअटैक पर बढ़त ली है। आर्सेनल को तुरंत जवाब देना होगा।','City ne counterattack par lead le li hai. Arsenal ko turant response dena hoga.'),
    events: [
      { id:'f1', age:7, time:"65'", type:'Substitution', importance:30, text:tx('Arsenal made a midfield substitution.','आर्सेनल ने मिडफील्ड में खिलाड़ी बदला।','Arsenal ne midfield mein substitution kiya.'), explanation:tx('A fresh midfielder may help Arsenal maintain pressure.','नया मिडफील्डर आर्सेनल का दबाव बनाए रखने में मदद कर सकता है।','Fresh midfielder Arsenal ka pressure maintain kar sakta hai.') },
      { id:'f2', age:4, time:"68'", type:'Chance', importance:68, text:tx('City created a dangerous chance.','सिटी ने गोल का अच्छा मौका बनाया।','City ne ek dangerous chance banaya.'), explanation:tx('It showed City were still threatening before their next attack.','इससे दिखा कि सिटी का आक्रमण अभी भी खतरनाक था।','Isse pata chala City ka attack abhi bhi dangerous tha.') },
      { id:'f3', age:2, time:"70'", type:'Disallowed goal', importance:87, text:tx("Arsenal's goal was ruled out for offside.",'आर्सेनल का गोल ऑफसाइड के कारण रद्द हुआ।','Arsenal ka goal offside ki wajah se cancel hua.'), explanation:tx('The score stayed level at that moment, so Arsenal missed a chance to take the lead.','उस समय स्कोर बराबर रहा, इसलिए आर्सेनल बढ़त लेने से चूक गया।','Score level raha, isliye Arsenal lead lene ka chance miss kar gaya.') },
      { id:'f4', age:0, time:"72'", type:'Goal', importance:100, text:tx('City scored on a quick counterattack to lead 2–1.','सिटी ने तेज़ काउंटरअटैक पर गोल करके 2–1 की बढ़त ली।','City ne quick counterattack par goal karke 2–1 ki lead le li.'), explanation:tx('With little time left, Arsenal now need an equalizer.','कम समय बचा है और आर्सेनल को अब बराबरी का गोल चाहिए।','Time kam hai; Arsenal ko ab equalizer chahiye.') }
    ]
  },
  {
    id: 'ferrari-mclaren', sport: 'f1', tournament: 'Grand Prix · Race', title: 'Ferrari vs McLaren', home: 'Ferrari', away: 'McLaren',
    score: 'P3 ↔ P4', clock: 'Lap 44 / 58', status: 'Live', updated: 'Demo clock lap 44', simulationStep: 0,
    factors: { competitiveness: 92, timePressure: 84, recentEvents: 92, momentum: 85, significance: 90 },
    reason: tx('The Ferrari and McLaren cars are separated by 0.6 seconds after a late pit stop.','देर से हुए पिट स्टॉप के बाद फेरारी और मैकलारेन में सिर्फ 0.6 सेकंड का अंतर है।','Late pit stop ke baad Ferrari aur McLaren ke beech sirf 0.6 second hai.'),
    events: [
      { id:'r1', age:14, time:'Lap 36', type:'Pit stop', importance:61, text:tx('Ferrari made a fast pit stop.','फेरारी ने तेज़ पिट स्टॉप किया।','Ferrari ne fast pit stop kiya.'), explanation:tx('A quick stop can protect track position.','तेज़ स्टॉप से ट्रैक पर पोज़िशन बच सकती है।','Fast stop se track position bach sakti hai.') },
      { id:'r2', age:7, time:'Lap 39', type:'Overtake', importance:86, text:tx('McLaren overtook Ferrari for P3.','मैकलारेन ने फेरारी को पीछे छोड़कर P3 ली।','McLaren ne Ferrari ko overtake karke P3 le li.'), explanation:tx('That moved McLaren onto the podium and put Ferrari under pressure.','इससे मैकलारेन पोडियम पर पहुँचा और फेरारी पर दबाव बढ़ा।','McLaren podium par aa gaya aur Ferrari par pressure badh gaya.') },
      { id:'r3', age:3, time:'Lap 41', type:'Position battle', importance:78, text:tx('Ferrari closed the gap to 0.6 seconds behind McLaren.','फेरारी मैकलारेन से सिर्फ 0.6 सेकंड पीछे रह गया।','Ferrari ab McLaren se sirf 0.6 second peeche hai.'), explanation:tx('A small gap makes an overtake possible in the next laps.','इतने कम अंतर में अगले लैप पर ओवरटेक संभव है।','Itne chhote gap mein next laps par overtake possible hai.') }
    ]
  },
  {
    id: 'india-australia', sport: 'cricket', tournament: 'T20 International · Chase', title: 'India vs Australia', home: 'India', away: 'Australia',
    score: '145 / 4', clock: '16.0 ov · target 181', status: 'Live', updated: 'Demo clock 16.0 ov', simulationStep: 0,
    factors: { competitiveness: 84, timePressure: 85, recentEvents: 79, momentum: 77, significance: 87 },
    reason: tx('India need 36 from 24 balls with six wickets left after losing two quick wickets.','दो जल्दी विकेट गिरने के बाद भारत को छह विकेट के साथ 24 गेंदों में 36 रन चाहिए।','Do quick wickets ke baad India ko 24 balls mein 36 runs chahiye, six wickets bache hain.'),
    events: [
      { id:'c1', age:12, time:'14.0 ov', type:'Boundary', importance:58, text:tx('India hit a boundary to keep the chase moving.','भारत ने चौका लगाकर रन गति बनाए रखी।','India ne boundary maar kar chase ko moving rakha.'), explanation:tx('Boundaries reduce the runs needed per ball.','चौके से हर गेंद पर चाहिए रन कम होते हैं।','Boundary se required runs per ball kam hote hain.') },
      { id:'c2', age:6, time:'15.0 ov', type:'Wicket', importance:85, text:tx('India lost a wicket in the chase.','लक्ष्य का पीछा करते हुए भारत का एक विकेट गिरा।','Chase mein India ka ek wicket gira.'), explanation:tx('A new batter must settle while the required rate stays high.','नए बल्लेबाज़ को टिकना होगा जबकि ज़रूरी रन गति ऊँची है।','New batter ko settle hona hoga, required rate high hai.') },
      { id:'c3', age:2, time:'16.0 ov', type:'Wicket', importance:91, text:tx('India lost a second quick wicket, leaving 36 needed from 24 balls.','भारत ने दूसरा जल्दी विकेट गंवाया; अब 24 गेंदों में 36 रन चाहिए।','India ka doosra quick wicket gira; ab 24 balls mein 36 chahiye.'), explanation:tx('Two quick wickets shift pressure to the remaining batters.','दो जल्दी विकेट बाकी बल्लेबाज़ों पर दबाव बढ़ाते हैं।','Do quick wickets remaining batters par pressure badhate hain.') }
    ]
  }
];

export function advanceMatch(match: Match): Match {
  const step = match.simulationStep + 1;
  const older = match.events.map(event => ({ ...event, age: event.age + 2 }));
  const sequences: Record<Sport, { type: string; score: string; clock: string; time: string; importance: number; text: LocalText; explanation: LocalText }[]> = {
    football: [
      { type:'Chance', score:'2 – 1', clock:"74'", time:"74'", importance:74, text:tx('Arsenal forced a close-range save.','आर्सेनल के नज़दीकी शॉट को गोलकीपर ने बचाया।','Arsenal ke close-range shot ko goalkeeper ne save kiya.'), explanation:tx('Arsenal are creating chances to level the score.','आर्सेनल बराबरी के मौके बना रहा है।','Arsenal equalizer ke chances bana raha hai.') },
      { type:'Goal', score:'2 – 2', clock:"76'", time:"76'", importance:100, text:tx('Arsenal equalized with a late goal: 2–2.','आर्सेनल ने देर से गोल करके स्कोर 2–2 किया।','Arsenal ne late goal karke score 2–2 kar diya.'), explanation:tx('The match is level again with little time remaining.','कम समय बचा है और मैच फिर बराबर हो गया है।','Time kam hai aur match phir level ho gaya hai.') }
    ],
    cricket: [
      { type:'Six', score:'151 / 4', clock:'16.1 ov · target 181', time:'16.1 ov', importance:84, text:tx('India hit a six; 30 runs are needed from 23 balls.','भारत ने छक्का लगाया; 23 गेंदों में 30 रन चाहिए।','India ne six maara; 23 balls mein 30 runs chahiye.'), explanation:tx('The big hit sharply reduces the required rate.','बड़े शॉट से ज़रूरी रन गति काफी कम हुई।','Big hit se required rate kaafi kam ho gaya.') },
      { type:'Wicket', score:'151 / 5', clock:'16.2 ov · target 181', time:'16.2 ov', importance:96, text:tx('India lost another wicket; 30 runs are needed from 22 balls.','भारत का एक और विकेट गिरा; 22 गेंदों में 30 रन चाहिए।','India ka ek aur wicket gira; 22 balls mein 30 runs chahiye.'), explanation:tx('Fewer wickets remain, so each dot ball now matters more.','अब कम विकेट बचे हैं, इसलिए हर खाली गेंद का असर बढ़ेगा।','Wickets kam bache hain, ab har dot ball zyada matter karti hai.') }
    ],
    f1: [
      { type:'Overtake', score:'P3 ↔ P4', clock:'Lap 45 / 58', time:'Lap 45', importance:94, text:tx('Ferrari overtook McLaren to reclaim P3.','फेरारी ने मैकलारेन को ओवरटेक करके P3 वापस ली।','Ferrari ne McLaren ko overtake karke P3 wapas le li.'), explanation:tx('Ferrari is back in a podium position.','फेरारी फिर से पोडियम पोज़िशन में है।','Ferrari phir podium position mein hai.') },
      { type:'Safety car', score:'P3 ↔ P4', clock:'Lap 46 / 58', time:'Lap 46', importance:98, text:tx('A safety car brought the field closer together.','सेफ्टी कार ने सभी कारों के बीच का अंतर घटा दिया।','Safety car ne field ko close together la diya.'), explanation:tx('The smaller gaps can change pit strategy and make the restart decisive.','कम अंतर से पिट रणनीति बदल सकती है और रीस्टार्ट अहम होगा।','Smaller gaps pit strategy change kar sakte hain; restart decisive hoga.') }
    ]
  };
  const item = sequences[match.sport][(step - 1) % 2];
  const event: MatchEvent = { id:`${match.id}-sim-${step}`, age:0, time:item.time, type:item.type, importance:item.importance, text:item.text, explanation:item.explanation };
  return {
    ...match, score:item.score, clock:item.clock, updated:`Demo update ${step}`, simulationStep:step,
    events:[...older, event],
    factors:{ ...match.factors, recentEvents:Math.min(100, match.factors.recentEvents + 6), momentum:Math.min(100, match.factors.momentum + 5), timePressure:Math.min(100, match.factors.timePressure + 3) },
    reason:tx(`New ${item.type.toLowerCase()} changes the situation: ${item.text.en}`,`नया मोड़: ${item.text.hi}`,`Naya moment: ${item.text.hinglish}`)
  };
}

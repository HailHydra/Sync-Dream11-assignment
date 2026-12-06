import { useMemo, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, ChevronRight, Compass, Home, Search, SlidersHorizontal, Sparkles, UserRound, Zap } from 'lucide-react';
import { sportCatalog } from './sportCatalog';
import { categoriesFor, liveFixtures, sportFor } from './liveFeed';
import type { LiveFixture } from './liveFeed';
import type { Language, RecapLevel } from './domain';
import { StreamPanel } from './StreamPanel';
import { useStream } from './useStream';
import { SportGlyph } from './SportGlyph';
import { RoomPanel } from './RoomPanel';

type View = 'home' | 'sports' | 'profile';
const artClasses: Record<string, string> = {
  football:'art-football', cricket:'art-cricket', f1:'art-f1', basketball:'art-basketball', tennis:'art-tennis', badminton:'art-badminton', hockey:'art-hockey', baseball:'art-baseball', 'american-football':'art-american-football', rugby:'art-rugby', volleyball:'art-volleyball', golf:'art-golf', boxing:'art-boxing', mma:'art-mma', kabaddi:'art-kabaddi',
};

function Brand() {
  return <div className="sp-brand"><span className="sp-brand-icon"><Activity size={22} strokeWidth={3}/></span><strong>SYNC</strong><span className="sp-brand-tag">SPORTS</span></div>;
}

function LiveBadge() { return <span className="sp-live-badge"><i/>DEMO LIVE</span>; }

function MatchCard({ fixture, featured, onOpen }: { fixture:LiveFixture; featured?:boolean; onOpen:()=>void }) {
  const sport = sportFor(fixture.sportId);
  return <button className={`sp-match-card ${featured?'sp-match-featured':''} ${artClasses[fixture.art || fixture.sportId] || 'sp-match-no-art'}`} onClick={onOpen}>
    {featured && <span className="sp-card-image" aria-hidden="true"/>}
    <span className="sp-card-shade" aria-hidden="true"/>
    <span className="sp-card-content">
      <span className="sp-card-top"><LiveBadge/><span className="sp-card-sport"><span><SportGlyph id={fixture.sportId} size={15}/> {sport?.label}</span>{fixture.tension >= 90 && <b>HIGH SUSPENSE</b>}</span></span>
      <span className="sp-card-main"><small>{fixture.competition} · {fixture.clock}</small><strong>{fixture.title}</strong><b>{fixture.score}</b><span className="sp-tension"><Zap size={14} fill="currentColor"/> {fixture.tension} TENSION <span className="sp-tension-track"><i style={{width:`${fixture.tension}%`}}/></span></span><em>{fixture.moment}</em></span>
      <span className="sp-card-action">Connect this match <ArrowRight size={18}/></span>
    </span>
  </button>;
}

function FixtureDetail({ fixture, onBack }: { fixture:LiveFixture; onBack:()=>void }) {
  const stream = useStream();
  const [sampleMode,setSampleMode] = useState(false);
  const [language,setLanguage] = useState<Language>('en');
  const [level,setLevel] = useState<RecapLevel>('standard');
  const [windowMinutes,setWindowMinutes] = useState<number|'all'>(10);
  const sport = sportFor(fixture.sportId);
  const hasCapture = stream.status === 'capturing' || stream.segments.length > 0;
  const showFeatures = hasCapture || sampleMode;
  return <div className="sp-detail">
    <button className="sp-back" onClick={onBack}><ArrowLeft size={20}/> Back to live matches</button>
    <div className={`sp-detail-hero ${artClasses[fixture.art || fixture.sportId] || 'sp-match-no-art'}`}>
      <span className="sp-card-image" aria-hidden="true"/><span className="sp-card-shade" aria-hidden="true"/>
      <div className="sp-detail-hero-content"><LiveBadge/><span className="sp-kicker">{sport?.label} / {fixture.category} / {fixture.competition}</span><h1>{fixture.title}</h1><div className="sp-score-line"><strong>{fixture.score}</strong><span>{fixture.clock}</span></div><div className="sp-hero-tension"><Zap size={17} fill="currentColor"/><strong>{fixture.tension}/100</strong><span>{fixture.tension >= 90 ? 'High suspense' : 'Tension score'} · {fixture.moment}</span></div></div>
    </div>
    <RoomPanel fixture={fixture} aiMoments={stream.moments}/>
    <div className="sp-detail-grid">
      <div className="sp-connect-intro"><span className="sp-step-number">01</span><div><span className="sp-kicker">CONNECT YOUR BROADCAST</span><h2>Stay with the game. We'll keep track.</h2><p>Open your broadcast in another tab, then share that tab's audio with SYNC. You can keep watching there while the agent listens for important moments.</p></div></div>
      <div className="sp-stream-wrap"><StreamPanel stream={stream} match={fixture.title} windowMinutes={windowMinutes} language={language} level={level}/></div>
      {!showFeatures && <button className="sp-sample-link" onClick={()=>setSampleMode(true)}>No stream ready? Preview this match's sample feed <ArrowRight size={16}/></button>}
      {showFeatures && <section className="sp-after-connect">
        <div className="sp-after-heading"><span className="sp-step-number">02</span><div><span className="sp-kicker">YOUR CATCH-UP</span><h2>Pick up where you left off</h2></div></div>
        <div className="sp-recap-controls">
          <label>Missed time<select value={windowMinutes} onChange={event=>setWindowMinutes(event.target.value==='all'?'all':Number(event.target.value))}><option value={2}>2 minutes</option><option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value="all">Since connection</option></select></label>
          <label>Recap length<select value={level} onChange={event=>setLevel(event.target.value as RecapLevel)}><option value="quick">Quick</option><option value="standard">Standard</option><option value="detailed">Detailed</option></select></label>
          <label>Language<select value={language} onChange={event=>setLanguage(event.target.value as Language)}><option value="en">English</option><option value="hi">Hindi</option><option value="hinglish">Hinglish</option></select></label>
        </div>
        {sampleMode && <div className="sp-sample-card"><span className="sp-sample-label"><Sparkles size={15}/> SAMPLE MATCH FEED</span><h3>{fixture.moment}</h3><p>{fixture.competition} · {fixture.clock} · {fixture.score}</p><small>Simulated event preview. Connect a stream to generate a recap from captured commentary.</small></div>}
        {hasCapture && <p className="sp-capture-prompt">The agent is listening. Its spoken moments and stream catch-up appear in the connection panel above as audio is transcribed.</p>}
      </section>}
    </div>
  </div>;
}

export default function SportsExperience() {
  const [view,setView] = useState<View>(()=>new URLSearchParams(location.search).get('view')==='sports'?'sports':'home');
  const [sportId,setSportId] = useState(()=>{const id=new URLSearchParams(location.search).get('sport');return sportCatalog.some(sport=>sport.id===id)?id!:'all';});
  const [category,setCategory] = useState('all');
  const [query,setQuery] = useState('');
  const [selected,setSelected] = useState<LiveFixture|null>(()=>liveFixtures.find(fixture=>fixture.id===new URLSearchParams(location.search).get('match'))||null);
  const displayName = localStorage.getItem('sync-display-name') || 'Fan';
  const sportsShown = sportId==='all' ? sportCatalog : sportCatalog.filter(sport=>sport.id===sportId);
  const filtered = useMemo(()=>liveFixtures.filter(fixture=>
    (sportId==='all'||fixture.sportId===sportId) && (category==='all'||fixture.category===category) &&
    `${fixture.title} ${fixture.competition} ${sportFor(fixture.sportId)?.label}`.toLowerCase().includes(query.toLowerCase())
  ),[sportId,category,query]);
  const rankedFixtures = useMemo(()=>[...filtered].sort((a,b)=>b.tension-a.tension),[filtered]);
  function clearMatchUrl() { const url=new URL(location.href); url.searchParams.delete('match'); url.searchParams.delete('room'); history.replaceState(null,'',url); }
  function chooseSport(id:string) { setSportId(id); setCategory('all'); setView('sports'); setSelected(null); clearMatchUrl(); window.scrollTo(0,0); }
  function openFixture(fixture:LiveFixture) { setSelected(fixture); const url=new URL(location.href); url.searchParams.set('match',fixture.id); history.replaceState(null,'',url); window.scrollTo(0,0); }
  function showView(next:View) { setView(next); setSelected(null); clearMatchUrl(); if(next==='home'||next==='sports'){setSportId('all');setCategory('all');setQuery('');} window.scrollTo(0,0); }
  return <div className="sp-shell">
    <aside className="sp-sidebar"><Brand/><nav aria-label="Main navigation"><button className={view==='home'&&!selected?'active':''} onClick={()=>showView('home')}><Home size={22}/> Home</button><button className={view==='sports'&&!selected?'active':''} onClick={()=>showView('sports')}><Compass size={22}/> Sports</button><button className={view==='profile'&&!selected?'active':''} onClick={()=>showView('profile')}><UserRound size={22}/> Your profile</button></nav><div className="sp-sidebar-footer"><span>YOUR SPORTS, YOUR MOMENTS</span><p>Find a match. Connect the broadcast. Never miss what matters.</p><small>Fixtures and scores are simulated for this demo.</small></div></aside>
    <div className="sp-body"><header className="sp-topbar"><Brand/><div className="sp-topbar-actions"><span className="sp-demo-pill"><i/> SIMULATED MATCHES</span><button onClick={()=>showView('profile')} aria-label="Your profile">{displayName.slice(0,1).toUpperCase()}</button></div></header>
      <main className="sp-main">
      {selected ? <FixtureDetail key={selected.id} fixture={selected} onBack={()=>{setSelected(null);clearMatchUrl();window.scrollTo(0,0);}}/> : view==='profile' ? <div className="sp-profile"><span className="sp-kicker">YOUR SPACE</span><h1>Made for {displayName}</h1><p>Choose the sports and teams you follow. Your setup is optional; live match cards are always one tap away.</p><a className="sp-primary-link" href="/?signup=1">Edit your sports profile <ArrowRight size={18}/></a><button className="sp-text-link" onClick={()=>showView('home')}>Browse live matches</button></div> : <>
        <section className="sp-welcome"><span className="sp-kicker">{view==='sports'?'SPORTS DIRECTORY':`WELCOME BACK, ${displayName.toUpperCase()}`}</span><h1>{view==='sports' ? sportId==='all'?'Every sport, one place':sportFor(sportId)?.label : 'What’s live right now'}</h1><p>{view==='sports'?'Choose a sport to see its competitions and suspenseful matches.':'Pick a match first. Connect a stream only when you want SYNC to track what you miss.'}</p></section>
        {view==='sports' && <section className="sp-sports-directory"><div className="sp-section-title"><h2>Browse sports</h2><span>15 sports · 32 demo matches</span></div><div className="sp-sports-grid">{sportCatalog.map(sport=><button key={sport.id} className={sportId===sport.id?'active':''} onClick={()=>chooseSport(sport.id)}><span><SportGlyph id={sport.id} size={25}/></span><strong>{sport.label}</strong><small>{categoriesFor(sport.id).join(' · ')}</small><ChevronRight size={17}/></button>)}</div></section>}
        <section className="sp-featured-section"><div className="sp-section-title"><h2>Most suspenseful now</h2><span>Ranked by demo tension score</span></div><div className="sp-featured-grid">{rankedFixtures.slice(0,3).map(fixture=><MatchCard key={fixture.id} fixture={fixture} featured onOpen={()=>openFixture(fixture)}/>)}</div></section>
        {view==='home' && <section className="sp-browse"><div className="sp-section-title"><h2>Explore sports</h2><span>15 sports · grouped inside</span></div><div className="sp-sport-scroll"><button className={sportId==='all'?'active':''} onClick={()=>chooseSport('all')}>All sports</button>{sportCatalog.slice(0,5).map(sport=><button className={sportId===sport.id?'active':''} key={sport.id} onClick={()=>chooseSport(sport.id)}><SportGlyph id={sport.id} size={17}/>{sport.label}</button>)}<button className="sp-browse-all" onClick={()=>showView('sports')}>Browse all 15 <ArrowRight size={16}/></button></div></section>}
        <section className="sp-feed"><div className="sp-feed-toolbar"><div><span className="sp-kicker">THE LIVE FEED</span><h2>{sportId==='all'?'Browse every sport':sportFor(sportId)?.label+' live'}</h2></div><label className="sp-search"><Search size={18}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search matches" aria-label="Search matches"/></label></div>
          {sportId!=='all' && <div className="sp-category-filter"><SlidersHorizontal size={16}/><button className={category==='all'?'active':''} onClick={()=>setCategory('all')}>All competitions</button>{categoriesFor(sportId).map(item=><button key={item} className={category===item?'active':''} onClick={()=>setCategory(item)}>{item}</button>)}</div>}
          {sportsShown.map(sport=>{const fixtures=filtered.filter(fixture=>fixture.sportId===sport.id);if(!fixtures.length)return null;const groups=[...new Set(fixtures.map(fixture=>fixture.category))];return <div className="sp-sport-group" key={sport.id}><button className="sp-sport-heading" onClick={()=>chooseSport(sport.id)}><span className="sp-group-icon"><SportGlyph id={sport.id} size={24}/></span><span><strong>{sport.label}</strong><small>{groups.length} competitions · {fixtures.length} matches</small></span><ChevronRight size={19}/></button>{groups.map(group=><div className="sp-competition" key={group}><h3>{group}</h3><div className="sp-fixture-list">{fixtures.filter(fixture=>fixture.category===group).map(fixture=><MatchCard key={fixture.id} fixture={fixture} onOpen={()=>openFixture(fixture)}/>)}</div></div>)}</div>})}
          {!filtered.length && <div className="sp-empty">No matches match that search. Try another sport or competition.</div>}
        </section>
      </>}
      </main>
    </div>
    <nav className="sp-mobile-nav" aria-label="Mobile navigation"><button className={view==='home'&&!selected?'active':''} onClick={()=>showView('home')}><Home size={21}/>Home</button><button className={view==='sports'&&!selected?'active':''} onClick={()=>showView('sports')}><Compass size={21}/>Sports</button><button className={view==='profile'&&!selected?'active':''} onClick={()=>showView('profile')}><UserRound size={21}/>Profile</button></nav>
  </div>;
}

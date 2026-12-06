import { ArrowRight, Heart } from 'lucide-react';
import { sports, tension } from './domain';
import type { Match, Preferences } from './domain';

export function ForYou({ matches, prefs, onOpen, onManage, onConnect }: {
  matches: Match[]; prefs: Preferences; onOpen: (id:string)=>void; onManage:()=>void; onConnect:()=>void;
}) {
  const favoriteMatches = matches.filter(match=>prefs.favorites.includes(match.home)||prefs.favorites.includes(match.away));
  const picks = (favoriteMatches.length?favoriteMatches:matches).slice(0,2);
  const reason = prefs.favorites.length
    ? `Because you follow ${prefs.favorites.slice(0,2).join(' and ')}${prefs.favorites.length>2?' and more':''}`
    : `From ${prefs.sports.map(id=>sports.find(s=>s.id===id)?.label).join(', ')}`;
  return <section className="for-you" aria-label="Personalized matches"><div className="for-you-head"><div><span>YOUR CORNER</span><h2>For you</h2><p>{reason}</p></div><Heart size={20}/></div><div className="for-you-list">{picks.map(match=><button key={match.id} className="for-you-match" onClick={()=>onOpen(match.id)}><span>{sports.find(s=>s.id===match.sport)?.label} · {match.tournament}</span><strong>{match.title}</strong><small>{match.score} · {match.clock}</small><span className="for-you-action">Follow this match <ArrowRight size={14}/></span></button>)}</div><div className="for-you-footer"><button className="for-you-manage" onClick={onManage}>{prefs.favorites.length?'Edit your teams':'Pick teams to follow'} <ArrowRight size={15}/></button><button className="for-you-connect" onClick={onConnect}>Connect a stream <ArrowRight size={15}/></button></div></section>;
}

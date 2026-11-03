import { useState, type FormEvent } from 'react';
import { CalendarDays, Trophy } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { callEdgeFunction } from '@/lib/edgeFunction';

type Team = { id: string; name: string; badge: string; league: string; stadium: string; country: string };
type Match = { id: string; title: string; date: string; home: string; away: string; homeScore: string | null; awayScore: string | null };
type Events = { last: Match[]; next: Match[] };

function MatchList({ matches, empty }: { matches: Match[]; empty: string }) {
  if (matches.length === 0) return <p className="text-sm text-black/60">{empty}</p>;
  return <ul className="space-y-2">
    {matches.map(match => <li key={match.id} className="rounded-2xl bg-brand-cream px-4 py-3 text-sm">
      <p className="font-bold">{match.home} {match.homeScore ?? ''} {match.homeScore !== null ? '-' : 'vs'} {match.awayScore ?? ''} {match.away}</p>
      {match.date && <p className="text-xs text-black/55">{new Date(`${match.date}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
    </li>)}
  </ul>;
}

export default function SportsCard() {
  const [query, setQuery] = useState('');
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [selected, setSelected] = useState<Team | null>(null);
  const [events, setEvents] = useState<Events | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setError(''); setLoading(true); setSelected(null); setEvents(null);
    try {
      const data = await callEdgeFunction<{ teams: Team[] }>('explora', { action: 'sports_search', query: query.trim() });
      setTeams(data.teams);
    } catch (err) {
      setTeams(null);
      setError(err instanceof Error ? err.message : '');
    } finally { setLoading(false); }
  };

  const pick = async (team: Team) => {
    setSelected(team); setEvents(null); setError(''); setLoading(true);
    try {
      setEvents(await callEdgeFunction<Events>('explora', { action: 'sports_events', teamId: team.id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '');
    } finally { setLoading(false); }
  };

  return <ExploreShell
    wide
    title="Equipos y partidos"
    icon={<Trophy size={20} />}
    source={{ label: 'TheSportsDB', url: 'https://www.thesportsdb.com/' }}
    intro="Busca un equipo y descubre su liga, su estadio y su país, además de sus últimos resultados y sus próximos partidos."
    tip="Escribe el nombre de un club, por ejemplo Real Madrid o Barcelona, y elige el equipo de la lista."
  >
    <form onSubmit={search} className="flex gap-3">
      <label htmlFor="sports-search" className="sr-only">Buscar equipo</label>
      <input id="sports-search" value={query} onChange={event => setQuery(event.target.value)} className="input" placeholder="Nombre del equipo" />
      <button type="submit" disabled={loading} className="btn shrink-0 bg-brand-ink text-white disabled:opacity-60">Buscar</button>
    </form>

    <div className="mt-6">
      {loading && <ExploreLoading />}
      {!loading && error && <ExploreError message={error} />}
      {!loading && !error && teams && teams.length === 0 && <p className="text-sm text-black/60">No hemos encontrado ningún equipo con ese nombre.</p>}
      {!loading && !error && teams && teams.length > 0 && !selected && <div className="grid gap-3 sm:grid-cols-2">
        {teams.map(team => <button key={team.id} onClick={() => pick(team)} className="flex items-center gap-4 rounded-3xl bg-brand-cream p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card">
          {team.badge ? <img src={team.badge} alt="" className="h-12 w-12 shrink-0 object-contain" loading="lazy" /> : <div className="h-12 w-12 shrink-0 rounded-full bg-brand-lavender" />}
          <div className="min-w-0"><p className="font-extrabold">{team.name}</p><p className="truncate text-xs text-black/60">{[team.league, team.stadium, team.country].filter(Boolean).join(' · ')}</p></div>
        </button>)}
      </div>}
      {!loading && !error && selected && events && <div className="space-y-6">
        <div className="flex items-center gap-4">
          {selected.badge && <img src={selected.badge} alt="" className="h-14 w-14 object-contain" />}
          <div><p className="font-extrabold">{selected.name}</p><p className="text-xs text-black/60">{[selected.league, selected.stadium, selected.country].filter(Boolean).join(' · ')}</p></div>
          <button onClick={() => setSelected(null)} className="ml-auto text-sm font-bold text-brand-purple underline underline-offset-4">Otro equipo</button>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div><p className="mb-3 flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={16} /> Últimos resultados</p><MatchList matches={events.last} empty="Sin resultados recientes." /></div>
          <div><p className="mb-3 flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={16} /> Próximos partidos</p><MatchList matches={events.next} empty="Sin partidos programados." /></div>
        </div>
      </div>}
    </div>
  </ExploreShell>;
}

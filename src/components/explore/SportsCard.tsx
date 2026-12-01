import { useState, type FormEvent } from 'react';
import { CalendarDays, Trophy } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { requestJson, toApiRequestError, type ApiRequestError } from '@/lib/apiRequest';

type Team = { id: string; name: string; badge: string; league: string; stadium: string; country: string };
type Match = { id: string; title: string; date: string; home: string; away: string; homeScore: string | null; awayScore: string | null };
type Events = { last: Match[]; next: Match[] };
type RawRecord = Record<string, string | null | undefined>;

const SPORTS_BASE = 'https://www.thesportsdb.com/api/v1/json/123/';
const NO_RESULTS = 'No hemos encontrado resultados';

const text = (value: string | null | undefined) => (value ?? '').trim();

function toTeam(raw: RawRecord): Team {
  return { id: text(raw.idTeam), name: text(raw.strTeam), badge: text(raw.strTeamBadge), league: text(raw.strLeague), stadium: text(raw.strStadium), country: text(raw.strCountry) };
}

function toMatch(raw: RawRecord): Match {
  return {
    id: text(raw.idEvent),
    title: text(raw.strEvent),
    date: text(raw.dateEvent),
    home: text(raw.strHomeTeam),
    away: text(raw.strAwayTeam),
    homeScore: text(raw.intHomeScore) || null,
    awayScore: text(raw.intAwayScore) || null,
  };
}

async function searchTeams(query: string): Promise<Team[]> {
  const data = await requestJson<{ teams?: RawRecord[] | null }>(`${SPORTS_BASE}searchteams.php?t=${encodeURIComponent(query)}`);
  return (data.teams ?? []).slice(0, 6).map(toTeam);
}

async function loadEvents(teamId: string): Promise<Events> {
  const [last, next] = await Promise.all([
    requestJson<{ results?: RawRecord[] | null }>(`${SPORTS_BASE}eventslast.php?id=${encodeURIComponent(teamId)}`),
    requestJson<{ events?: RawRecord[] | null }>(`${SPORTS_BASE}eventsnext.php?id=${encodeURIComponent(teamId)}`),
  ]);
  return {
    last: (last.results ?? []).slice(0, 5).map(toMatch),
    next: (next.events ?? []).slice(0, 5).map(toMatch),
  };
}

function MatchList({ matches }: { matches: Match[] }) {
  if (matches.length === 0) return <p className="text-sm text-black/60">{NO_RESULTS}</p>;
  return <ul className="space-y-2">
    {matches.map(match => <li key={match.id} className="rounded-2xl bg-brand-cream px-4 py-3 text-sm">
      <p className="font-bold">{match.home} {match.homeScore ?? ''} {match.homeScore !== null ? '-' : 'vs'} {match.awayScore ?? ''} {match.away}</p>
      {match.date && <p className="text-xs text-black/55">{new Date(`${match.date}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
    </li>)}
  </ul>;
}

export default function SportsCard({ onUse }: { onUse: () => Promise<boolean> }) {
  const [query, setQuery] = useState('');
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [selected, setSelected] = useState<Team | null>(null);
  const [events, setEvents] = useState<Events | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiRequestError | null>(null);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2 || !(await onUse())) return;
    setError(null); setLoading(true); setSelected(null); setEvents(null);
    try {
      setTeams(await searchTeams(query.trim()));
    } catch (err) {
      setTeams(null);
      setError(toApiRequestError(err));
    } finally { setLoading(false); }
  };

  const pick = async (team: Team) => {
    setSelected(team); setEvents(null); setError(null); setLoading(true);
    try {
      setEvents(await loadEvents(team.id));
    } catch (err) {
      setError(toApiRequestError(err));
    } finally { setLoading(false); }
  };

  return <ExploreShell
    wide
    title="Equipos y partidos"
    icon={<Trophy size={20} />}
    source={{ label: 'TheSportsDB', url: 'https://www.thesportsdb.com/' }}
    intro="Busca tu equipo y te enseño su escudo, sus resultados y sus próximos partidos."
    tip="Escribe el nombre de un club, por ejemplo Real Madrid o Barcelona, y elige el equipo de la lista."
  >
    <form onSubmit={search} className="flex gap-3">
      <label htmlFor="sports-search" className="sr-only">Buscar equipo</label>
      <input id="sports-search" value={query} onChange={event => setQuery(event.target.value)} className="input" placeholder="Nombre del equipo" />
      <button type="submit" disabled={loading} className="btn shrink-0 bg-brand-ink text-white disabled:opacity-60">Buscar</button>
    </form>

    <div className="mt-6">
      {loading && <ExploreLoading />}
      {!loading && error && <ExploreError detail={error.detail} />}
      {!loading && !error && teams && teams.length === 0 && <p className="text-sm text-black/60">{NO_RESULTS}</p>}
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
          <div><p className="mb-3 flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={16} /> Últimos resultados</p><MatchList matches={events.last} /></div>
          <div><p className="mb-3 flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={16} /> Próximos partidos</p><MatchList matches={events.next} /></div>
        </div>
      </div>}
    </div>
  </ExploreShell>;
}

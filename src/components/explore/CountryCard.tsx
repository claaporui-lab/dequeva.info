import { useState, type FormEvent } from 'react';
import { Globe } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { callEdgeFunction } from '@/lib/edgeFunction';

type Country = { name: string; capital: string; flag: string; flagUrl: string; languages: string[]; currencies: string[]; callingCode: string };

export default function CountryCard() {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState<Country | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setError(''); setLoading(true); setCountry(null);
    try {
      setCountry(await callEdgeFunction<Country>('explora', { action: 'country', query: query.trim() }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '');
    } finally { setLoading(false); }
  };

  const rows: [string, string][] = country ? [
    ['Capital', country.capital || '—'],
    ['Idiomas', country.languages.join(', ') || '—'],
    ['Moneda', country.currencies.join(', ') || '—'],
    ['Prefijo telefónico', country.callingCode || '—'],
  ] : [];

  return <ExploreShell
    title="Países"
    icon={<Globe size={20} />}
    source={{ label: 'Countries.dev', url: 'https://countries.dev/' }}
    intro="Consulta la capital, los idiomas, la moneda y el prefijo telefónico de cualquier país del mundo."
    tip="El buscador funciona con el nombre en inglés, por ejemplo Spain, Japan o Chile."
  >
    <form onSubmit={search} className="flex gap-3">
      <label htmlFor="country-search" className="sr-only">Buscar país</label>
      <input id="country-search" value={query} onChange={event => setQuery(event.target.value)} className="input" placeholder="Nombre del país en inglés" />
      <button type="submit" disabled={loading} className="btn shrink-0 bg-brand-ink text-white disabled:opacity-60">Buscar</button>
    </form>

    <div className="mt-6">
      {loading && <ExploreLoading />}
      {!loading && error && <ExploreError message={error} />}
      {!loading && !error && country && <div className="space-y-4">
        <div className="flex items-center gap-4">
          {country.flagUrl ? <img src={country.flagUrl} alt={`Bandera de ${country.name}`} className="h-14 w-20 rounded-xl object-cover shadow-card" /> : <span className="text-5xl" aria-hidden="true">{country.flag}</span>}
          <p className="text-xl font-extrabold">{country.name}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {rows.map(([label, value]) => <div key={label} className="rounded-2xl bg-brand-cream p-3"><dt className="text-xs font-bold uppercase tracking-wider text-black/50">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}
        </dl>
      </div>}
    </div>
  </ExploreShell>;
}

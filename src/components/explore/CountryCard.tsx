import { useState, type FormEvent } from 'react';
import { Globe } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { requestJson, toApiRequestError, type ApiRequestError } from '@/lib/apiRequest';

type Country = { name: string; capital: string; flag: string; flagUrl: string; languages: string[]; currencies: string[]; callingCode: string };
type RawCountry = {
  name?: string;
  capital?: string;
  flag?: string;
  flags?: { png?: string };
  languages?: { name?: string }[];
  currencies?: { name?: string }[];
  callingCodes?: string[];
};

const NO_RESULTS = 'No hemos encontrado resultados';
const COUNTRY_FIELDS = 'name,capital,flag,flags,languages,currencies,callingCodes';

async function searchCountry(query: string): Promise<Country | null> {
  const data = await requestJson<RawCountry[]>(`https://countries.dev/name/${encodeURIComponent(query)}?fullText=true&fields=${COUNTRY_FIELDS}`);
  const raw = data[0];
  if (!raw) return null;
  const callingCode = raw.callingCodes?.[0];
  return {
    name: raw.name ?? '',
    capital: raw.capital ?? '',
    flag: raw.flag ?? '',
    flagUrl: raw.flags?.png ?? '',
    languages: (raw.languages ?? []).map(l => l.name ?? '').filter(Boolean),
    currencies: (raw.currencies ?? []).map(c => c.name ?? '').filter(Boolean),
    callingCode: callingCode ? `+${callingCode}` : '',
  };
}

export default function CountryCard({ onUse }: { onUse: () => Promise<boolean> }) {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState<Country | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiRequestError | null>(null);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2 || !(await onUse())) return;
    setError(null); setNotFound(false); setLoading(true); setCountry(null);
    try {
      const result = await searchCountry(query.trim());
      setCountry(result);
      setNotFound(result === null);
    } catch (err) {
      const apiError = toApiRequestError(err);
      if (apiError.status === 404) setNotFound(true);
      else setError(apiError);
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
    intro="Dime un país y te cuento su capital, su bandera, sus idiomas y su moneda."
    tip="El buscador funciona con el nombre en inglés, por ejemplo Spain, Japan o Chile."
  >
    <form onSubmit={search} className="flex gap-3">
      <label htmlFor="country-search" className="sr-only">Buscar país</label>
      <input id="country-search" value={query} onChange={event => setQuery(event.target.value)} className="input" placeholder="Nombre del país en inglés" />
      <button type="submit" disabled={loading} className="btn shrink-0 bg-brand-ink text-white disabled:opacity-60">Buscar</button>
    </form>

    <div className="mt-6">
      {loading && <ExploreLoading />}
      {!loading && error && <ExploreError detail={error.detail} />}
      {!loading && !error && notFound && <p className="text-sm text-black/60">{NO_RESULTS}</p>}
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

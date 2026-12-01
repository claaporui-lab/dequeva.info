import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';

type Quake = { id: string; magnitude: number; place: string; time: number; url: string };
type UsgsFeature = { id: string; properties: { mag: number | null; place: string | null; time: number; url: string } };

const USGS_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson';
const LOAD_ERROR = 'Ahora mismo no podemos cargar esto';

function magnitudeStyle(magnitude: number) {
  if (magnitude >= 6) return 'bg-red-600 text-white';
  if (magnitude >= 5) return 'bg-brand-orange text-brand-ink';
  return 'bg-brand-blue text-brand-ink';
}

async function loadQuakes(signal: AbortSignal): Promise<Quake[]> {
  const response = await fetch(USGS_URL, { signal });
  if (!response.ok) throw new Error(`USGS ${response.status}`);
  const data = await response.json() as { features?: UsgsFeature[] };
  const features = Array.isArray(data.features) ? data.features : [];
  return features
    .map(f => ({
      id: f.id,
      magnitude: typeof f.properties.mag === 'number' ? f.properties.mag : 0,
      place: f.properties.place ?? '',
      time: f.properties.time,
      url: f.properties.url ?? '',
    }))
    .sort((a, b) => b.time - a.time)
    .slice(0, 10);
}

export default function QuakesCard({ onUse }: { onUse: () => Promise<boolean> }) {
  const [state, setState] = useState<{ loading: boolean; quakes: Quake[] | null }>({ loading: true, quakes: null });

  useEffect(() => {
    const controller = new AbortController();
    onUse().then(allowed => {
      if (!allowed) { setState({ loading: false, quakes: [] }); return; }
      return loadQuakes(controller.signal)
        .then(quakes => setState({ loading: false, quakes }))
        .catch(() => { if (!controller.signal.aborted) setState({ loading: false, quakes: null }); });
    });
    return () => controller.abort();
  }, [onUse]);

  const { loading, quakes } = state;
  const body = loading ? <ExploreLoading /> : !quakes ? <ExploreError message={LOAD_ERROR} /> : quakes.length === 0
    ? <p className="text-sm font-semibold text-black/70">Hoy no ha habido terremotos de magnitud 4,5 o más</p>
    : <ul className="divide-y divide-black/5">
      {quakes.map(quake => <li key={quake.id} className="flex items-center gap-4 py-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${magnitudeStyle(quake.magnitude)}`}>{quake.magnitude.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{quake.place || 'Lugar sin determinar'}</p>
          <p className="text-xs text-black/55">{new Date(quake.time).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
        </div>
        {quake.url && <a href={quake.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-bold text-brand-purple underline underline-offset-4">Detalle</a>}
      </li>)}
    </ul>;

  return <ExploreShell
    title="Terremotos de hoy"
    icon={<Activity size={20} />}
    source={{ label: 'USGS', url: 'https://earthquake.usgs.gov/earthquakes/map/' }}
    intro="Yo vigilo los terremotos de las últimas 24 horas para que no te pierdas ninguno."
    tip="Pulsa «Detalle» en cualquier terremoto para ver su ficha con el mapa."
  >{body}</ExploreShell>;
}

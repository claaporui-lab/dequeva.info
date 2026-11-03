import { useState } from 'react';
import { Camera } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { useExploreData } from '@/components/explore/useExploreData';

type Apod = { title: string; date: string; explanation: string; translated: boolean; mediaType: 'image' | 'video'; url: string; hdurl: string; copyright: string };

const SHORT_LENGTH = 260;

export default function ApodCard() {
  const { data, error, loading } = useExploreData<Apod>({ action: 'apod' });
  const [expanded, setExpanded] = useState(false);

  const body = loading ? <ExploreLoading /> : error || !data ? <ExploreError message={error} /> : (
    <div className="space-y-4">
      {data.mediaType === 'image'
        ? <img src={data.hdurl || data.url} alt={data.title} className="aspect-video w-full rounded-3xl object-cover" loading="lazy" />
        : <a href={data.url} target="_blank" rel="noopener noreferrer" className="btn bg-brand-blue text-brand-ink"><Camera size={17} /> Ver el vídeo del día</a>}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-black/50">{new Date(data.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</p>
        <h4 className="mt-1 text-xl font-extrabold leading-tight">{data.title}</h4>
        <p className="mt-3 text-sm leading-relaxed text-black/70">
          {expanded || data.explanation.length <= SHORT_LENGTH ? data.explanation : `${data.explanation.slice(0, SHORT_LENGTH).trimEnd()}...`}
        </p>
        {data.explanation.length > SHORT_LENGTH && <button onClick={() => setExpanded(!expanded)} className="mt-2 text-sm font-bold text-brand-purple underline underline-offset-4">{expanded ? 'Leer menos' : 'Leer más'}</button>}
        {!data.translated && <p className="mt-2 text-xs font-semibold text-brand-orange">La traducción no está disponible ahora mismo, así que el texto se muestra en inglés.</p>}
        {data.copyright && <p className="mt-2 text-xs text-black/50">Imagen: {data.copyright}</p>}
      </div>
    </div>
  );

  return <ExploreShell
    title="Foto del día"
    icon={<Camera size={20} />}
    source={{ label: 'NASA (APOD)', url: 'https://apod.nasa.gov/apod/' }}
    intro="Cada día, la NASA elige una imagen del universo y explica qué se ve en ella: galaxias, nebulosas, planetas o eclipses."
    tip="Pulsa «Leer más» para ver la explicación completa de la foto de hoy."
  >{body}</ExploreShell>;
}

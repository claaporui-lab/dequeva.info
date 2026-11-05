import { useState } from 'react';
import { Camera, Languages } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { useExploreData } from '@/components/explore/useExploreData';
import { callEdgeFunction } from '@/lib/edgeFunction';

type Apod = { title: string; date: string; explanation: string; mediaType: 'image' | 'video'; url: string; hdurl: string; copyright: string };

const SHORT_LENGTH = 260;
const CHUNK_LENGTH = 1200;

function splitIntoChunks(text: string): string[] {
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > CHUNK_LENGTH) {
    const cut = rest.lastIndexOf(' ', CHUNK_LENGTH);
    const at = cut > 0 ? cut : CHUNK_LENGTH;
    chunks.push(rest.slice(0, at));
    rest = rest.slice(at).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

export default function ApodCard() {
  const { data, error, loading } = useExploreData<Apod>({ action: 'apod' });
  const [expanded, setExpanded] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState('');

  const translate = async (explanation: string) => {
    setTranslating(true);
    setTranslationError('');
    try {
      const parts: string[] = [];
      for (const chunk of splitIntoChunks(explanation)) {
        const result = await callEdgeFunction<{ reply?: unknown }>('agent', { message: `Traduce al español este texto. Devuelve solo la traducción, sin añadir nada más:\n\n${chunk}` });
        if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('Respuesta vacía');
        parts.push(result.reply.trim());
      }
      setTranslation(parts.join(' '));
    } catch {
      setTranslationError('No se ha podido traducir');
    } finally {
      setTranslating(false);
    }
  };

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
        {data.explanation && <div className="mt-4">
          <button onClick={() => translate(data.explanation)} disabled={translating} className="btn bg-brand-ink text-white disabled:opacity-60"><Languages size={16} /> {translating ? 'Traduciendo...' : 'Traducir al español'}</button>
          {translationError && <p role="alert" className="mt-3 text-sm font-semibold text-red-800">{translationError}</p>}
          {translation && <p className="mt-3 rounded-2xl bg-brand-cream p-4 text-sm leading-relaxed text-black/70">{translation}</p>}
        </div>}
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

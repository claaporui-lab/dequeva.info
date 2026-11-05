import { useEffect, useState } from 'react';
import { Camera, Languages } from 'lucide-react';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { toApiRequestError, type ApiRequestError } from '@/lib/apiRequest';
import { callEdgeFunction } from '@/lib/edgeFunction';

type Apod = { title: string; date: string; explanation: string; url: string; hdurl: string; copyright: string };

const SHORT_LENGTH = 260;
const CHUNK_LENGTH = 1200;
const CACHE_KEY = 'dqv-apod-last';
const SPANISH_WORDS = /\b(el|la|los|las|de|que|y|en|del|con|por|una|para)\b/gi;
const ENGLISH_WORDS = /\b(the|and|of|is|are|with|from|this|that|which|to)\b/gi;

function isSpanish(text: string): boolean {
  return (text.match(SPANISH_WORDS)?.length ?? 0) > (text.match(ENGLISH_WORDS)?.length ?? 0);
}

function readCachedApod(): Apod | null {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Partial<Apod> | null;
    if (!value || typeof value.title !== 'string' || typeof value.date !== 'string' || typeof value.explanation !== 'string' || typeof value.url !== 'string') return null;
    return { title: value.title, date: value.date, explanation: value.explanation, url: value.url, hdurl: value.hdurl ?? '', copyright: value.copyright ?? '' };
  } catch {
    return null;
  }
}

function saveCachedApod(apod: Apod) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(apod));
  } catch {
    // Sin almacenamiento disponible la foto simplemente no se guarda
  }
}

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
  const [apod, setApod] = useState<Apod | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiRequestError | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState('');

  useEffect(() => {
    let active = true;
    callEdgeFunction<Apod>('explora', { action: 'apod' })
      .then(result => {
        if (!active) return;
        saveCachedApod(result);
        setApod(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const cached = readCachedApod();
        setApod(cached);
        setError(cached ? null : toApiRequestError(err));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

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
      setTranslationError('No se ha podido traducir. Te dejamos el texto original.');
    } finally {
      setTranslating(false);
    }
  };

  const body = loading ? <ExploreLoading /> : !apod ? (
    <div className="space-y-4">
      <ExploreError message="Ahora mismo no podemos cargar la foto del día" detail={error?.detail} />
      <a href="https://apod.nasa.gov/apod/" target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-brand-purple underline underline-offset-4">Ver la foto del día en apod.nasa.gov</a>
    </div>
  ) : (
    <div className="space-y-4">
      <img src={apod.hdurl || apod.url} alt={apod.title} className="aspect-video w-full rounded-3xl object-cover" loading="lazy" />
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-black/50">Foto del {new Date(apod.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</p>
        <h4 className="mt-1 text-xl font-extrabold leading-tight">{apod.title}</h4>
        <p className="mt-3 text-sm leading-relaxed text-black/70">
          {expanded || apod.explanation.length <= SHORT_LENGTH ? apod.explanation : `${apod.explanation.slice(0, SHORT_LENGTH).trimEnd()}...`}
        </p>
        {apod.explanation.length > SHORT_LENGTH && <button onClick={() => setExpanded(!expanded)} className="mt-2 text-sm font-bold text-brand-purple underline underline-offset-4">{expanded ? 'Leer menos' : 'Leer más'}</button>}
        {apod.explanation && !isSpanish(apod.explanation) && <div className="mt-4">
          <button onClick={() => translate(apod.explanation)} disabled={translating} className="btn bg-brand-ink text-white disabled:opacity-60"><Languages size={16} /> {translating ? 'Traduciendo...' : 'Traducir al español'}</button>
          {translationError && <p role="alert" className="mt-3 text-sm font-semibold text-red-800">{translationError}</p>}
          {translation && <p className="mt-3 rounded-2xl bg-brand-cream p-4 text-sm leading-relaxed text-black/70">{translation}</p>}
        </div>}
        {apod.copyright && <p className="mt-2 text-xs text-black/50">Imagen: {apod.copyright}</p>}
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

import { useEffect, useState } from 'react';
import { Mic2, Play } from 'lucide-react';
import AudioPlayer from '@/components/AudioPlayer';
import Mascot from '@/components/Mascot';
import { callEdgeFunction } from '@/lib/edgeFunction';
import { getVisitorKey } from '@/lib/freeUsage';
import { episodeTypeLabel, formatDate, formatDuration } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Episode } from '@/lib/types';
import { ApiRequestError } from '@/lib/apiRequest';

type PremiumEpisode = Episode & { audioUrl: string | null };
const EPISODE_COLUMNS = 'id, kind, title, description, published_at, audio_path, spotify_url, episode_type, duration_minutes, created_at';

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-4xl bg-brand-cream p-8 shadow-soft md:p-10"><Mic2 size={36} className="mb-5 text-brand-pink" /><h3 className="text-2xl font-extrabold">{text}</h3></div>;
}

function PremiumEpisodes({ episodes, isMember, onRequireMember }: { episodes: PremiumEpisode[]; isMember: boolean; onRequireMember: () => void }) {
  const [guestUrls, setGuestUrls] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const preview = async (episode: PremiumEpisode) => {
    if (!episode.audio_path || busyId) return;
    setBusyId(episode.id); setError('');
    try {
      const result = await callEdgeFunction<{ url?: string }>('premium-audio', { path: episode.audio_path, visitorKey: getVisitorKey() });
      if (!result.url) throw new Error('audio');
      setGuestUrls(current => ({ ...current, [episode.id]: result.url as string }));
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 403) onRequireMember();
      else setError('No se ha podido cargar el audio. Inténtalo de nuevo.');
    } finally { setBusyId(null); }
  };

  if (episodes.length === 0) return <div className="mt-8"><EmptyState text="Muy pronto: nuestra primera tertulia" /></div>;
  return <div className="mt-8 space-y-4">{error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}{episodes.map(ep => {
    const url = ep.audioUrl ?? guestUrls[ep.id] ?? null;
    return <article key={ep.id} className="rounded-3xl bg-white p-6 shadow-card">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-purple">{ep.episode_type ? episodeTypeLabel[ep.episode_type] : 'Premium'}</p>
      <h3 className="mt-2 text-xl font-extrabold">{ep.title}</h3>
      <p className="mt-1 text-xs text-black/50">{formatDate(ep.published_at)}{ep.duration_minutes ? ` · ${formatDuration(ep.duration_minutes)}` : ''}</p>
      <p className="mt-3 text-sm leading-relaxed text-black/65">{ep.description}</p>
      {url ? <AudioPlayer url={url} episodeId={ep.id} /> : isMember ? <p className="mt-4 text-sm text-black/50">El audio no está disponible en este momento.</p> : <button onClick={() => preview(ep)} disabled={busyId !== null} className="btn mt-4 bg-brand-purple text-white disabled:opacity-60"><Play size={16} /> {busyId === ep.id ? 'Cargando...' : 'Escuchar una prueba'}</button>}
    </article>;
  })}</div>;
}

export default function Podcast({ isMember, onRequireMember }: { isMember: boolean; onRequireMember: () => void }) {
  const [premiumEpisodes, setPremiumEpisodes] = useState<PremiumEpisode[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.from('episodes').select(EPISODE_COLUMNS).eq('kind', 'premium').order('published_at', { ascending: false });
      const list = (data as Episode[]) ?? [];
      const withUrls = await Promise.all(list.map(async ep => {
        if (!isMember || !ep.audio_path) return { ...ep, audioUrl: null };
        const { data: signed } = await supabase.storage.from('episode-audio').createSignedUrl(ep.audio_path, 3600);
        return { ...ep, audioUrl: signed?.signedUrl ?? null };
      }));
      if (active) setPremiumEpisodes(withUrls);
    })();
    return () => { active = false; };
  }, [isMember]);

  return <section id="podcast" className="bg-brand-pink"><div className="section-wrap">
    <div className="grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-start">
      <div className="flex items-start gap-5"><div><p className="eyebrow text-brand-ink">Dale al play</p><h2 className="section-title">Podcast premium · tertulias, debates y temas concretos</h2><p className="mt-6 text-lg leading-relaxed text-black/75">Conversaciones propias para escuchar con calma y entender mejor lo que pasa.</p></div><Mascot posture="reading" className="h-[132px] w-auto shrink-0 md:h-[220px]" /></div>
      {isMember ? <PremiumEpisodes episodes={premiumEpisodes} isMember onRequireMember={onRequireMember} /> : <PremiumEpisodes episodes={premiumEpisodes} isMember={false} onRequireMember={onRequireMember} />}
    </div>
  </div></section>;
}

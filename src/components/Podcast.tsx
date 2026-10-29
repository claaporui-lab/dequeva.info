import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Headphones, LockKeyhole, Mic2 } from 'lucide-react';
import AudioPlayer from '@/components/AudioPlayer';
import { episodeTypeLabel, formatDate, formatDuration } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Episode } from '@/lib/types';

const EPISODE_COLUMNS = 'id, kind, title, description, published_at, audio_path, spotify_url, episode_type, duration_minutes, created_at';

type PremiumEpisode = Episode & { audioUrl: string | null };

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-4xl bg-brand-cream p-8 shadow-soft md:p-10"><Mic2 size={36} className="mb-5 text-brand-pink" /><h3 className="text-2xl font-extrabold">{text}</h3></div>;
}

function FreeEpisodes({ episodes }: { episodes: Episode[] }) {
  return <div className="mt-8 space-y-4">
    <a href="https://open.spotify.com" target="_blank" rel="noreferrer" className="btn bg-brand-ink text-white">Escúchanos gratis en Spotify <Headphones size={18} /></a>
    {episodes.length === 0 ? <EmptyState text="Muy pronto: nuestro primer episodio" /> : episodes.map(ep => <a key={ep.id} href={ep.spotify_url ?? undefined} target="_blank" rel="noreferrer" className="group block rounded-3xl bg-brand-cream p-6 shadow-card transition hover:-translate-y-1">
      <p className="text-xs font-bold uppercase tracking-widest text-black/50">{formatDate(ep.published_at)}{ep.duration_minutes ? ` · ${formatDuration(ep.duration_minutes)}` : ''}</p>
      <h3 className="mt-2 text-xl font-extrabold">{ep.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-black/65">{ep.description}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-pink">Escuchar en Spotify <ExternalLink size={15} className="transition group-hover:translate-x-0.5" /></span>
    </a>)}
  </div>;
}

function PremiumEpisodes({ episodes }: { episodes: PremiumEpisode[] }) {
  if (episodes.length === 0) return <div className="mt-8"><EmptyState text="Muy pronto: nuestra primera tertulia" /></div>;
  return <div className="mt-8 space-y-4">{episodes.map(ep => <article key={ep.id} className="rounded-3xl bg-white p-6 shadow-card">
    <p className="text-xs font-bold uppercase tracking-widest text-brand-purple">{episode_label(ep)}</p>
    <h3 className="mt-2 text-xl font-extrabold">{ep.title}</h3>
    <p className="mt-1 text-xs text-black/50">{formatDate(ep.published_at)}{ep.duration_minutes ? ` · ${formatDuration(ep.duration_minutes)}` : ''}</p>
    <p className="mt-3 text-sm leading-relaxed text-black/65">{ep.description}</p>
    {ep.audioUrl ? <AudioPlayer url={ep.audioUrl} /> : <p className="mt-4 text-sm text-black/50">El audio no está disponible en este momento.</p>}
  </article>)}</div>;
}

const episode_label = (ep: Episode) => (ep.episode_type ? episodeTypeLabel[ep.episode_type] : 'Premium');

export default function Podcast({ isMember }: { isMember: boolean }) {
  const [freeEpisodes, setFreeEpisodes] = useState<Episode[]>([]);
  const [premiumEpisodes, setPremiumEpisodes] = useState<PremiumEpisode[]>([]);

  useEffect(() => {
    supabase.from('episodes').select(EPISODE_COLUMNS).eq('kind', 'free').order('published_at', { ascending: false })
      .then(({ data }) => setFreeEpisodes((data as Episode[]) ?? []));
  }, []);

  useEffect(() => {
    if (!isMember) { setPremiumEpisodes([]); return; }
    let active = true;
    (async () => {
      const { data } = await supabase.from('episodes').select(EPISODE_COLUMNS).eq('kind', 'premium').order('published_at', { ascending: false });
      const list = (data as Episode[]) ?? [];
      const withUrls = await Promise.all(list.map(async ep => {
        if (!ep.audio_path) return { ...ep, audioUrl: null };
        const { data: signed } = await supabase.storage.from('episode-audio').createSignedUrl(ep.audio_path, 3600);
        return { ...ep, audioUrl: signed?.signedUrl ?? null };
      }));
      if (active) setPremiumEpisodes(withUrls);
    })();
    return () => { active = false; };
  }, [isMember]);

  return <section id="podcast" className="bg-brand-pink"><div className="section-wrap">
    <div className="grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-start">
      <div>
        <p className="eyebrow text-brand-ink">Dale al play</p>
        <h2 className="section-title">Podcast gratuito en Spotify</h2>
        <p className="mt-6 text-lg leading-relaxed text-black/75">Tu dosis diaria de contexto, gratis para todos.</p>
      </div>
      <FreeEpisodes episodes={freeEpisodes} />
    </div>

    <div className="mt-20 grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-start">
      <div>
        <p className="eyebrow text-brand-ink">Solo para miembros</p>
        <h2 className="section-title">Podcast premium · tertulias, debates y temas concretos</h2>
      </div>
      {isMember ? <PremiumEpisodes episodes={premiumEpisodes} /> : <div className="rounded-4xl bg-white/70 p-8 text-center shadow-card md:p-12"><LockKeyhole className="mx-auto mb-5 text-brand-purple" size={34} /><h3 className="text-2xl font-extrabold">Contenido exclusivo para miembros</h3><p className="mt-3 text-black/70">Hazte miembro gratis para entrar</p><ArrowRight className="mx-auto mt-5 text-brand-purple" size={20} aria-hidden="true" /></div>}
    </div>
  </div></section>;
}

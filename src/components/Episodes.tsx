import { useEffect, useRef, useState } from 'react';
import { Headphones, LockKeyhole, Mic2, Pause, Play, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Episode } from '@/lib/types';

function LockedCard() { return <div className="rounded-4xl bg-white/70 p-8 text-center shadow-card md:p-12"><LockKeyhole className="mx-auto mb-5 text-brand-purple" size={34} /><h3 className="text-2xl font-extrabold">Hazte miembro gratis para entrar</h3></div>; }

function AudioPlayer({ url, title }: { url: string; title: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause(); else audioRef.current.play();
  };

  const fmt = (s: number) => {
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return <div className="rounded-3xl bg-white p-5 shadow-card">
    <h4 className="font-extrabold">{title}</h4>
    <audio ref={audioRef} src={url} onTimeUpdate={e => setProgress(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    <div className="mt-4 flex items-center gap-4">
      <button onClick={toggle} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-purple text-white transition hover:scale-105" aria-label={playing ? 'Pausar' : 'Reproducir'}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
      <div className="flex-1">
        <div className="h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-brand-pink" style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }} /></div>
        <div className="mt-1 flex justify-between text-xs text-black/50"><span>{fmt(progress)}</span><span>{fmt(duration)}</span></div>
      </div>
    </div>
  </div>;
}

export default function Episodes({ session, isAdmin }: { session: { user: { id: string } } | null; isAdmin: boolean }) {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});

  const load = async () => {
    const { data } = await supabase.from('episodes').select('id, title, description, published_at, audio_path, created_at').order('published_at', { ascending: false });
    const list = (data as Episode[]) ?? [];
    setEpisodes(list);
    const urls: Record<string, string> = {};
    for (const ep of list) {
      const { data: signed } = await supabase.storage.from('episode-audio').createSignedUrl(ep.audio_path, 3600);
      if (signed?.signedUrl) urls[ep.id] = signed.signedUrl;
    }
    setAudioUrls(urls);
  };

  useEffect(() => { if (session) load(); }, [session]);

  const remove = async (episode: Episode) => {
    await supabase.from('episodes').delete().eq('id', episode.id);
    await supabase.storage.from('episode-audio').remove([episode.audio_path]);
    load();
  };

  if (!session) return <section id="podcast" className="bg-brand-pink"><div className="section-wrap py-16"><LockedCard /></div></section>;

  return <section id="podcast" className="bg-brand-pink"><div className="section-wrap grid gap-12 md:grid-cols-[.8fr_1.2fr] md:items-center">
    <div>
      <p className="eyebrow text-brand-ink">Dale al play</p>
      <h2 className="section-title">Tu dosis diaria de contexto</h2>
      <p className="mt-6 text-lg leading-relaxed text-black/75">Un podcast diario, gratis para todos</p>
      <a href="https://open.spotify.com" target="_blank" rel="noreferrer" className="btn mt-8 bg-brand-ink text-white">Escúchanos gratis en Spotify <Headphones size={18} /></a>
    </div>
    <div>{episodes.length === 0 ? <div className="rounded-4xl bg-brand-cream p-8 shadow-soft md:p-12"><Mic2 size={42} className="mb-8 text-brand-pink" /><h3 className="text-3xl font-extrabold">Muy pronto: nuestra primera tertulia</h3></div> : <div className="space-y-4">{episodes.map(ep => <div key={ep.id} className="relative">
      <AudioPlayer url={audioUrls[ep.id] ?? ''} title={ep.title} />
      <p className="mt-1 px-1 text-xs text-black/55">{new Date(ep.published_at).toLocaleDateString('es-ES')} · {ep.description}</p>
      {isAdmin && <button onClick={() => remove(ep)} className="absolute right-4 top-4 text-black/40 transition hover:text-red-500" aria-label="Borrar episodio"><Trash2 size={16} /></button>}
    </div>)}</div>}</div>
  </div></section>;
}

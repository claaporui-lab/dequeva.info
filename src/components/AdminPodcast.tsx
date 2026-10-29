import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { episodeTypeLabel, formatDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Episode, EpisodeType } from '@/lib/types';

const EPISODE_COLUMNS = 'id, kind, title, description, published_at, audio_path, spotify_url, episode_type, duration_minutes, created_at';
const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const today = () => new Date().toISOString().slice(0, 10);
const inputClass = 'input mt-2';

function FreeEpisodeForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [duration, setDuration] = useState('');
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!spotifyUrl.trim().startsWith('https://open.spotify.com/')) { setError('El enlace debe ser de Spotify (https://open.spotify.com/...).'); return; }
    setBusy(true);
    const { error: insertError } = await supabase.from('episodes').insert({ kind: 'free', title: title.trim(), description: description.trim(), published_at: date, duration_minutes: Number(duration), spotify_url: spotifyUrl.trim() });
    setBusy(false);
    if (insertError) { setError('No se ha podido guardar el episodio. Revisa los datos.'); return; }
    setTitle(''); setDescription(''); setDuration(''); setSpotifyUrl(''); setDate(today());
    onSaved();
  };

  return <form onSubmit={submit} className="grid gap-4 rounded-3xl bg-white p-5 shadow-card">
    <h3 className="font-extrabold">Episodio gratuito (Spotify)</h3>
    {error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <label className="text-sm font-semibold">Título<input required value={title} onChange={e => setTitle(e.target.value)} className={inputClass} /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Fecha<input required type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} /></label>
      <label className="text-sm font-semibold">Duración (minutos)<input required type="number" min={1} value={duration} onChange={e => setDuration(e.target.value)} className={inputClass} /></label>
    </div>
    <label className="text-sm font-semibold">Descripción<textarea required rows={2} value={description} onChange={e => setDescription(e.target.value)} className={`${inputClass} resize-none`} /></label>
    <label className="text-sm font-semibold">Enlace de Spotify<input required type="url" value={spotifyUrl} onChange={e => setSpotifyUrl(e.target.value)} placeholder="https://open.spotify.com/episode/..." className={inputClass} /></label>
    <button disabled={busy} className="btn w-fit bg-brand-pink text-white disabled:opacity-60">{busy ? 'Guardando...' : 'Añadir episodio gratuito'}</button>
  </form>;
}

function PremiumEpisodeForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EpisodeType>('tertulia');
  const [date, setDate] = useState(today());
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!file) { setError('Selecciona un archivo de audio.'); return; }
    if (file.size > MAX_AUDIO_BYTES) { setError('El audio no puede superar 50 MB.'); return; }
    setBusy(true);
    const audioPath = `episode-${Date.now()}.${file.name.split('.').pop() ?? 'mp3'}`;
    const { error: uploadError } = await supabase.storage.from('episode-audio').upload(audioPath, file, { contentType: file.type || 'audio/mpeg', upsert: false });
    if (uploadError) { setBusy(false); setError('No se ha podido subir el audio. Inténtalo de nuevo.'); return; }
    const { error: insertError } = await supabase.from('episodes').insert({ kind: 'premium', episode_type: type, title: title.trim(), description: description.trim(), published_at: date, duration_minutes: Number(duration), audio_path: audioPath });
    setBusy(false);
    if (insertError) { await supabase.storage.from('episode-audio').remove([audioPath]); setError('No se ha podido guardar el episodio. Revisa los datos.'); return; }
    setTitle(''); setDescription(''); setDuration(''); setFile(null); setDate(today());
    onSaved();
  };

  return <form onSubmit={submit} className="grid gap-4 rounded-3xl bg-white p-5 shadow-card">
    <h3 className="font-extrabold">Episodio premium (solo miembros)</h3>
    {error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <label className="text-sm font-semibold">Título<input required value={title} onChange={e => setTitle(e.target.value)} className={inputClass} /></label>
    <div className="grid gap-4 sm:grid-cols-3">
      <label className="text-sm font-semibold">Tipo<select value={type} onChange={e => setType(e.target.value as EpisodeType)} className={inputClass}><option value="tertulia">Tertulia</option><option value="debate">Debate</option><option value="tema">Tema concreto</option></select></label>
      <label className="text-sm font-semibold">Fecha<input required type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} /></label>
      <label className="text-sm font-semibold">Duración (minutos)<input required type="number" min={1} value={duration} onChange={e => setDuration(e.target.value)} className={inputClass} /></label>
    </div>
    <label className="text-sm font-semibold">Descripción<textarea required rows={2} value={description} onChange={e => setDescription(e.target.value)} className={`${inputClass} resize-none`} /></label>
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-brand-pink/50 p-4 text-sm font-semibold">{file ? file.name : 'Archivo de audio (máx. 50 MB)'}<input type="file" accept="audio/*" onChange={e => setFile(e.target.files?.[0] ?? null)} className="sr-only" /></label>
    <button disabled={busy} className="btn w-fit bg-brand-pink text-white disabled:opacity-60">{busy ? 'Subiendo...' : 'Añadir episodio premium'}</button>
  </form>;
}

export default function AdminPodcast() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    const { data, error: loadError } = await supabase.from('episodes').select(EPISODE_COLUMNS).order('published_at', { ascending: false });
    if (loadError) { setError('No se han podido cargar los episodios.'); return; }
    setEpisodes((data as Episode[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const remove = async (episode: Episode) => {
    const { error: deleteError } = await supabase.from('episodes').delete().eq('id', episode.id);
    if (deleteError) { setError('No se ha podido borrar el episodio.'); return; }
    if (episode.audio_path) await supabase.storage.from('episode-audio').remove([episode.audio_path]);
    load();
  };

  return <div className="mt-6 grid gap-6">
    {error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <FreeEpisodeForm onSaved={load} />
    <PremiumEpisodeForm onSaved={load} />
    <div className="space-y-3">
      <h3 className="font-extrabold">Episodios publicados</h3>
      {episodes.length === 0 ? <p className="text-sm text-black/60">Todavía no hay episodios.</p> : episodes.map(ep => <div key={ep.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-purple">{ep.kind === 'free' ? 'Gratuito' : ep.episode_type ? episodeTypeLabel[ep.episode_type] : 'Premium'}</p>
          <p className="truncate font-bold">{ep.title}</p>
          <p className="text-xs text-black/55">{formatDate(ep.published_at)}</p>
        </div>
        <button onClick={() => remove(ep)} aria-label="Borrar episodio" className="shrink-0 text-black/50 transition hover:text-red-600"><Trash2 size={16} /></button>
      </div>)}
    </div>
  </div>;
}

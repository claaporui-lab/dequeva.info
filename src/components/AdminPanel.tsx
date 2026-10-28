import { useEffect, useState } from 'react';
import { Flag, Shield, Trash2, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Report } from '@/lib/types';

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'reports' | 'episodes'>('reports');
  const [reports, setReports] = useState<Report[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReports = async () => {
    const { data } = await supabase.from('reports').select('id, reporter_id, target_type, target_id, reason, created_at').order('created_at', { ascending: false });
    setReports((data as Report[]) ?? []);
  };

  useEffect(() => { loadReports(); }, []);

  const dismissReport = async (id: string) => {
    await supabase.from('reports').delete().eq('id', id);
    loadReports();
  };

  const deleteReportedItem = async (report: Report) => {
    if (report.target_type === 'topic') await supabase.from('forum_topics').delete().eq('id', report.target_id);
    else await supabase.from('forum_comments').delete().eq('id', report.target_id);
    await supabase.from('reports').delete().eq('id', report.id);
    loadReports();
  };

  const uploadEpisode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setSuccess(''); setBusy(true);
    if (!file) { setError('Selecciona un archivo de audio.'); setBusy(false); return; }
    if (file.size > 50 * 1024 * 1024) { setError('El audio no puede superar 50 MB.'); setBusy(false); return; }
    let audioPath: string | null = null;
    try {
      const extension = file.name.split('.').pop() ?? 'mp3';
      audioPath = `episode-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('episode-audio').upload(audioPath, file, { contentType: file.type || 'audio/mpeg', upsert: false });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from('episodes').insert({ title: title.trim(), description: description.trim(), published_at: date, audio_path: audioPath });
      if (insertError) throw insertError;
      setSuccess('Episodio publicado correctamente.');
      setTitle(''); setDescription(''); setFile(null); setDate(new Date().toISOString().slice(0, 10));
    } catch {
      if (audioPath) await supabase.storage.from('episode-audio').remove([audioPath]);
      setError('No se ha podido subir el episodio. Inténtalo de nuevo.');
    } finally { setBusy(false); }
  };

  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-5 pt-20" onClick={onClose}>
    <div className="relative w-full max-w-3xl rounded-4xl bg-brand-cream p-7 shadow-soft" onClick={e => e.stopPropagation()}>
      <button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><Trash2 className="rotate-45" size={20} /></button>
      <div className="flex items-center gap-3"><Shield className="text-brand-purple" size={28} /><h2 className="text-3xl font-extrabold">Panel de administración</h2></div>
      <div className="mt-6 flex gap-2"><button onClick={() => setTab('reports')} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === 'reports' ? 'bg-brand-purple text-white' : 'bg-black/5'}`}>Reportes</button><button onClick={() => setTab('episodes')} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === 'episodes' ? 'bg-brand-purple text-white' : 'bg-black/5'}`}>Tertulias</button></div>
      {tab === 'reports' ? <div className="mt-6 space-y-3">{reports.length === 0 ? <p className="text-sm text-black/60">No hay reportes pendientes.</p> : reports.map(r => <div key={r.id} className="flex items-start justify-between gap-4 rounded-2xl bg-white p-4 shadow-card"><div className="flex items-start gap-3"><Flag className="mt-1 text-brand-pink" size={16} /><div><p className="text-sm font-bold capitalize">{r.target_type} reportado</p><p className="text-xs text-black/50">{r.reason ?? 'Sin razón especificada'} · {new Date(r.created_at).toLocaleString('es-ES')}</p></div></div><div className="flex gap-2"><button onClick={() => deleteReportedItem(r)} className="rounded-xl bg-red-500 px-3 py-2 text-xs font-bold text-white">Borrar contenido</button><button onClick={() => dismissReport(r.id)} className="rounded-xl bg-black/5 px-3 py-2 text-xs font-bold">Descartar</button></div></div>)}</div> : <form onSubmit={uploadEpisode} className="mt-6 grid gap-4">{error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}{success && <p className="rounded-2xl bg-brand-lavender p-3 text-sm text-black/70">{success}</p>}<label className="text-sm font-semibold">Título<input required value={title} onChange={e => setTitle(e.target.value)} className="input mt-2" placeholder="Título de la tertulia" /></label><label className="text-sm font-semibold">Descripción<textarea required value={description} onChange={e => setDescription(e.target.value)} rows={3} className="input mt-2 resize-none" placeholder="De qué va la tertulia" /></label><label className="text-sm font-semibold">Fecha<input required type="date" value={date} onChange={e => setDate(e.target.value)} className="input mt-2" /></label><label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-brand-pink/50 p-4 text-sm font-semibold"><Upload size={20} className="text-brand-pink" />{file ? file.name : 'Archivo de audio (máx. 50 MB)'}<input type="file" accept="audio/*" onChange={e => setFile(e.target.files?.[0] ?? null)} className="sr-only" /></label><button disabled={busy} className="btn bg-brand-pink text-white disabled:opacity-60">{busy ? 'Subiendo...' : 'Publicar episodio'}</button></form>}
    </div>
  </div>;
}

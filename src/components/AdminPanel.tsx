import { useEffect, useState } from 'react';
import { Flag, Shield, X } from 'lucide-react';
import AdminPodcast from '@/components/AdminPodcast';
import { supabase } from '@/lib/supabase';
import type { Report } from '@/lib/types';

const TARGET_LABELS: Record<Report['target_type'], string> = { topic: 'Tema del foro', comment: 'Comentario del foro', message: 'Mensaje del chat' };

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'reports' | 'podcast'>('reports');
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');

  const loadReports = async () => {
    const { data, error: loadError } = await supabase.from('reports').select('id, reporter_id, target_type, target_id, reason, created_at').order('created_at', { ascending: false });
    if (loadError) { setError('No se han podido cargar los reportes.'); return; }
    setReports((data as Report[]) ?? []);
  };

  useEffect(() => { loadReports(); }, []);

  const dismissReport = async (id: string) => {
    await supabase.from('reports').delete().eq('id', id);
    loadReports();
  };

  const deleteReportedItem = async (report: Report) => {
    if (report.target_type === 'topic') await supabase.from('forum_topics').delete().eq('id', report.target_id);
    else if (report.target_type === 'comment') await supabase.from('forum_comments').delete().eq('id', report.target_id);
    else await supabase.from('chat_messages').delete().eq('id', report.target_id);
    await supabase.from('reports').delete().eq('id', report.id);
    loadReports();
  };

  const tabClass = (active: boolean) => `rounded-full px-4 py-2 text-sm font-bold transition ${active ? 'bg-brand-purple text-white' : 'bg-black/5 text-brand-ink'}`;

  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-5 pt-20" onClick={onClose}>
    <div className="relative w-full max-w-3xl rounded-4xl bg-brand-cream p-7 shadow-soft" onClick={e => e.stopPropagation()}>
      <button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><X size={20} /></button>
      <div className="flex items-center gap-3"><Shield className="text-brand-purple" size={28} /><h2 className="text-3xl font-extrabold">Panel de administración</h2></div>
      <div className="mt-6 flex gap-2"><button onClick={() => setTab('reports')} className={tabClass(tab === 'reports')}>Reportes</button><button onClick={() => setTab('podcast')} className={tabClass(tab === 'podcast')}>Podcast</button></div>
      {tab === 'podcast' ? <AdminPodcast /> : <div className="mt-6 space-y-3">
        {error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
        {reports.length === 0 ? <p className="text-sm text-black/60">No hay reportes pendientes.</p> : reports.map(r => <div key={r.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3"><Flag className="mt-1 shrink-0 text-brand-pink" size={16} /><div><p className="text-sm font-bold">{TARGET_LABELS[r.target_type]}</p><p className="text-xs text-black/55">{r.reason ?? 'Sin razón especificada'} · {new Date(r.created_at).toLocaleString('es-ES')}</p></div></div>
          <div className="flex gap-2"><button onClick={() => deleteReportedItem(r)} className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white">Borrar contenido</button><button onClick={() => dismissReport(r.id)} className="rounded-xl bg-black/5 px-3 py-2 text-xs font-bold text-brand-ink">Descartar</button></div>
        </div>)}
      </div>}
    </div>
  </div>;
}

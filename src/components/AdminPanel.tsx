import { useEffect, useState } from 'react';
import { BarChart3, Eye, Flag, Headphones, MessageCircle, Shield, Users, X } from 'lucide-react';
import AdminPodcast from '@/components/AdminPodcast';
import { supabase } from '@/lib/supabase';
import type { Report } from '@/lib/types';

const TARGET_LABELS: Record<Report['target_type'], string> = { topic: 'Tema del foro', comment: 'Comentario del foro', message: 'Mensaje del chat' };

type Point = { date: string; visits?: number; registrations?: number; plays?: number };
type Activity = { type: string; created_at: string };
type EpisodePlay = { episode_id: string; title: string | null; plays: number };
type Contributor = { author_name: string; actions: number };
type DashboardStats = {
  total_users: number;
  active_users: number;
  subscriptions: number;
  new_registrations_30d: number;
  total_visits: number;
  unique_visitors: number;
  forum_topics: number;
  forum_comments: number;
  chat_messages: number;
  assistant_questions: number;
  podcast_plays: number;
  page_views_by_day: Point[];
  page_views_by_path: Point[];
  subscription_evolution: Point[];
  community_evolution: Point[];
  podcast_plays_by_day: Point[];
  podcast_plays_by_episode: EpisodePlay[];
  top_contributors: Contributor[];
  recent_activity: Activity[];
};

const number = (value: unknown) => typeof value === 'number' ? value : Number(value ?? 0);
const emptyStats: DashboardStats = { total_users: 0, active_users: 0, subscriptions: 0, new_registrations_30d: 0, total_visits: 0, unique_visitors: 0, forum_topics: 0, forum_comments: 0, chat_messages: 0, assistant_questions: 0, podcast_plays: 0, page_views_by_day: [], page_views_by_path: [], subscription_evolution: [], community_evolution: [], podcast_plays_by_day: [], podcast_plays_by_episode: [], top_contributors: [], recent_activity: [] };

function Metric({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return <div className={`rounded-3xl p-5 shadow-card ${tone}`}><div className="mb-4 flex items-center justify-between"><span className="rounded-2xl bg-white/70 p-3">{icon}</span><span className="text-3xl font-extrabold">{value.toLocaleString('es-ES')}</span></div><p className="text-sm font-bold">{label}</p></div>;
}

function SimpleBars({ points, valueKey, label }: { points: Point[]; valueKey: 'visits' | 'registrations' | 'plays'; label: string }) {
  const values = points.map(point => number(point[valueKey]));
  const max = Math.max(...values, 1);
  return <div className="rounded-3xl bg-white p-5 shadow-card"><h3 className="font-extrabold">{label}</h3>{points.length === 0 ? <p className="mt-4 text-sm text-black/55">Todavía no hay datos registrados.</p> : <div className="mt-5 flex h-36 items-end gap-1 overflow-x-auto">{points.map(point => { const value = number(point[valueKey]); return <div key={point.date} className="flex min-w-7 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold">{value}</span><div className="w-5 rounded-t-lg bg-brand-pink" style={{ height: `${Math.max((value / max) * 100, 5)}%` }} title={`${point.date}: ${value}`} /><span className="text-[9px] text-black/50">{point.date.slice(5)}</span></div>; })}</div>}</div>;
}

function DashboardStats() {
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.rpc('get_admin_dashboard_stats').then(({ data, error: loadError }) => {
      if (loadError || !data) { setError('No se han podido cargar las estadísticas.'); return; }
      setStats({ ...emptyStats, ...(data as Partial<DashboardStats>), page_views_by_day: (data.page_views_by_day as Point[]) ?? [], page_views_by_path: (data.page_views_by_path as Point[]) ?? [], subscription_evolution: (data.subscription_evolution as Point[]) ?? [], community_evolution: (data.community_evolution as Point[]) ?? [], podcast_plays_by_day: (data.podcast_plays_by_day as Point[]) ?? [], podcast_plays_by_episode: (data.podcast_plays_by_episode as EpisodePlay[]) ?? [], top_contributors: (data.top_contributors as Contributor[]) ?? [], recent_activity: (data.recent_activity as Activity[]) ?? [] });
    });
  }, []);

  return <div className="mt-6 space-y-6">{error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric icon={<Users size={19} />} label="Usuarios registrados" value={number(stats.total_users)} tone="bg-brand-blue" /><Metric icon={<Users size={19} />} label="Usuarios activos · 30 días" value={number(stats.active_users)} tone="bg-brand-orange" /><Metric icon={<Eye size={19} />} label="Visitas registradas" value={number(stats.total_visits)} tone="bg-brand-pink" /><Metric icon={<Eye size={19} />} label="Visitantes únicos" value={number(stats.unique_visitors)} tone="bg-brand-lavender" /></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric icon={<Shield size={19} />} label="Membresías de lanzamiento" value={number(stats.subscriptions)} tone="bg-brand-light" /><Metric icon={<Users size={19} />} label="Nuevos registros · 30 días" value={number(stats.new_registrations_30d)} tone="bg-brand-blue" /><Metric icon={<MessageCircle size={19} />} label="Mensajes del chat" value={number(stats.chat_messages)} tone="bg-brand-orange" /><Metric icon={<Headphones size={19} />} label="Reproducciones en la web" value={number(stats.podcast_plays)} tone="bg-brand-pink" /></div>
    <div className="grid gap-4 md:grid-cols-2"><SimpleBars points={stats.page_views_by_day} valueKey="visits" label="Visitas por día · últimos 30 días" /><SimpleBars points={stats.subscription_evolution} valueKey="registrations" label="Nuevos registros · últimos 30 días" /><SimpleBars points={stats.community_evolution} valueKey="visits" label="Participación de la comunidad" /><SimpleBars points={stats.podcast_plays_by_day} valueKey="plays" label="Reproducciones premium registradas" /></div>
    <div className="grid gap-4 md:grid-cols-2"><div className="rounded-3xl bg-white p-5 shadow-card"><h3 className="font-extrabold">Páginas más visitadas</h3>{stats.page_views_by_path.length === 0 ? <p className="mt-4 text-sm text-black/55">Todavía no hay datos registrados.</p> : <ul className="mt-4 space-y-2">{stats.page_views_by_path.map(point => <li key={point.date} className="flex justify-between rounded-2xl bg-brand-cream px-4 py-3 text-sm"><span className="font-semibold">{point.date}</span><strong>{number(point.visits)} visitas</strong></li>)}</ul>}</div><div className="rounded-3xl bg-white p-5 shadow-card"><h3 className="font-extrabold">Participación más activa</h3>{stats.top_contributors.length === 0 ? <p className="mt-4 text-sm text-black/55">Todavía no hay actividad suficiente.</p> : <ul className="mt-4 space-y-2">{stats.top_contributors.map(contributor => <li key={contributor.author_name} className="flex justify-between rounded-2xl bg-brand-cream px-4 py-3 text-sm"><span className="font-semibold">{contributor.author_name}</span><strong>{contributor.actions} acciones</strong></li>)}</ul>}</div></div>
    <div className="grid gap-4 md:grid-cols-2"><div className="rounded-3xl bg-white p-5 shadow-card"><h3 className="font-extrabold">Podcasts más escuchados</h3>{stats.podcast_plays_by_episode.length === 0 ? <p className="mt-4 text-sm text-black/55">Todavía no hay reproducciones registradas en la web.</p> : <ul className="mt-4 space-y-2">{stats.podcast_plays_by_episode.map(episode => <li key={episode.episode_id} className="flex justify-between gap-3 rounded-2xl bg-brand-cream px-4 py-3 text-sm"><span className="font-semibold">{episode.title ?? 'Episodio sin título'}</span><strong>{episode.plays}</strong></li>)}</ul>}</div><div className="rounded-3xl bg-white p-5 shadow-card"><h3 className="font-extrabold">Últimos movimientos</h3>{stats.recent_activity.length === 0 ? <p className="mt-4 text-sm text-black/55">Todavía no hay movimientos registrados.</p> : <ul className="mt-4 space-y-2">{stats.recent_activity.map((activity, index) => <li key={`${activity.created_at}-${index}`} className="flex justify-between gap-3 rounded-2xl bg-brand-cream px-4 py-3 text-sm"><span className="font-semibold">{activity.type}</span><span className="whitespace-nowrap text-xs text-black/50">{new Date(activity.created_at).toLocaleDateString('es-ES')}</span></li>)}</ul>}</div></div>
  </div>;
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'stats' | 'reports' | 'podcast'>('stats');
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');

  const loadReports = async () => {
    const { data, error: loadError } = await supabase.from('reports').select('id, reporter_id, target_type, target_id, reason, created_at').order('created_at', { ascending: false });
    if (loadError) { setError('No se han podido cargar los reportes.'); return; }
    setReports((data as Report[]) ?? []);
  };

  useEffect(() => { void loadReports(); }, []);
  const dismissReport = async (id: string) => { await supabase.from('reports').delete().eq('id', id); void loadReports(); };
  const deleteReportedItem = async (report: Report) => { if (report.target_type === 'topic') await supabase.from('forum_topics').delete().eq('id', report.target_id); else if (report.target_type === 'comment') await supabase.from('forum_comments').delete().eq('id', report.target_id); else await supabase.from('chat_messages').delete().eq('id', report.target_id); await supabase.from('reports').delete().eq('id', report.id); void loadReports(); };
  const tabClass = (active: boolean) => `rounded-full px-4 py-2 text-sm font-bold transition ${active ? 'bg-brand-purple text-white' : 'bg-black/5 text-brand-ink'}`;

  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-5 pt-20" onClick={onClose}><div className="relative w-full max-w-5xl rounded-4xl bg-brand-cream p-7 shadow-soft" onClick={e => e.stopPropagation()}><button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><X size={20} /></button><div className="flex items-center gap-3"><Shield className="text-brand-purple" size={28} /><h2 className="text-3xl font-extrabold">Panel de administración</h2></div><div className="mt-6 flex flex-wrap gap-2"><button onClick={() => setTab('stats')} className={tabClass(tab === 'stats')}><BarChart3 className="mr-1 inline" size={16} /> Estadísticas</button><button onClick={() => setTab('reports')} className={tabClass(tab === 'reports')}><Flag className="mr-1 inline" size={16} /> Reportes</button><button onClick={() => setTab('podcast')} className={tabClass(tab === 'podcast')}><Headphones className="mr-1 inline" size={16} /> Podcast premium</button></div>{tab === 'stats' ? <DashboardStats /> : tab === 'podcast' ? <AdminPodcast /> : <div className="mt-6 space-y-3">{error && <p className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}{reports.length === 0 ? <p className="text-sm text-black/60">No hay reportes pendientes.</p> : reports.map(r => <div key={r.id} className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card sm:flex-row sm:items-start sm:justify-between"><div className="flex items-start gap-3"><Flag className="mt-1 shrink-0 text-brand-pink" size={16} /><div><p className="text-sm font-bold">{TARGET_LABELS[r.target_type]}</p><p className="text-xs text-black/55">{r.reason ?? 'Sin razón especificada'} · {new Date(r.created_at).toLocaleString('es-ES')}</p></div></div><div className="flex gap-2"><button onClick={() => deleteReportedItem(r)} className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white">Borrar contenido</button><button onClick={() => dismissReport(r.id)} className="rounded-xl bg-black/5 px-3 py-2 text-xs font-bold text-brand-ink">Descartar</button></div></div>)}</div>}</div></div>;
}

import type { ReactNode } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

export function ExploreShell({ title, icon, source, children, wide = false }: { title: string; icon: ReactNode; source: { label: string; url: string }; children: ReactNode; wide?: boolean }) {
  return <article className={`flex flex-col rounded-4xl bg-white/70 p-6 shadow-card md:p-7 ${wide ? 'md:col-span-2' : ''}`}>
    <div className="mb-5 flex items-center gap-3">
      <div className="rounded-2xl bg-brand-lavender p-3 text-brand-purple">{icon}</div>
      <h3 className="text-lg font-extrabold">{title}</h3>
    </div>
    <div className="flex-1">{children}</div>
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="mt-6 w-fit text-xs font-bold text-black/55 underline underline-offset-4">Fuente: {source.label}</a>
  </article>;
}

export function ExploreLoading() {
  return <div className="flex items-center gap-3 py-6 text-sm font-semibold text-black/60" role="status"><Loader2 size={18} className="animate-spin text-brand-purple" />Cargando...</div>;
}

export function ExploreError({ message }: { message: string }) {
  return <div className="flex items-start gap-3 rounded-2xl bg-brand-cream p-4 text-sm font-semibold text-black/70"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-brand-orange" /><p>{message || 'Ahora mismo no podemos cargar esto'}</p></div>;
}

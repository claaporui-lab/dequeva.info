import type { ReactNode } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import Mascot from '@/components/Mascot';

export function ExploreShell({ title, icon, source, intro, tip, children, wide = false, mascotPosture = 'default' }: { title: string; icon: ReactNode; source: { label: string; url: string }; intro: string; tip: string; children: ReactNode; wide?: boolean; mascotPosture?: 'default' | 'sleeping' | 'searching' | 'reading' }) {
  return <article className={`flex flex-col rounded-4xl bg-white/70 p-6 shadow-card md:p-7 ${wide ? 'md:col-span-2' : ''}`}>
    <div className="mb-4 flex items-center gap-3">
      <div className="rounded-2xl bg-brand-lavender p-3 text-brand-purple">{icon}</div>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-black/50">{source.label}</p>
        <h3 className="text-lg font-extrabold">{title}</h3>
      </div>
    </div>
    <div className="flex items-start gap-3"><Mascot posture={mascotPosture} className="w-14 shrink-0" /><p className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm leading-relaxed text-black/70 shadow-card">{intro}</p></div>
    <p className="mb-5 mt-3 rounded-2xl bg-brand-cream px-4 py-3 text-sm font-semibold text-black/70">{tip}</p>
    <div className="flex-1">{children}</div>
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="mt-6 w-fit text-xs font-bold text-black/55 underline underline-offset-4">Fuente: {source.label}</a>
  </article>;
}

export function ExploreLoading() {
  return <div className="flex items-center gap-3 py-6 text-sm font-semibold text-black/60" role="status"><Loader2 size={18} className="animate-spin text-brand-purple" />Cargando...</div>;
}

export function ExploreError({ message = 'Ahora mismo no podemos cargar esto', detail }: { message?: string; detail?: string }) {
  return <div className="flex items-start gap-3 rounded-2xl bg-brand-cream p-4 text-sm font-semibold text-black/70"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-brand-orange" /><div><p>{message}</p>{detail && <p className="mt-1 text-xs font-normal text-black/50">Detalle: {detail}</p>}</div></div>;
}

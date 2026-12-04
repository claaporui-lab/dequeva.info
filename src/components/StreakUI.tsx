import { useEffect, useState, type ReactNode } from 'react';
import { Flame, X } from 'lucide-react';
import { streakFamily } from '@/data/streakFamily';
import type { MemberStreak } from '@/lib/streak';

type ModalProps = { children: ReactNode; onClose: () => void; closeOnOutside?: boolean; closeOnEscape?: boolean };

function Modal({ children, onClose, closeOnOutside = true, closeOnEscape = true }: ModalProps) {
  useEffect(() => {
    if (!closeOnEscape) return undefined;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeOnEscape, onClose]);

  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/45 p-5" onClick={closeOnOutside ? onClose : undefined}>
    <div className="relative w-full max-w-md rounded-4xl bg-brand-cream p-7 text-brand-ink shadow-soft md:p-9" onClick={event => event.stopPropagation()}>
      {closeOnOutside && <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2 transition hover:bg-black/10"><X size={20} /></button>}
      {children}
    </div>
  </div>;
}

function Character({ id, nombre, imagen }: { id: string; nombre: string; imagen: string | null }) {
  return <div className="flex items-center gap-3 rounded-2xl bg-brand-lavender p-3">
    {imagen ? <img src={imagen} alt={nombre} className="h-16 w-16 rounded-xl object-contain" /> : <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-brand-pink/60 bg-white/60 text-center text-[10px] font-bold text-black/55">Imagen pendiente</div>}
    <p className="font-extrabold">{nombre}</p>
    <span className="sr-only">Personaje {id}</span>
  </div>;
}

export function UnlockModal({ onClose }: { onClose: () => void }) {
  const dequevita = streakFamily[0];
  return <Modal onClose={onClose}><div className="text-center">{dequevita.imagen ? <img src={dequevita.imagen} alt={dequevita.nombre} className="mx-auto h-40 w-40 object-contain" /> : <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-3xl border-2 border-dashed border-brand-pink/60 bg-white/60 text-sm font-bold text-black/55">Imagen pendiente</div>}<p className="eyebrow mt-6">Tu familia empieza hoy</p><h2 className="mt-2 text-3xl font-extrabold">¡Has desbloqueado tu racha!</h2><p className="mt-4 text-sm leading-relaxed text-black/70">Dequevita se une a ti. Participa cada día y la familia de Dequevito irá creciendo. Si pierdes la racha, tendrás 3 oportunidades para recuperarla.</p><button type="button" onClick={onClose} className="btn mt-7 w-full bg-brand-pink text-white">¡Genial!</button></div></Modal>;
}

export function RecoveryModal({ days, recoveries, onResolve }: { days: number; recoveries: number; onResolve: (recover: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const resolve = async (recover: boolean) => { if (busy) return; setBusy(true); await onResolve(recover); setBusy(false); };
  return <Modal onClose={() => undefined} closeOnOutside={false} closeOnEscape={false}><div><div className="flex items-center gap-3 text-brand-pink"><Flame size={30} /><p className="eyebrow text-brand-pink">Tu racha</p></div><h2 className="mt-3 text-3xl font-extrabold">¡Has perdido tu racha de {days} días!</h2><p className="mt-4 text-sm leading-relaxed text-black/70">Puedes recuperarla ahora o empezar una nueva racha.</p><div className="mt-7 grid gap-3"><button type="button" disabled={busy} onClick={() => void resolve(true)} className="btn w-full bg-brand-pink text-white disabled:opacity-60">Recuperarla (te quedan {recoveries} de 3)</button><button type="button" disabled={busy} onClick={() => void resolve(false)} className="btn w-full bg-brand-ink text-white disabled:opacity-60">Empezar de nuevo</button></div></div></Modal>;
}

export function StreakToast({ days, onClose }: { days: number; onClose: () => void }) {
  useEffect(() => { const timer = window.setTimeout(onClose, 5000); return () => window.clearTimeout(timer); }, [onClose]);
  return <div className="fixed bottom-6 right-6 z-[75] flex items-center gap-2 rounded-full bg-brand-pink px-5 py-3 text-sm font-extrabold text-white shadow-card"><Flame size={18} /> Racha de {days} días</div>;
}

export function StreakPanel({ streak, onClose }: { streak: MemberStreak; onClose: () => void }) {
  const unlocked = streakFamily.filter(character => streak.best_streak >= character.díasNecesarios);
  return <Modal onClose={onClose}><div><div className="flex items-center gap-3"><div className="rounded-full bg-brand-orange p-3 text-brand-ink"><Flame size={22} /></div><div><p className="eyebrow">Mi racha</p><h2 className="text-3xl font-extrabold">{streak.current_streak} días</h2></div></div><div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-brand-lavender p-4"><p className="text-xs font-bold uppercase tracking-wider text-black/55">Mejor racha</p><p className="mt-1 text-2xl font-extrabold">{streak.best_streak}</p></div><div className="rounded-2xl bg-brand-lavender p-4"><p className="text-xs font-bold uppercase tracking-wider text-black/55">Recuperaciones</p><p className="mt-1 text-2xl font-extrabold">{streak.recoveries_remaining} de 3</p></div></div><div className="mt-7"><h3 className="font-extrabold">Familia desbloqueada</h3><div className="mt-3 grid gap-3">{unlocked.map(character => <Character key={character.id} {...character} />)}</div><p className="mt-5 text-sm font-semibold text-black/65">Sigue participando para desbloquear más.</p></div></div></Modal>;
}

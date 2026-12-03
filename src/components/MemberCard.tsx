import { LockKeyhole, MessageCircle, Sparkles, Star } from 'lucide-react';
import Logo from '@/components/Logo';
import type { Profile } from '@/lib/types';

const formatJoined = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

export default function MemberCard({ profile, avatarUrl, onEdit }: { profile: Profile | null; avatarUrl: string | null; onEdit: () => void }) {
  if (!profile) return <div className="rounded-[28px] border-[3px] border-brand-pink bg-[linear-gradient(135deg,#FFF8E1,#F0EBF5)] p-7 text-center text-brand-ink"><LockKeyhole size={30} className="mx-auto mb-4 text-brand-pink" /><p className="font-extrabold">Hazte miembro gratis para ver tu carné</p></div>;

  return <div>
    <div className="relative overflow-hidden rounded-[28px] border-[3px] border-brand-pink text-brand-ink shadow-soft">
      <div className="absolute inset-0 z-0" style={{ backgroundColor: '#FFF8E1', backgroundImage: 'linear-gradient(rgba(240,157,56,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(240,157,56,.14) 1px, transparent 1px)', backgroundSize: '32px 32px' }} aria-hidden="true" />
      <div className="relative z-10 p-5 md:p-7">
      <Star className="pointer-events-none absolute -left-2 -top-2 h-10 w-10 rotate-12 fill-brand-orange text-brand-orange" aria-hidden="true" />
      <span className="pointer-events-none absolute left-16 top-3 h-3 w-3 rounded-full bg-brand-blue" aria-hidden="true" />
      <MessageCircle className="pointer-events-none absolute bottom-4 left-5 h-7 w-7 text-brand-purple" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-8 right-[46%] h-2.5 w-2.5 rounded-full bg-brand-pink" aria-hidden="true" />
      <Sparkles className="pointer-events-none absolute bottom-5 right-4 h-7 w-7 text-brand-orange" aria-hidden="true" />
      <span className="pointer-events-none absolute right-[40%] top-4 text-2xl font-extrabold text-brand-pink" aria-hidden="true">?</span>

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex min-h-[180px] flex-col justify-between">
          <Logo compact />
          <div className="mt-6">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-black/55">Miembro de De Qué Va</p>
            <p className="mt-1 text-xl font-extrabold leading-tight">{profile.display_name}</p>
          </div>
        </div>
        <div className="flex w-[30%] max-w-[120px] shrink-0 flex-col items-end gap-2">
          <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-brand-pink bg-white/70">
            {avatarUrl ? <img src={avatarUrl} alt={profile.display_name} className="h-full w-full object-cover object-[center_25%]" /> : <div className="flex h-full w-full items-center justify-center p-3"><Logo compact /></div>}
          </div>
        </div>
      </div>

      <p className="relative mt-4 text-[11px] font-semibold text-black/55">Miembro desde {formatJoined(profile.joined_at)}</p>
      </div>
    </div>
    <button onClick={onEdit} className="btn mt-4 bg-brand-ink text-white">Editar mi carné</button>
  </div>;
}

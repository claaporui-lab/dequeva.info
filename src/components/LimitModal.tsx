import { useEffect } from 'react';
import { ArrowRight, LockKeyhole, Sparkles, X } from 'lucide-react';
import Mascot from '@/components/Mascot';

type LimitModalProps = {
  feature: string;
  onClose: () => void;
  onJoin: () => void;
};

export default function LimitModal({ feature, onClose, onJoin }: LimitModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-5" onClick={onClose}>
    <div className="relative w-full max-w-md rounded-4xl bg-brand-cream p-7 text-center shadow-soft" onClick={event => event.stopPropagation()}>
      <button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><X size={20} /></button>
      <div className="flex items-center justify-center gap-3"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-pink text-white"><LockKeyhole size={28} /></div><Mascot className="h-[110px] w-auto" /></div>
      <p className="eyebrow mt-6">Prueba gratuita</p>
      <h2 className="text-3xl font-extrabold">Te has quedado con ganas de más</h2>
      <p className="mt-4 leading-relaxed text-black/70">Ya has probado {feature}. Hazte miembro de DE QUÉ VA y sigue disfrutando de todas sus posibilidades sin límites.</p>
      <div className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-brand-purple"><Sparkles size={16} /> Membresía gratuita de lanzamiento</div>
      <button onClick={onJoin} className="btn mt-7 bg-brand-pink text-white">Hazte miembro <ArrowRight size={17} /></button>
    </div>
  </div>;
}

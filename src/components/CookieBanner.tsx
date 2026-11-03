import { Cookie } from 'lucide-react';
import type { CookieChoice } from '@/lib/cookieConsent';

export default function CookieBanner({ onChoose, onMoreInfo }: { onChoose: (choice: CookieChoice) => void; onMoreInfo: () => void }) {
  return <div role="dialog" aria-modal="false" aria-label="Aviso de cookies" className="fixed inset-x-0 bottom-0 z-50 p-4 md:p-6">
    <div className="mx-auto flex max-w-4xl flex-col gap-5 rounded-4xl border border-brand-pink/30 bg-brand-cream p-6 shadow-soft md:flex-row md:items-center md:gap-8 md:p-7">
      <div className="flex gap-4">
        <div className="h-fit shrink-0 rounded-2xl bg-brand-lavender p-3 text-brand-purple"><Cookie size={20} /></div>
        <p className="text-sm leading-relaxed text-black/75">Usamos cookies técnicas para que la web funcione (como mantener tu sesión) y, si aceptas, cookies de terceros para mostrar contenido externo, como nuestro Instagram. <button onClick={onMoreInfo} className="font-bold text-brand-purple underline underline-offset-4">Más información</button></p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <button onClick={() => onChoose('necessary')} className="btn bg-white text-brand-ink shadow-card">Solo necesarias</button>
        <button onClick={() => onChoose('all')} className="btn bg-brand-pink text-white">Aceptar todas</button>
      </div>
    </div>
  </div>;
}

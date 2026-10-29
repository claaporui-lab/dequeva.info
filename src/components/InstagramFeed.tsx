import { useEffect } from 'react';
import { ArrowRight, Instagram } from 'lucide-react';

const SCRIPT_SRC = 'https://elfsightcdn.com/platform.js';

export default function InstagramFeed() {
  useEffect(() => {
    if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) return;
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return <section id="instagram" className="section-wrap"><div className="grid items-center gap-10 md:grid-cols-[.8fr_1.2fr]"><div><p className="eyebrow">Aquí se publican las noticias</p><h2 className="section-title">También en tu feed, <span className="text-brand-pink">siempre en compañía</span></h2><p className="mt-6 text-lg leading-relaxed text-black/65">La actualidad de <span className="font-bold">De Qué Va</span> vive en Instagram: titulares claros, contexto y una comunidad que pregunta. La web presenta el proyecto; el feed te mantiene al día.</p><div className="mt-6 rounded-3xl bg-brand-lavender p-5"><p className="font-extrabold">Muy pronto: las noticias del día en nuestro Instagram</p><a href="https://www.instagram.com/dequeva.info" target="_blank" rel="noreferrer" className="mt-3 inline-flex font-bold text-brand-purple underline underline-offset-4">Ver Instagram <ArrowRight size={17} /></a></div><a href="https://www.instagram.com/dequeva.info" target="_blank" rel="noreferrer" className="btn mt-8 bg-brand-ink text-white">Síguenos en Instagram <Instagram size={18} /></a></div><div className="mx-auto w-full max-w-2xl min-h-[400px] rounded-[32px] bg-white p-3 shadow-soft md:p-5"><div className="elfsight-app-4fa1e00b-8dd3-4afe-a0fa-cd5378e1bbf5" data-elfsight-app-lazy></div></div></div></section>;
}

import { ArrowRight } from 'lucide-react';

export default function CookiePolicy({ onBack, onConfigureCookies }: { onBack: () => void; onConfigureCookies: () => void }) {
  return <main className="min-h-screen bg-brand-cream px-5 pb-16 pt-28 md:px-8">
    <div className="mx-auto max-w-3xl">
      <button onClick={onBack} className="btn mb-10 bg-brand-ink text-white"><ArrowRight className="rotate-180" size={17} /> Volver</button>
      <p className="eyebrow">Información clara</p>
      <h1 className="text-5xl font-extrabold tracking-[-.05em]">Política de cookies</h1>
      <div className="mt-8 space-y-8 text-lg leading-relaxed text-black/70">
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold text-brand-ink">Qué son las cookies</h2>
          <p>Las cookies son pequeños archivos que un sitio web guarda en tu navegador para recordar información, como que has iniciado sesión o qué opciones has elegido.</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold text-brand-ink">Qué cookies usamos</h2>
          <p><strong className="text-brand-ink">Técnicas necesarias:</strong> mantienen tu sesión de miembro iniciada y recuerdan tu elección sobre cookies. La web no funciona bien sin ellas, así que no necesitan tu permiso.</p>
          <p><strong className="text-brand-ink">De terceros:</strong> las que pone el contenido externo, como el feed de nuestro Instagram. Solo se cargan si pulsas "Aceptar todas".</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold text-brand-ink">Para qué sirven</h2>
          <p>Las necesarias permiten entrar en tu carné, el chat y el resto de zonas para miembros. Las de terceros muestran contenido externo dentro de la web.</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold text-brand-ink">Cómo cambiar tu elección</h2>
          <p>Puedes cambiar tu elección en cualquier momento desde el enlace <button onClick={onConfigureCookies} className="font-bold text-brand-purple underline underline-offset-4">Configurar cookies</button> del pie de página.</p>
          <p>También puedes borrar las cookies desde la configuración de tu navegador, en el apartado de privacidad o historial. Ten en cuenta que, si las borras, tendrás que volver a iniciar sesión.</p>
        </section>
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold text-brand-ink">Dudas</h2>
          <p>Si tienes preguntas sobre cookies o sobre tus datos, escribe a <a className="font-bold text-brand-purple underline" href="mailto:hola@dequeva.media">hola@dequeva.media</a>, el mismo email de contacto de nuestra política de privacidad.</p>
        </section>
      </div>
    </div>
  </main>;
}

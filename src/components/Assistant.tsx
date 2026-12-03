import { useState, type FormEvent } from 'react';
import { ExternalLink, Send } from 'lucide-react';
import { callEdgeFunction } from '@/lib/edgeFunction';
import { getVisitorKey } from '@/lib/freeUsage';
import Mascot from '@/components/Mascot';
import { ApiRequestError } from '@/lib/apiRequest';

type Source = { title: string; url: string };
type Turn = { role: 'user' | 'assistant'; text: string; sources?: Source[] };
type AgentReply = { reply: string; sources: Source[] };

const EXAMPLES = ['¿Qué ha pasado hoy en España?', 'Explícame las noticias de cultura de esta semana', '¿Qué es lo más comentado ahora?'];
const MAX_LENGTH = 2000;

export default function Assistant({ isMember, onRequireMember }: { isMember: boolean; onRequireMember: () => void }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    setError('');
    setBusy(true);
    setTurns(prev => [...prev, { role: 'user', text: message }]);
    setInput('');
    try {
      const result = await callEdgeFunction<AgentReply>('agent', { message, visitorKey: isMember ? undefined : getVisitorKey() });
      setTurns(prev => [...prev, { role: 'assistant', text: result.reply, sources: result.sources }]);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 403) {
        setTurns(prev => prev.slice(0, -1));
        setInput(message);
        onRequireMember();
      } else {
        setError('Vaya, no he podido responder. ¿Probamos otra vez?');
      }
    } finally {
      setBusy(false);
    }
  };

  return <section id="dequevito" className="section-wrap scroll-mt-24 pb-20">
    <div className="relative overflow-hidden rounded-[40px] border border-brand-pink/50 bg-gradient-to-br from-brand-lavender to-[#FDE7EF] p-6 shadow-soft md:p-10">
      <span className="pointer-events-none absolute right-10 top-8 h-4 w-4 rounded-full bg-brand-orange/50" />
      <span className="pointer-events-none absolute bottom-12 left-8 text-4xl text-brand-pink/50">✦</span>
      <span className="pointer-events-none absolute right-1/3 top-5 text-2xl text-brand-orange/50">✦</span>
      <div className="relative grid gap-8 md:grid-cols-[.9fr_1.1fr] md:items-start">
        <div>
          <p className="eyebrow">La mascota de De Qué Va</p>
          <h2 className="section-title">Pregúntale a Dequevito</h2>
          <p className="mt-6 text-lg leading-relaxed text-black/70">Dequevito es la mascota de De Qué Va y un asistente de inteligencia artificial. Te acompaña por la web, te explica la actualidad sin rodeos y te responde cuando le preguntas.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            <div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Te acompaña</p><p className="mt-1 text-sm leading-relaxed text-black/70">Lo verás por toda la web, guiándote.</p></div>
            <div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Te explica</p><p className="mt-1 text-sm leading-relaxed text-black/70">Te cuenta cada herramienta de Explora y la actualidad de forma clara.</p></div>
            <div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Te responde</p><p className="mt-1 text-sm leading-relaxed text-black/70">Pregúntale lo que quieras sobre la actualidad.</p></div>
          </div>
          <Mascot className="mx-auto mt-6 h-[264px] w-auto md:mx-0 md:h-[440px]" />
        </div>
        <div className="rounded-4xl bg-white/75 p-6 shadow-card md:p-8">
          <h3 className="text-xl font-extrabold">Chat con Dequevito</h3>
          <p className="text-sm text-black/60">Pregúntame lo que quieras sobre la actualidad</p>
          <div className="mt-6">
            <div className="flex max-h-96 flex-col gap-4 overflow-y-auto pr-1" aria-live="polite">
              {turns.length === 0 && <div className="flex flex-wrap gap-2">{EXAMPLES.map(example => <button key={example} type="button" onClick={() => setInput(example)} className="pill bg-brand-cream transition hover:bg-brand-pink hover:text-white">{example}</button>)}</div>}
              {turns.map((turn, index) => turn.role === 'user'
                ? <div key={index} className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-brand-pink px-4 py-3 text-sm font-semibold text-white">{turn.text}</div>
                : <div key={index} className="flex max-w-[90%] items-end gap-3"><div className="rounded-3xl rounded-bl-md bg-brand-lavender px-4 py-3 text-sm leading-relaxed text-brand-ink"><p className="whitespace-pre-line">{turn.text}</p>{turn.sources && turn.sources.length > 0 && <ul className="mt-3 space-y-1 border-t border-black/10 pt-3">{turn.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand-purple underline underline-offset-4">{source.title}<ExternalLink size={12} /></a></li>)}</ul>}<p className="mt-3 text-[11px] font-semibold text-black/55">Respuesta generada con IA. Puede contener errores: contrasta siempre la información.</p></div></div>)}
              {busy && <div className="flex items-end gap-3"><div className="rounded-3xl rounded-bl-md bg-brand-lavender px-4 py-3 text-sm font-semibold text-brand-ink">Mientras busco, no te vayas</div></div>}
            </div>
            {error && <p className="mt-4 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <form onSubmit={send} className="mt-6 flex gap-3"><label htmlFor="assistant-question" className="sr-only">Tu pregunta</label><input id="assistant-question" value={input} maxLength={MAX_LENGTH} onChange={event => setInput(event.target.value)} className="input" placeholder="¿Qué quieres saber hoy?" /><button type="submit" disabled={busy || !input.trim()} className="btn shrink-0 bg-brand-pink text-white disabled:opacity-60">Preguntar <Send size={17} /></button></form>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

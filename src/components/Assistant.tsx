import { useState, type FormEvent } from 'react';
import { ExternalLink, LockKeyhole, Send, Sparkles } from 'lucide-react';
import { callEdgeFunction } from '@/lib/edgeFunction';

type Source = { title: string; url: string };
type Turn = { role: 'user' | 'assistant'; text: string; sources?: Source[] };
type AgentReply = { reply: string; sources: Source[] };

const EXAMPLES = ['¿Qué ha pasado hoy en España?', 'Explícame las noticias de cultura de esta semana', '¿Qué es lo más comentado ahora?'];
const MAX_LENGTH = 2000;

export default function Assistant({ isMember }: { isMember: boolean }) {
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
      const { reply, sources } = await callEdgeFunction<AgentReply>('agent', { message });
      setTurns(prev => [...prev, { role: 'assistant', text: reply, sources }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se ha podido obtener respuesta.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="rounded-4xl bg-white/70 p-6 shadow-card md:p-10">
    <div className="flex items-center gap-3">
      <div className="rounded-2xl bg-brand-lavender p-3"><Sparkles size={20} className="text-brand-purple" /></div>
      <div>
        <h3 className="text-xl font-extrabold">Pregunta a De Qué Va</h3>
        <p className="text-sm text-black/60">Respuestas con fuentes de internet, para ti como miembro.</p>
      </div>
    </div>

    {!isMember ? <div className="mt-6 flex flex-col items-center rounded-3xl bg-brand-cream p-8 text-center">
      <LockKeyhole className="mb-4 text-brand-purple" size={30} />
      <p className="font-extrabold">Hazte miembro gratis para preguntar</p>
    </div> : <>
      <div className="mt-6 flex max-h-96 flex-col gap-4 overflow-y-auto pr-1" aria-live="polite">
        {turns.length === 0 && <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(example => <button key={example} type="button" onClick={() => setInput(example)} className="pill bg-brand-cream transition hover:bg-brand-pink hover:text-white">{example}</button>)}
        </div>}
        {turns.map((turn, index) => turn.role === 'user'
          ? <div key={index} className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-brand-pink px-4 py-3 text-sm font-semibold text-white">{turn.text}</div>
          : <div key={index} className="mr-auto max-w-[90%] rounded-3xl rounded-bl-md bg-brand-lavender px-4 py-3 text-sm leading-relaxed text-brand-ink">
            <p className="whitespace-pre-line">{turn.text}</p>
            {turn.sources && turn.sources.length > 0 && <ul className="mt-3 space-y-1 border-t border-black/10 pt-3">
              {turn.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand-purple underline underline-offset-4">{source.title}<ExternalLink size={12} /></a></li>)}
            </ul>}
            <p className="mt-3 text-[11px] font-semibold text-black/55">Respuesta generada con IA. Puede contener errores: contrasta siempre la información.</p>
          </div>)}
        {busy && <div className="mr-auto rounded-3xl bg-brand-lavender px-4 py-3 text-sm font-semibold text-brand-ink">Buscando...</div>}
      </div>

      {error && <p className="mt-4 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}

      <form onSubmit={send} className="mt-6 flex gap-3">
        <label htmlFor="assistant-question" className="sr-only">Tu pregunta</label>
        <input id="assistant-question" value={input} maxLength={MAX_LENGTH} onChange={event => setInput(event.target.value)} className="input" placeholder="Escribe tu pregunta..." />
        <button type="submit" disabled={busy || !input.trim()} className="btn shrink-0 bg-brand-pink text-white disabled:opacity-60">Preguntar <Send size={17} /></button>
      </form>
    </>}
  </div>;
}

import { useEffect, useRef, useState } from 'react';
import { Flag, Send, Trash2 } from 'lucide-react';
import { claimGuestUse, getVisitorKey } from '@/lib/freeUsage';
import { clockTime } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { ChatMessage } from '@/lib/types';

const MAX_LENGTH = 300;
const HISTORY_SIZE = 50;

export default function Chat({ currentUserId, isAdmin, onRequireMember, onParticipation }: { currentUserId: string | null; isAdmin: boolean; onRequireMember: () => void; onParticipation?: () => Promise<void> }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const visitorKey = getVisitorKey();

  const load = async () => {
    const { data, error: loadError } = await supabase.from('chat_messages').select('id, author_id, author_name, body, created_at').order('created_at', { ascending: false }).limit(HISTORY_SIZE);
    if (loadError) { setError('No se han podido cargar los mensajes.'); return; }
    setMessages(((data as ChatMessage[]) ?? []).reverse());
  };

  useEffect(() => {
    void load();
    const channel = supabase.channel('community-chat').on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, () => { void load(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    setError('');
    if (!currentUserId && !(await claimGuestUse('chat'))) { onRequireMember(); return; }
    const payload = currentUserId ? { body: text } : { body: text, visitor_id: visitorKey, author_name: 'Visitante' };
    const { error: insertError } = await supabase.from('chat_messages').insert(payload);
    if (insertError) { setError('No se ha podido enviar el mensaje. Inténtalo de nuevo.'); return; }
    setBody('');
    if (currentUserId && text.length >= 10) void onParticipation?.();
    void load();
  };

  const remove = async (id: string) => {
    const { error: deleteError } = await supabase.from('chat_messages').delete().eq('id', id);
    if (deleteError) { setError('No se ha podido borrar el mensaje.'); return; }
    void load();
  };

  const report = async (id: string) => {
    const { error: reportError } = await supabase.from('reports').insert({ target_type: 'message', target_id: id, reason: 'Reportado por un miembro' });
    if (reportError) { setError('No se ha podido enviar el reporte.'); return; }
    setReportedIds(ids => [...ids, id]);
  };

  return <div className="rounded-4xl bg-white p-6 shadow-card md:p-8">
    <h3 className="text-xl font-extrabold">Chat en vivo</h3>
    <p className="mt-3 rounded-2xl bg-brand-lavender px-4 py-3 text-sm font-semibold text-brand-ink">Respeto ante todo: nada de insultos ni acoso.</p>
    {error && <p className="mt-3 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
    <div ref={listRef} className="mt-4 flex h-96 flex-col gap-4 overflow-y-auto pr-1">
      {messages.length === 0 && <p className="m-auto text-sm text-black/55">Todavía no hay mensajes. Rompe el hielo.</p>}
      {messages.map(message => {
        const mine = message.author_id === currentUserId;
        return <div key={message.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
          <p className="mb-1 px-1 text-xs text-black/55">{mine ? 'Tú' : message.author_name} · {clockTime(message.created_at)}</p>
          <div className={`max-w-[80%] break-words rounded-3xl px-4 py-3 text-sm leading-relaxed ${mine ? 'rounded-br-md bg-brand-purple text-white' : 'rounded-bl-md bg-brand-lavender text-brand-ink'}`}>{message.body}</div>
          <div className="mt-1 flex gap-3 text-xs text-black/55">
            {(mine || isAdmin) && <button onClick={() => remove(message.id)} className="flex items-center gap-1 transition hover:text-red-600"><Trash2 size={12} /> Borrar</button>}
            {currentUserId && !mine && <button onClick={() => report(message.id)} disabled={reportedIds.includes(message.id)} className="flex items-center gap-1 transition hover:text-red-600 disabled:opacity-60"><Flag size={12} /> {reportedIds.includes(message.id) ? 'Reportado' : 'Reportar'}</button>}
          </div>
        </div>;
      })}
    </div>
    <form onSubmit={send} className="mt-4 flex gap-2">
      <input value={body} maxLength={MAX_LENGTH} onChange={event => setBody(event.target.value)} placeholder="Escribe un mensaje..." aria-label="Escribe un mensaje" className="input flex-1" />
      <button aria-label="Enviar mensaje" disabled={!body.trim()} className="rounded-2xl bg-brand-purple px-4 text-white transition disabled:opacity-50"><Send size={18} /></button>
    </form>
    <p className="mt-2 text-right text-xs text-black/55">{body.length}/{MAX_LENGTH}</p>
  </div>;
}

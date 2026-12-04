import { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Flag, MessageCircle, Send, Trash2 } from 'lucide-react';
import Chat from '@/components/Chat';
import Mascot from '@/components/Mascot';
import { claimGuestUse, getVisitorKey } from '@/lib/freeUsage';
import { timeAgo } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { ForumComment, ForumTopic } from '@/lib/types';

function ReportButton({ targetType, targetId, currentUserId }: { targetType: 'topic' | 'comment'; targetId: string; currentUserId: string | null }) {
  const [reported, setReported] = useState(false);
  if (!currentUserId) return null;
  const report = async () => {
    if (reported) return;
    const { error } = await supabase.from('reports').insert({ target_type: targetType, target_id: targetId, reason: 'Reportado por un miembro' });
    if (!error) setReported(true);
  };
  return <button onClick={report} disabled={reported} className="flex items-center gap-1 text-xs text-black/40 transition hover:text-red-500 disabled:opacity-60" aria-label="Reportar"><Flag size={13} /> {reported ? 'Reportado' : 'Reportar'}</button>;
}

type CommentListProps = {
  topicId: string;
  currentUserId: string | null;
  isAdmin: boolean;
  onUse: () => Promise<boolean>;
  onParticipation?: () => Promise<void>;
};

function CommentList({ topicId, currentUserId, isAdmin, onUse, onParticipation }: CommentListProps) {
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [body, setBody] = useState('');
  const visitorKey = getVisitorKey();

  const load = useCallback(async () => {
    const { data } = await supabase.from('forum_comments').select('id, topic_id, author_id, author_name, body, created_at').eq('topic_id', topicId).order('created_at', { ascending: true });
    setComments((data as ForumComment[]) ?? []);
  }, [topicId]);

  useEffect(() => {
    void load();
    const channel = supabase.channel(`topic-${topicId}`).on('postgres_changes', { event: '*', schema: 'public', table: 'forum_comments', filter: `topic_id=eq.${topicId}` }, () => { void load(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [topicId, load]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!body.trim() || !(await onUse())) return;
    const payload = currentUserId
      ? { topic_id: topicId, body: body.trim() }
      : { topic_id: topicId, body: body.trim(), visitor_id: visitorKey, author_name: 'Visitante' };
    const { error } = await supabase.from('forum_comments').insert(payload);
    if (!error) {
      if (currentUserId && body.trim().length >= 10) void onParticipation?.();
      setBody('');
    }
  };

  const remove = async (id: string) => {
    await supabase.from('forum_comments').delete().eq('id', id);
  };

  return <div className="mt-4 space-y-3">
    {comments.map(c => <div key={c.id} className="rounded-2xl bg-brand-lavender p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold">{c.author_name} <span className="font-normal text-black/40">· {timeAgo(c.created_at)}</span></p>
        {(c.author_id === currentUserId || isAdmin) && <button onClick={() => remove(c.id)} aria-label="Borrar comentario" className="text-black/40 transition hover:text-red-500"><Trash2 size={14} /></button>}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-black/80">{c.body}</p>
      <div className="mt-2 flex justify-end"><ReportButton targetType="comment" targetId={c.id} currentUserId={currentUserId} /></div>
    </div>)}
    <form onSubmit={submit} className="flex gap-2"><input value={body} onChange={e => setBody(e.target.value)} placeholder="Escribe un comentario..." aria-label="Escribe un comentario" className="input flex-1" /><button aria-label="Comentar" className="rounded-2xl bg-brand-purple px-4 text-white"><Send size={18} /></button></form>
  </div>;
}

export default function Forum({ session, isAdmin, onRequireMember, onParticipation }: { session: { user: { id: string } } | null; isAdmin: boolean; onRequireMember: () => void; onParticipation?: () => Promise<void> }) {
  const [topics, setTopics] = useState<ForumTopic[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [openTopic, setOpenTopic] = useState<string | null>(null);
  const visitorKey = getVisitorKey();

  const load = useCallback(async () => {
    const { data } = await supabase.from('forum_topics').select('id, author_id, author_name, title, body, comment_count, created_at').order('created_at', { ascending: false });
    setTopics((data as ForumTopic[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase.channel('forum-topics').on('postgres_changes', { event: '*', schema: 'public', table: 'forum_topics' }, () => { void load(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load]);

  const allowForum = async () => {
    if (session) return true;
    const allowed = await claimGuestUse('forum');
    if (!allowed) onRequireMember();
    return allowed;
  };

  const createTopic = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !body.trim() || !(await allowForum())) return;
    const payload = session
      ? { title: title.trim(), body: body.trim() }
      : { title: title.trim(), body: body.trim(), visitor_id: visitorKey, author_name: 'Visitante' };
    const { error } = await supabase.from('forum_topics').insert(payload);
    if (!error) {
      if (session && body.trim().length >= 10) void onParticipation?.();
      setTitle('');
      setBody('');
      void load();
    }
  };

  const deleteTopic = async (id: string) => {
    await supabase.from('forum_topics').delete().eq('id', id);
    if (openTopic === id) setOpenTopic(null);
  };

  return <section id="comunidad" className="bg-brand-lavender"><div className="section-wrap">
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="flex items-end gap-4"><div><p className="eyebrow">La conversación sigue aquí</p><h2 className="section-title">Aquí también <span className="text-brand-purple">hablas tú</span></h2><p className="mt-5 max-w-xl text-lg leading-relaxed text-black/65">Un espacio para compartir opiniones, debatir con respeto y proponer los temas que te interesan.</p></div><Mascot posture="default" className="hidden h-[216px] w-auto shrink-0 sm:block md:h-[360px]" /></div>
      <form onSubmit={createTopic} className="flex w-full max-w-md flex-col gap-2 rounded-4xl bg-white p-6 shadow-card"><div><p className="font-extrabold">¿Para qué sirve?</p><p className="mt-2 text-sm leading-relaxed text-black/65">Propón el tema que quieras que De Qué Va trate en uno de sus debates, tertulias o podcasts, o en una publicación de Instagram. Tu propuesta puede convertirse en contenido.</p></div><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título del tema" aria-label="Título del tema" className="input" /><textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Escribe tu tema..." aria-label="Descripción del tema" rows={2} className="input resize-none" /><button className="btn bg-brand-purple text-white">Publicar tema <Send size={17} /></button></form>
    </div>
    <div className="mt-10"><div className="mb-4 flex justify-end"><Mascot posture="reading" className="h-[78px] w-auto md:h-[130px]" /></div><div className="space-y-4">{topics.length === 0 ? <div className="rounded-4xl bg-white p-8 text-center shadow-card"><MessageCircle size={32} className="mx-auto mb-4 text-brand-purple" /><p className="font-extrabold">Sé la primera persona en abrir un tema</p></div> : topics.map(t => <div key={t.id} className="rounded-4xl bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 cursor-pointer" onClick={() => setOpenTopic(openTopic === t.id ? null : t.id)}>
          <h3 className="font-extrabold">{t.title}</h3>
          <p className="mt-1 text-xs text-black/50">Por {t.author_name} · {timeAgo(t.created_at)} · {t.comment_count} comentarios</p>
          <p className="mt-2 text-sm leading-relaxed text-black/70">{t.body}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setOpenTopic(openTopic === t.id ? null : t.id)} aria-label="Abrir tema" className={`transition ${openTopic === t.id ? 'rotate-90' : ''}`}><ChevronRight /></button>
          {session && (t.author_id === session.user.id || isAdmin) && <button onClick={() => deleteTopic(t.id)} aria-label="Borrar tema" className="text-black/40 transition hover:text-red-500"><Trash2 size={16} /></button>}
        </div>
      </div>
      <div className="mt-2 flex justify-end"><ReportButton targetType="topic" targetId={t.id} currentUserId={session?.user.id ?? null} /></div>
      {openTopic === t.id && <div className="mt-4 border-t border-black/5 pt-4"><CommentList topicId={t.id} currentUserId={session?.user.id ?? null} isAdmin={isAdmin} onUse={allowForum} onParticipation={onParticipation} /></div>}
    </div>)}</div></div>
    <div className="mt-16 rounded-4xl bg-white/70 p-5 shadow-card md:p-7"><Chat currentUserId={session?.user.id ?? null} isAdmin={isAdmin} onRequireMember={onRequireMember} onParticipation={onParticipation} /></div>
  </div></section>;
}

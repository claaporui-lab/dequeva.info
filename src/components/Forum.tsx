import { useEffect, useState } from 'react';
import { ChevronRight, Flag, MessageCircle, Send, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ForumTopic, ForumComment } from '@/lib/types';

const ADMIN_EMAIL = 'claudia.apolo.ar@gmail.com';

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
}

function LockedCard() { return <div className="rounded-4xl bg-white/70 p-8 text-center shadow-card md:p-12"><LockKeyhole className="mx-auto mb-5 text-brand-purple" size={34} /><h3 className="text-2xl font-extrabold">Hazte miembro gratis para entrar</h3></div>; }
import { LockKeyhole } from 'lucide-react';

function ReportButton({ targetType, targetId }: { targetType: 'topic' | 'comment'; targetId: string }) {
  const [reported, setReported] = useState(false);
  const report = async () => {
    if (reported) return;
    const { error } = await supabase.from('reports').insert({ target_type: targetType, target_id: targetId, reason: 'Reportado por un miembro' });
    if (!error) setReported(true);
  };
  return <button onClick={report} disabled={reported} className="flex items-center gap-1 text-xs text-black/40 transition hover:text-red-500 disabled:opacity-60" aria-label="Reportar"><Flag size={13} /> {reported ? 'Reportado' : 'Reportar'}</button>;
}

function CommentList({ topicId, currentUserId, isAdmin }: { topicId: string; currentUserId: string; isAdmin: boolean }) {
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [body, setBody] = useState('');

  const load = async () => {
    const { data } = await supabase.from('forum_comments').select('id, topic_id, author_id, author_name, body, created_at').eq('topic_id', topicId).order('created_at', { ascending: true });
    setComments((data as ForumComment[]) ?? []);
  };

  useEffect(() => {
    load();
    const channel = supabase.channel(`topic-${topicId}`).on('postgres_changes', { event: '*', schema: 'public', table: 'forum_comments', filter: `topic_id=eq.${topicId}` }, () => load()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [topicId]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    const { data: user } = await supabase.from('member_profiles').select('display_name').eq('id', currentUserId).maybeSingle();
    const authorName = (user as { display_name: string } | null)?.display_name ?? 'Miembro';
    await supabase.from('forum_comments').insert({ topic_id: topicId, author_name: authorName, body: body.trim() });
    setBody('');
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
      <div className="mt-2 flex justify-end"><ReportButton targetType="comment" targetId={c.id} /></div>
    </div>)}
    <form onSubmit={submit} className="flex gap-2"><input value={body} onChange={e => setBody(e.target.value)} placeholder="Escribe un comentario..." className="input flex-1" /><button aria-label="Comentar" className="rounded-2xl bg-brand-purple px-4 text-white"><Send size={18} /></button></form>
  </div>;
}

export default function Forum({ session, isAdmin }: { session: { user: { id: string } } | null; isAdmin: boolean }) {
  const [topics, setTopics] = useState<ForumTopic[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase.from('forum_topics').select('id, author_id, author_name, title, body, comment_count, created_at').order('created_at', { ascending: false });
    setTopics((data as ForumTopic[]) ?? []);
  };

  useEffect(() => {
    if (!session) return;
    load();
    const channel = supabase.channel('forum-topics').on('postgres_changes', { event: '*', schema: 'public', table: 'forum_topics' }, () => load()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session]);

  const createTopic = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !body.trim() || !session) return;
    const { data: user } = await supabase.from('member_profiles').select('display_name').eq('id', session.user.id).maybeSingle();
    const authorName = (user as { display_name: string } | null)?.display_name ?? 'Miembro';
    await supabase.from('forum_topics').insert({ title: title.trim(), body: body.trim(), author_name: authorName });
    setTitle(''); setBody('');
  };

  const deleteTopic = async (id: string) => {
    await supabase.from('forum_topics').delete().eq('id', id);
    if (openTopic === id) setOpenTopic(null);
  };

  if (!session) return <section id="comunidad" className="bg-brand-lavender"><div className="section-wrap py-16"><LockedCard /></div></section>;

  return <section id="comunidad" className="bg-brand-lavender"><div className="section-wrap">
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div><p className="eyebrow">La conversación sigue aquí</p><h2 className="section-title">Aquí también <span className="text-brand-purple">hablas tú</span></h2><p className="mt-5 max-w-xl text-lg leading-relaxed text-black/65">Un espacio para compartir opiniones, debatir con respeto y proponer los temas que te interesan.</p></div>
      <form onSubmit={createTopic} className="flex w-full max-w-md flex-col gap-2"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título del tema" className="input" /><textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Escribe tu tema..." rows={2} className="input resize-none" /><button className="btn bg-brand-purple text-white">Publicar tema <Send size={17} /></button></form>
    </div>
    <div className="mt-10 space-y-4">{topics.length === 0 ? <div className="rounded-4xl bg-white p-8 text-center shadow-card"><MessageCircle size={32} className="mx-auto mb-4 text-brand-purple" /><p className="font-extrabold">Sé la primera persona en abrir un tema</p></div> : topics.map(t => <div key={t.id} className="rounded-4xl bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 cursor-pointer" onClick={() => setOpenTopic(openTopic === t.id ? null : t.id)}>
          <h3 className="font-extrabold">{t.title}</h3>
          <p className="mt-1 text-xs text-black/50">Por {t.author_name} · {timeAgo(t.created_at)} · {t.comment_count} comentarios</p>
          <p className="mt-2 text-sm leading-relaxed text-black/70">{t.body}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setOpenTopic(openTopic === t.id ? null : t.id)} aria-label="Abrir tema"><ChevronRight className={`transition ${openTopic === t.id ? 'rotate-90' : ''}`} /></button>
          {(t.author_id === session.user.id || isAdmin) && <button onClick={() => deleteTopic(t.id)} aria-label="Borrar tema" className="text-black/40 transition hover:text-red-500"><Trash2 size={16} /></button>}
        </div>
      </div>
      <div className="mt-2 flex justify-end"><ReportButton targetType="topic" targetId={t.id} /></div>
      {openTopic === t.id && <div className="mt-4 border-t border-black/5 pt-4"><CommentList topicId={t.id} currentUserId={session.user.id} isAdmin={isAdmin} /></div>}
    </div>)}</div>
  </div></section>;
}

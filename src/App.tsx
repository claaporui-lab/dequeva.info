import { useEffect, useState } from 'react';
import { ArrowRight, Camera, Check, Flame, Headphones, Instagram, LogOut, Mail, Menu, MessageCircle, Send, Shield, Sparkles, Star, X, Zap } from 'lucide-react';
import type { Session, User } from '@supabase/supabase-js';
import { team, teamPhotos } from '@/data';
import { supabase } from '@/lib/supabase';
import type { AuthMode, Profile } from '@/lib/types';
import Forum from '@/components/Forum';
import Podcast from '@/components/Podcast';
import Assistant from '@/components/Assistant';
import Mascot from '@/components/Mascot';
import Explore from '@/components/Explore';
import CookieBanner from '@/components/CookieBanner';
import CookiePolicy from '@/components/CookiePolicy';
import { clearCookieChoice, readCookieChoice, saveCookieChoice, type CookieChoice } from '@/lib/cookieConsent';
import Logo from '@/components/Logo';
import MemberCard from '@/components/MemberCard';
import AdminPanel from '@/components/AdminPanel';
import NewPasswordPage from '@/components/NewPasswordPage';
import LimitModal from '@/components/LimitModal';
import { recordEvent } from '@/lib/analytics';
import { claimMemberStreak, loadMemberStreak, resolveStreakLoss, type MemberStreak } from '@/lib/streak';
import { RecoveryModal, StreakPanel, StreakToast, UnlockModal } from '@/components/StreakUI';

const ADMIN_EMAIL = 'claudia.apolo.ar@gmail.com';

function Decorative({ children, className = '' }: { children: React.ReactNode; className?: string }) { return <div className={`pointer-events-none absolute text-brand-light ${className}`}>{children}</div>; }

function Navbar({ session, isAdmin, streak, onMember, onLogout, onAdmin, onOpenStreak }: { session: Session | null; isAdmin: boolean; streak: MemberStreak | null; onMember: () => void; onLogout: () => void; onAdmin: () => void; onOpenStreak: () => void }) {
  const [open, setOpen] = useState(false);
  const links = [['Inicio', 'inicio'], ['Qué es', 'que-es'], ['Comunidad', 'comunidad'], ['Dequevito', 'dequevito'], ['Explora', 'explora'], ['Podcast', 'podcast'], ['Suscripción', 'suscripcion'], ['Equipo', 'equipo']];
  return <header className="fixed top-0 z-40 w-full border-b border-black/5 bg-brand-cream/90 backdrop-blur-lg"><div className="mx-auto flex max-w-7xl items-center justify-between h-16 px-5 md:px-8"><a href="#inicio" className="flex items-center gap-3 whitespace-nowrap"><Logo compact /><span className="hidden text-sm font-extrabold tracking-tight sm:inline">De Qué Va</span></a><nav className="hidden items-center gap-6 whitespace-nowrap min-[1100px]:flex">{links.map(([label, id]) => <a key={id} href={`#${id}`} className="whitespace-nowrap text-sm font-semibold transition hover:text-brand-purple">{label}</a>)}</nav><div className="hidden items-center gap-2 min-[1100px]:flex">{session ? <>{isAdmin && <button onClick={onAdmin} className="rounded-full p-3 transition hover:bg-black/5" aria-label="Panel de administración" title="Panel de administración"><Shield size={18} className="text-brand-purple" /></button>}{streak && streak.current_streak > 0 && <button onClick={onOpenStreak} className="btn bg-brand-orange text-brand-ink"><Flame size={17} /> Mi racha</button>}<button onClick={onMember} className="btn bg-brand-pink text-white">Mi carné <ArrowRight size={16} /></button><button onClick={onLogout} className="rounded-full p-3 transition hover:bg-black/5" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button></> : <button onClick={onMember} className="btn bg-brand-pink text-white">Hazte miembro <ArrowRight size={16} /></button>}</div><button aria-label="Abrir menú" onClick={() => setOpen(!open)} className="rounded-xl p-2 min-[1100px]:hidden">{open ? <X /> : <Menu />}</button></div>{open && <nav className="flex flex-col gap-1 border-t border-black/5 bg-brand-cream px-5 py-4 min-[1100px]:hidden">{links.map(([label, id]) => <a onClick={() => setOpen(false)} key={id} href={`#${id}`} className="rounded-xl px-3 py-3 font-semibold hover:bg-brand-pink/10">{label}</a>)}{isAdmin && <button onClick={() => { setOpen(false); onAdmin(); }} className="btn mt-2 bg-brand-purple text-white">Panel de administración</button>}{streak && streak.current_streak > 0 && <button onClick={() => { setOpen(false); onOpenStreak(); }} className="btn mt-2 bg-brand-orange text-brand-ink"><Flame size={17} /> Mi racha</button>}{session ? <><button onClick={() => { setOpen(false); onMember(); }} className="btn mt-2 bg-brand-pink text-white">Mi carné</button><button onClick={() => { setOpen(false); onLogout(); }} className="btn mt-2 bg-brand-ink text-white">Cerrar sesión</button></> : <button onClick={() => { setOpen(false); onMember(); }} className="btn mt-2 bg-brand-pink text-white">Hazte miembro</button>}</nav>}</header>;
}

function Hero({ onMember }: { onMember: () => void }) { return <section id="inicio" className="relative overflow-hidden pt-16"><Decorative className="right-[9%] top-36 rotate-12 text-5xl">✦</Decorative><Decorative className="left-[4%] top-52 -rotate-12 text-4xl">?</Decorative><div className="section-wrap grid items-center gap-12 pb-14 md:grid-cols-[1.05fr_.95fr] md:pb-20"><div className="reveal"><div className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-lavender px-4 py-2 text-xs font-bold uppercase tracking-widest"><Sparkles size={15} className="text-brand-purple" /> Noticias con otra mirada</div><h1 className="max-w-3xl text-5xl font-extrabold leading-[.98] tracking-[-.06em] md:text-8xl">Porque siempre hay algo de <span className="text-brand-pink">qué hablar</span></h1><p className="mt-6 max-w-xl text-lg leading-relaxed text-black/70 md:text-xl">Actualidad, cultura y todo lo que te importa, de forma clara, con contexto y sin postureo.</p><div className="mt-8 flex flex-wrap gap-3"><a href="#podcast" className="btn bg-brand-orange"><Headphones size={18} /> Escucha el podcast</a><button onClick={onMember} className="btn bg-brand-pink text-white">Hazte miembro <ArrowRight size={18} /></button></div></div><div className="relative flex justify-center md:justify-end"><div className="absolute -inset-5 rotate-6 rounded-[48px] bg-brand-pink/10" /><div className="relative rounded-[44px] bg-brand-orange p-8 shadow-soft md:-translate-x-8 md:p-12"><Logo /><div className="absolute -right-5 top-8 rounded-full bg-brand-blue p-4 text-brand-ink shadow-card float"><MessageCircle size={26} /></div><div className="absolute -bottom-5 -left-5 rounded-full bg-brand-purple p-4 text-white shadow-card float" style={{ animationDelay: '1s' }}><Zap size={23} /></div><Mascot loading="eager" className="pointer-events-none static mx-auto block h-[240px] w-auto md:absolute md:-bottom-12 md:-right-[140px] md:mx-0 md:h-[400px]" /></div></div></div></section>; }
function WhatIs() { return <section id="que-es" className="section-wrap py-10 md:py-16"><div className="relative overflow-hidden rounded-[32px] bg-brand-lavender p-7 shadow-soft md:p-12"><MessageCircle className="absolute -right-2 -top-2 h-24 w-24 rotate-12 text-brand-pink/30" /><Sparkles className="absolute bottom-6 right-8 h-10 w-10 text-brand-orange/60" /><div className="relative max-w-4xl"><p className="eyebrow">Qué es</p><h2 className="section-title">Qué es De Qué Va</h2><div className="mt-6 grid gap-4 text-base leading-relaxed text-black/70 md:grid-cols-2 md:gap-8"><p><strong className="font-extrabold text-brand-ink">De Qué Va</strong> nace de una idea sencilla: que informarse no sea una obligación aburrida, sino algo que apetezca. Somos un medio digital hecho por jóvenes y para jóvenes, que cuenta la actualidad de forma clara, cercana y con información contrastada.</p><p>Lo hacemos donde ya estás: en Instagram con las noticias del día, en un podcast diario y en esta web, donde puedes opinar, proponer temas y formar parte de la comunidad.</p></div><div className="mt-7 flex flex-wrap gap-2"><span className="pill bg-brand-pink text-white">Información contrastada</span><span className="pill bg-brand-blue">Hecho por jóvenes, para jóvenes</span><span className="pill bg-brand-orange">Tú también participas</span></div><div className="mt-7 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Comunidad</p><p className="mt-1 text-sm leading-relaxed text-black/70">Tertulias, foro y conversación sin postureo</p></div><div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Podcast</p><p className="mt-1 text-sm leading-relaxed text-black/70">Cada día, la actualidad contada por dos de nosotros</p></div><div className="rounded-2xl bg-white/60 p-4"><p className="font-extrabold">Web</p><p className="mt-1 text-sm leading-relaxed text-black/70">Tertulias, comunidad y ventajas exclusivas</p></div></div><div className="mt-7 flex flex-wrap items-center gap-3 text-sm font-bold"><a href="https://www.instagram.com/dequeva.info" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 transition hover:-translate-y-0.5 hover:bg-white"><Instagram size={16} /> Instagram</a><a href="https://open.spotify.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 transition hover:-translate-y-0.5 hover:bg-white"><Headphones size={16} /> Spotify</a></div><div className="mt-8 rounded-[32px] bg-[#FFA545] p-6 text-[#222222] shadow-card md:p-8"><Flame size={30} aria-hidden="true" /><h3 className="mt-4 text-2xl font-extrabold">Desbloquea tu racha</h3><p className="mt-3 leading-relaxed">Si eres miembro, participa cada día en el chat, el foro o proponiendo temas y activarás tu racha. Con ella irás desbloqueando a la familia de Dequevito. Empiezas con Dequevita. Si la pierdes, tienes 3 oportunidades para recuperarla.</p></div></div></div></section>; }

function Subscription({ session, profile, avatarUrl, onMember, onEdit }: { session: Session | null; profile: Profile | null; avatarUrl: string | null; onMember: () => void; onEdit: () => void }) { return <section id="suscripcion" className="section-wrap"><div className="grid gap-12 md:grid-cols-[.85fr_1.15fr] md:items-center"><div><p className="eyebrow">Haz que cuente</p><h2 className="section-title">Más contexto. Más conversación. <span className="text-brand-pink">Más tú</span></h2></div><div className="relative rounded-[48px] bg-[#EB6593] p-8 shadow-card md:p-14"><span className="absolute -top-4 right-8 rotate-6 rounded-full bg-brand-orange px-5 py-2 text-sm font-extrabold text-brand-ink shadow-card">Gratis en el lanzamiento</span><div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-start"><div><h3 className="text-4xl font-extrabold leading-tight text-white md:text-5xl">Suscripción por 4,99 €/mes</h3><span className="mt-6 inline-block rounded-full bg-[#FDB95C] px-6 py-3 text-lg font-extrabold text-brand-ink md:text-xl">Por ahora, gratis por el lanzamiento</span><div className="mt-8">{!session && <button onClick={onMember} className="btn bg-white px-8 py-4 text-lg text-brand-pink">Hazte miembro <ArrowRight size={20} /></button>}</div><div className="mt-10"><h4 className="text-sm font-extrabold uppercase tracking-wider text-white/90">La membresía incluye</h4><div className="mt-6 grid gap-4">{['Foro de la comunidad', 'Tertulias y podcast premium', 'Carné de miembro'].map(item => <div key={item} className="flex gap-3 text-sm font-semibold text-white"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white"><Check size={14} className="text-brand-pink" /></span>{item}</div>)}</div></div></div><div className="flex items-end justify-center gap-4 lg:justify-end"><div className="min-w-0 flex-1"><MemberCard profile={profile} avatarUrl={avatarUrl} onEdit={onEdit} /></div><Mascot posture="default" className="h-[132px] w-auto md:h-[220px]" /></div></div></div></div></section>; }
function Supporters() { return <section className="border-y border-black/5 bg-white/40 py-10"><div className="text-center"><a href="#contacto" className="btn bg-brand-purple text-white">¿Quieres colaborar con nosotros? <ArrowRight size={17} /></a></div></section>; }
function Team() { return <section id="equipo" className="bg-brand-orange"><div className="section-wrap"><div className="flex items-end justify-between gap-5"><div><p className="eyebrow text-brand-ink">Nuestras voces</p><h2 className="section-title">Quiénes hacemos <span className="text-brand-pink">De Qué Va</span></h2></div><Star className="hidden md:block" size={50} /></div><div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">{team.map(([name], index) => <div key={name} className="rounded-3xl bg-brand-cream p-4 shadow-card transition hover:-translate-y-1 md:p-6">{name === 'Dequevito' ? <div className="mb-5 flex aspect-square items-center justify-center rounded-2xl bg-brand-lavender"><Mascot posture="default" className="h-full w-full" /></div> : (() => { const photo = teamPhotos.find(([key]) => name.includes(key))?.[1] ?? null; return photo ? <div className="mb-5 aspect-square overflow-hidden rounded-full border border-brand-pink bg-brand-light"><img src={photo} alt={name} className="h-full w-full object-cover object-[center_25%]" /></div> : <div className={`mb-5 flex aspect-square items-center justify-center rounded-2xl text-5xl font-extrabold ${['bg-brand-pink', 'bg-brand-blue', 'bg-brand-purple text-white', 'bg-brand-light', 'bg-brand-lavender', 'bg-brand-pink'][index]}`}>{name.split(' ').map(part => part[0]).slice(0, 2).join('')}</div>; })()}<h3 className="text-sm font-extrabold leading-tight md:text-base">{name}</h3>{name === 'Dequevito' && <p className="mt-1 text-xs font-semibold text-black/55">Mascota oficial</p>}</div>)}</div></div></section>; }
function Contact({ onPrivacy, onCookies, onConfigureCookies }: { onPrivacy: () => void; onCookies: () => void; onConfigureCookies: () => void }) { const [sent, setSent] = useState(false); return <footer id="contacto" className="bg-brand-ink text-brand-cream"><div className="section-wrap grid gap-12 md:grid-cols-[.8fr_1.2fr]"><div><Logo /><h2 className="mt-8 text-3xl font-extrabold">¿Hablamos?</h2><p className="mt-3 max-w-sm text-brand-cream/70">Porque siempre hay algo de qué hablar.</p><div className="mt-8 flex gap-3"><a href="https://www.instagram.com/dequeva.info" target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-full bg-brand-pink p-3 transition hover:scale-105"><Instagram size={19} /></a><a href="#podcast" aria-label="Podcast" className="rounded-full bg-brand-blue p-3 text-brand-ink transition hover:scale-105"><Headphones size={19} /></a><a href="mailto:hola@dequeva.media" aria-label="Email" className="rounded-full bg-brand-orange p-3 text-brand-ink transition hover:scale-105"><Mail size={19} /></a></div></div><div className="rounded-4xl bg-white/10 p-6 md:p-8"><p className="eyebrow text-brand-light">Escríbenos</p>{sent ? <div className="flex min-h-64 flex-col items-center justify-center text-center"><div className="rounded-full bg-brand-pink p-4"><Check /></div><h3 className="mt-4 text-2xl font-extrabold">Mensaje enviado</h3><p className="mt-2 text-brand-cream/70">Te leemos con atención.</p></div> : <form onSubmit={event => { event.preventDefault(); setSent(true); }} className="grid gap-4"><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="name" className="mb-2 block text-xs font-semibold text-brand-cream/70">Nombre</label><input id="name" required className="input bg-white/10 text-white placeholder:text-white/40" placeholder="Tu nombre" /></div><div><label htmlFor="email" className="mb-2 block text-xs font-semibold text-brand-cream/70">Email</label><input id="email" type="email" required className="input bg-white/10 text-white placeholder:text-white/40" placeholder="tu@email.com" /></div></div><div><label htmlFor="message" className="mb-2 block text-xs font-semibold text-brand-cream/70">Mensaje</label><textarea id="message" required rows={4} className="input resize-none bg-white/10 text-white placeholder:text-white/40" placeholder="Cuéntanos..." /></div><button className="btn w-fit bg-brand-pink text-white">Enviar mensaje <Send size={17} /></button></form>}</div></div><div className="border-t border-white/10 pt-6 text-xs text-brand-cream/50"><button onClick={onPrivacy} className="underline underline-offset-4">Política de privacidad</button><span className="mx-2">·</span><button onClick={onCookies} className="underline underline-offset-4">Política de cookies</button><span className="mx-2">·</span><button onClick={onConfigureCookies} className="underline underline-offset-4">Configurar cookies</button><span className="mx-2">·</span> Proyecto académico de Periodismo <span className="mx-2">·</span> © 2026 De Qué Va</div></footer>; }

function AuthModal({ mode, onModeChange, onClose, onPrivacy }: { mode: AuthMode; onModeChange: (mode: AuthMode) => void; onClose: () => void; onPrivacy: () => void }) { const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [accepted, setAccepted] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const submit = async (event: React.FormEvent) => { event.preventDefault(); setError(''); setMessage(''); setBusy(true); try { if (mode === 'reset') { const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nueva-contrasena` }); if (resetError) throw resetError; setMessage('Si el email está registrado, recibirás instrucciones para restablecer tu contraseña.'); } else if (mode === 'signin') { const { error: signInError } = await supabase.auth.signInWithPassword({ email, password }); if (signInError) throw signInError; onClose(); } else { const { data, error: signUpError } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim() } } }); if (signUpError) throw signUpError; if (data.session) onClose(); else setMessage('Si el email está registrado, podrás continuar desde tu bandeja de entrada.'); } } catch { setError('No hemos podido completar la solicitud. Revisa los datos e inténtalo de nuevo.'); } finally { setBusy(false); } }; const title = mode === 'signup' ? 'Hazte miembro' : mode === 'signin' ? 'Iniciar sesión' : 'Restablecer contraseña'; return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-5" onClick={onClose}><div className="relative w-full max-w-md rounded-4xl bg-brand-cream p-7 shadow-soft" onClick={event => event.stopPropagation()}><button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><X size={20} /></button><p className="eyebrow">Membresía gratuita</p><h2 className="text-3xl font-extrabold">{title}</h2>{mode === 'signup' && <p className="mt-3 text-sm text-black/65">Únete para entrar en las zonas premium y tener tu carné.</p>}{error && <p className="mt-4 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}{message && <p className="mt-4 rounded-2xl bg-brand-lavender p-3 text-sm text-black/70">{message}</p>}<form onSubmit={submit} className="mt-6 grid gap-4">{mode === 'signup' && <label className="text-sm font-semibold">Nombre<input required value={name} onChange={event => setName(event.target.value)} className="input mt-2" placeholder="Tu nombre" /></label>}<label className="text-sm font-semibold">Email<input required type="email" value={email} onChange={event => setEmail(event.target.value)} className="input mt-2" placeholder="tu@email.com" /></label>{mode !== 'reset' && <label className="text-sm font-semibold">Contraseña<input required minLength={6} type="password" value={password} onChange={event => setPassword(event.target.value)} className="input mt-2" placeholder="Mínimo 6 caracteres" /></label>}{mode === 'signup' && <label className="flex items-start gap-3 text-sm leading-relaxed"><input required type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-brand-pink" />Acepto la <button type="button" onClick={onPrivacy} className="font-bold underline">política de privacidad</button></label>}<button disabled={busy} className="btn bg-brand-pink text-white disabled:opacity-60">{busy ? 'Procesando...' : mode === 'signup' ? 'Unirme gratis' : mode === 'signin' ? 'Iniciar sesión' : 'Enviar instrucciones'} <ArrowRight size={17} /></button></form><div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">{mode !== 'signin' && <button onClick={() => onModeChange('signin')} className="underline underline-offset-4">Iniciar sesión</button>}{mode !== 'signup' && <button onClick={() => onModeChange('signup')} className="underline underline-offset-4">Crear cuenta</button>}{mode !== 'reset' && <button onClick={() => onModeChange('reset')} className="underline underline-offset-4">Restablecer contraseña</button>}</div></div></div>; }

function EditProfileModal({ profile, user, onClose, onSaved }: { profile: Profile; user: User; onClose: () => void; onSaved: (profile: Profile) => void }) { const [name, setName] = useState(profile.display_name); const [file, setFile] = useState<File | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const submit = async (event: React.FormEvent) => { event.preventDefault(); setError(''); setBusy(true); let uploadedPath: string | null = null; try { if (file) { if (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('file'); const extension = file.type.split('/')[1]; uploadedPath = `${user.id}/avatar-${Date.now()}.${extension}`; const { error: uploadError } = await supabase.storage.from('member-photos').upload(uploadedPath, file, { contentType: file.type, upsert: false }); if (uploadError) throw uploadError; } const updates = { display_name: name.trim(), ...(uploadedPath ? { avatar_path: uploadedPath } : {}) }; const { data, error: updateError } = await supabase.from('member_profiles').update(updates).eq('id', user.id).select('id, display_name, avatar_path, member_number, joined_at').maybeSingle(); if (updateError || !data) throw updateError ?? new Error('profile'); onSaved(data as Profile); onClose(); } catch { if (uploadedPath) await supabase.storage.from('member-photos').remove([uploadedPath]); setError('No se ha podido guardar el carné. Usa una imagen JPG, PNG o WebP de máximo 2 MB.'); } finally { setBusy(false); } }; return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5" onClick={onClose}><div className="relative w-full max-w-md rounded-4xl bg-brand-cream p-7 shadow-soft" onClick={event => event.stopPropagation()}><button aria-label="Cerrar" onClick={onClose} className="absolute right-5 top-5 rounded-full bg-black/5 p-2"><X size={20} /></button><p className="eyebrow">Tu perfil</p><h2 className="text-3xl font-extrabold">Editar mi carné</h2>{error && <p className="mt-4 rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}<form onSubmit={submit} className="mt-6 grid gap-4"><label className="text-sm font-semibold">Nombre<input required value={name} onChange={event => setName(event.target.value)} className="input mt-2" /></label><label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-brand-pink/50 p-4 text-sm font-semibold"><Camera size={20} className="text-brand-pink" />{file ? file.name : 'Subir una foto opcional'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0] ?? null)} className="sr-only" /></label><button disabled={busy} className="btn bg-brand-pink text-white disabled:opacity-60">{busy ? 'Guardando...' : 'Guardar cambios'} <Check size={17} /></button></form></div></div>; }


function PrivacyPolicy({ onBack }: { onBack: () => void }) { return <main className="min-h-screen bg-brand-cream px-5 pb-16 pt-28 md:px-8"><div className="mx-auto max-w-3xl"><button onClick={onBack} className="btn mb-10 bg-brand-ink text-white"><ArrowRight className="rotate-180" size={17} /> Volver</button><p className="eyebrow">Información clara</p><h1 className="text-5xl font-extrabold tracking-[-.05em]">Política de privacidad</h1><div className="mt-8 space-y-6 text-lg leading-relaxed text-black/70"><p>Para formar parte de De Qué Va pedimos tu nombre y email. También puedes añadir una foto opcional para tu carné de miembro.</p><p>Usamos estos datos para crear y mostrar tu carné, darte acceso a las zonas premium y mantener tu cuenta.</p><p>No compartimos tus datos con nadie. Puedes pedir que los borremos escribiendo a <a className="font-bold text-brand-purple underline" href="mailto:hola@dequeva.media">hola@dequeva.media</a>.</p></div></div></main>; }

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [editing, setEditing] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [legalPage, setLegalPage] = useState<'privacy' | 'cookies' | null>(null);
  const [cookieChoice, setCookieChoice] = useState<CookieChoice | null>(readCookieChoice);
  const chooseCookies = (choice: CookieChoice) => { saveCookieChoice(choice); setCookieChoice(choice); };
  const resetCookies = () => { clearCookieChoice(); setCookieChoice(null); };
  const [showAdmin, setShowAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [limitFeature, setLimitFeature] = useState<string | null>(null);
  const [streak, setStreak] = useState<MemberStreak | null>(null);
  const [streakPanel, setStreakPanel] = useState(false);
  const [unlockStreak, setUnlockStreak] = useState(false);
  const [recoveryStreak, setRecoveryStreak] = useState<{ days: number; recoveries: number } | null>(null);
  const [streakToast, setStreakToast] = useState<number | null>(null);

  const loadProfile = async (user: User) => {
    const { data } = await supabase.from('member_profiles').select('id, display_name, avatar_path, member_number, joined_at').eq('id', user.id).maybeSingle();
    if (data) {
      setProfile(data as Profile);
      if (data.avatar_path) { const { data: signed } = await supabase.storage.from('member-photos').createSignedUrl(data.avatar_path, 3600); setAvatarUrl(signed?.signedUrl ?? null); }
      else setAvatarUrl(null);
    } else {
      const displayName = (user.user_metadata?.display_name as string | undefined)?.trim() || 'Miembro';
      const { data: created } = await supabase.from('member_profiles').insert({ display_name: displayName }).select('id, display_name, avatar_path, member_number, joined_at').maybeSingle();
      if (created) setProfile(created as Profile);
    }
  };

  const checkAdmin = async (user: User) => {
    if (user.email?.toLowerCase() === ADMIN_EMAIL) { setIsAdmin(true); return; }
    setIsAdmin(false);
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session) { await loadProfile(data.session.user); await checkAdmin(data.session.user); }
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      (async () => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        if (!mounted) return;
        setSession(nextSession);
        if (nextSession) { await loadProfile(nextSession.user); await checkAdmin(nextSession.user); }
        else { setProfile(null); setAvatarUrl(null); setIsAdmin(false); }
        setLoading(false);
      })();
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  const logout = async () => { await supabase.auth.signOut(); };

  useEffect(() => {
    if (!session) { setStreak(null); return; }
    void loadMemberStreak().then(setStreak);
  }, [session]);

  const handleParticipation = async () => {
    if (!session) return;
    try {
      const result = await claimMemberStreak();
      const nextStreak = await loadMemberStreak();
      setStreak(nextStreak);
      if (result.lost) {
        setStreakPanel(false);
        setRecoveryStreak({ days: result.lost_streak_days ?? result.current_streak, recoveries: result.recoveries_remaining });
      } else if (result.unlocked && !recoveryStreak && !streakPanel) {
        setUnlockStreak(true);
      } else if (result.counted && result.current_streak > 1) {
        setStreakToast(result.current_streak);
      }
    } catch {
      // The participation itself remains successful if the optional streak update fails.
    }
  };

  const handleRecovery = async (recover: boolean) => {
    try {
      await resolveStreakLoss(recover);
      const nextStreak = await loadMemberStreak();
      setStreak(nextStreak);
      setRecoveryStreak(null);
      if (nextStreak && nextStreak.current_streak > 1) setStreakToast(nextStreak.current_streak);
    } catch {
      // Keep the recovery window open so the member can try the choice again.
    }
  };

  useEffect(() => {
    const track = () => { void recordEvent('page_view', window.location.hash || '#inicio'); };
    track();
    window.addEventListener('hashchange', track);
    return () => window.removeEventListener('hashchange', track);
  }, []);

  if (legalPage === 'privacy') return <PrivacyPolicy onBack={() => setLegalPage(null)} />;
  if (legalPage === 'cookies') return <CookiePolicy onBack={() => setLegalPage(null)} onConfigureCookies={resetCookies} />;
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-brand-cream text-sm font-semibold">Cargando...</div>;

  if (recovery || window.location.pathname === '/nueva-contrasena') return <NewPasswordPage session={session} onDone={() => { setRecovery(false); window.history.replaceState(null, '', '/'); }} onRequestNew={() => { setRecovery(false); window.history.replaceState(null, '', '/'); setAuthMode('reset'); }} />;

  const sessionUser = session ? { user: { id: session.user.id } } : null;

  return <>
    <Navbar session={session} isAdmin={isAdmin} streak={streak} onMember={() => session ? setEditing(true) : setAuthMode('signup')} onLogout={logout} onAdmin={() => setShowAdmin(true)} onOpenStreak={() => setStreakPanel(true)} />
    <main>
      <Hero onMember={() => session ? setEditing(true) : setAuthMode('signup')} />
      <WhatIs />
      <Forum session={sessionUser} isAdmin={isAdmin} onRequireMember={() => setLimitFeature('el foro o el chat')} onParticipation={handleParticipation} />
      <Assistant isMember={!!session} onRequireMember={() => setLimitFeature('el asistente')} />
      <Explore isMember={!!session} onRequireMember={() => setLimitFeature('esta herramienta')} />
      <Podcast isMember={!!session} onRequireMember={() => setLimitFeature('el podcast premium')} />
      <Subscription session={session} profile={profile} avatarUrl={avatarUrl} onMember={() => setAuthMode('signup')} onEdit={() => setEditing(true)} />
      <Supporters />
      <Team />
    </main>
    <Contact onPrivacy={() => setLegalPage('privacy')} onCookies={() => setLegalPage('cookies')} onConfigureCookies={resetCookies} />
    {cookieChoice === null && <CookieBanner onChoose={chooseCookies} onMoreInfo={() => setLegalPage('cookies')} />}
    {editing && profile && session && <EditProfileModal profile={profile} user={session.user} onClose={() => setEditing(false)} onSaved={nextProfile => { setProfile(nextProfile); if (nextProfile.avatar_path) supabase.storage.from('member-photos').createSignedUrl(nextProfile.avatar_path, 3600).then(({ data }) => setAvatarUrl(data?.signedUrl ?? null)); }} />}
    {authMode && <AuthModal mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} onPrivacy={() => { setAuthMode(null); setLegalPage('privacy'); }} />}
    {showAdmin && isAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
    {limitFeature && <LimitModal feature={limitFeature} onClose={() => setLimitFeature(null)} onJoin={() => { setLimitFeature(null); setAuthMode('signup'); }} />}
    {streakPanel && streak && <StreakPanel streak={streak} onClose={() => setStreakPanel(false)} />}
    {unlockStreak && !recoveryStreak && <UnlockModal onClose={() => setUnlockStreak(false)} />}
    {recoveryStreak && <RecoveryModal days={recoveryStreak.days} recoveries={recoveryStreak.recoveries} onResolve={handleRecovery} />}
    {streakToast !== null && !recoveryStreak && !unlockStreak && <StreakToast days={streakToast} onClose={() => setStreakToast(null)} />}
  </>;
}

export default App;

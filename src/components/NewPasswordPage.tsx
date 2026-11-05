import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, Check, KeyRound } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import Logo from '@/components/Logo';
import { supabase } from '@/lib/supabase';

export default function NewPasswordPage({ session, onDone, onRequestNew }: { session: Session | null; onDone: () => void; onRequestNew: () => void }) {
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password !== repeated) {
      setError('Las dos contraseñas no coinciden. Escríbelas de nuevo.');
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError('No hemos podido guardar la contraseña. Inténtalo de nuevo.');
      return;
    }
    setSaved(true);
  };

  const card = (children: React.ReactNode) => <main className="flex min-h-screen items-center justify-center bg-brand-cream px-5 py-16">
    <div className="w-full max-w-md rounded-4xl bg-white/70 p-7 shadow-card md:p-9">
      <div className="mb-8 flex items-center gap-3"><Logo compact /><span className="text-sm font-extrabold tracking-tight">De Qué Va</span></div>
      {children}
    </div>
  </main>;

  if (saved) return card(<>
    <div className="inline-flex rounded-2xl bg-brand-blue p-3 text-brand-ink"><Check size={20} /></div>
    <p className="eyebrow mt-6">Listo</p>
    <h1 className="text-3xl font-extrabold leading-tight">Tu contraseña se ha cambiado</h1>
    <p className="mt-4 text-sm leading-relaxed text-black/70">Ya puedes seguir usando De Qué Va. Tu sesión sigue iniciada con tu cuenta.</p>
    <button onClick={onDone} className="btn mt-8 w-full bg-brand-pink text-white">Ir al inicio <ArrowRight size={17} /></button>
  </>);

  if (!session) return card(<>
    <div className="inline-flex rounded-2xl bg-brand-cream p-3 text-brand-orange"><AlertTriangle size={20} /></div>
    <p className="eyebrow mt-6">Enlace no válido</p>
    <h1 className="text-3xl font-extrabold leading-tight">Este enlace ya no sirve</h1>
    <p className="mt-4 text-sm leading-relaxed text-black/70">Puede que haya caducado o que ya se haya usado. Pide un enlace nuevo para crear tu contraseña.</p>
    <button onClick={onRequestNew} className="btn mt-8 w-full bg-brand-pink text-white">Pedir un enlace nuevo <ArrowRight size={17} /></button>
    <button onClick={onDone} className="mt-4 w-full text-sm font-bold text-brand-purple underline underline-offset-4">Volver al inicio</button>
  </>);

  return card(<>
    <div className="inline-flex rounded-2xl bg-brand-lavender p-3 text-brand-purple"><KeyRound size={20} /></div>
    <p className="eyebrow mt-6">Tu cuenta</p>
    <h1 className="text-3xl font-extrabold leading-tight">Nueva contraseña</h1>
    <form onSubmit={submit} className="mt-6 grid gap-4">
      {error && <p role="alert" className="rounded-2xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      <label className="text-sm font-semibold">Nueva contraseña
        <input required minLength={6} type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="input mt-2" placeholder="Mínimo 6 caracteres" />
      </label>
      <label className="text-sm font-semibold">Repite la contraseña
        <input required minLength={6} type="password" autoComplete="new-password" value={repeated} onChange={event => setRepeated(event.target.value)} className="input mt-2" placeholder="Escríbela otra vez" />
      </label>
      <button disabled={busy} className="btn mt-2 bg-brand-pink text-white disabled:opacity-60">{busy ? 'Guardando...' : 'Guardar contraseña'} <Check size={17} /></button>
    </form>
  </>);
}

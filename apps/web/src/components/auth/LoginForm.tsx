'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Loader2, Lock, Mail, User } from 'lucide-react';

interface LoginFormProps {
  storageMode: 'supabase' | 'local';
  isPrivateAccess: boolean;
}

export function LoginForm({ storageMode, isPrivateAccess }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { email, password, displayName };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        requiresEmailConfirmation?: boolean;
      };

      if (!res.ok) {
        throw new Error(data.error ?? 'Error de autenticación');
      }

      if (data.requiresEmailConfirmation) {
        setInfo('Cuenta creada. Revisa tu bandeja de correo para confirmar tu cuenta y luego inicia sesión.');
        setMode('login');
        setLoading(false);
        return;
      }

      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la operación');
      setLoading(false);
    }
  }

  async function quickLocalLogin(demoEmail: string) {
    setEmail(demoEmail);
    setPassword('tragsa2026');
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'tragsa2026' }),
      });
      if (!res.ok) throw new Error('Error al iniciar sesión local');
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-blue-900 text-white shadow-md">
          <BookOpen className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">PsicoTragsa Pro</h1>
        <p className="mt-1 text-sm text-slate-500">
          Preparación integral de Psicotécnicos y Prueba Competencial
        </p>
        {isPrivateAccess && (
          <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Lock className="h-3 w-3" /> Acceso privado por lista autorizada
          </span>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`rounded-lg py-2 transition ${mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`rounded-lg py-2 transition ${mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
        >
          Crear cuenta
        </button>
      </div>

      <form onSubmit={submitCredentials} className="space-y-4">
        {mode === 'register' && (
          <label className="block">
            <span className="text-xs font-bold text-slate-700">Nombre</span>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Daniel"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </label>
        )}

        <label className="block">
          <span className="text-xs font-bold text-slate-700">Correo electrónico</span>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="opositor@correo.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-slate-700">Contraseña</span>
          <div className="relative mt-1">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </label>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {info && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            {info}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'login' ? 'Entrar a la plataforma' : 'Registrarme'}
        </button>
      </form>

      {storageMode === 'local' && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Modo desarrollo local activo
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Acceso rápido con perfiles de prueba locales (contraseña <code className="font-mono">tragsa2026</code>):
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void quickLocalLogin('daniel@tragsa-prep.local')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-teal-500 hover:text-teal-800"
            >
              Entrar como Daniel
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void quickLocalLogin('leticia@tragsa-prep.local')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:border-teal-500 hover:text-teal-800"
            >
              Entrar como Leticia
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

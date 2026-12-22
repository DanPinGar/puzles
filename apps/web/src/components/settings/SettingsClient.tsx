'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { AllowedEmailRecord, QuestionReportRecord, UserProfile } from '@/lib/repository/types';
import { formatShortDate } from '@/lib/utils';

interface SettingsClientProps {
  user: UserProfile;
  storageMode: 'supabase' | 'local';
  isPrivateAccess: boolean;
  initialAllowedEmails: AllowedEmailRecord[];
  initialReports: QuestionReportRecord[];
}

export function SettingsClient({
  user,
  storageMode,
  isPrivateAccess,
  initialAllowedEmails,
  initialReports,
}: SettingsClientProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [preferredFontSize, setPreferredFontSize] = useState<'sm' | 'md' | 'lg'>(user.preferredFontSize);
  const [targetExamDate, setTargetExamDate] = useState(user.targetExamDate ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Admin state
  const [allowedEmails, setAllowedEmails] = useState(initialAllowedEmails);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'student' | 'admin'>('student');
  const [newNote, setNewNote] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: displayName.trim(),
        preferredFontSize,
        targetExamDate: targetExamDate.trim() || null,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg('Preferencias guardadas correctamente.');
      router.refresh();
    }
  }

  async function addAllowed(e: React.FormEvent) {
    e.preventDefault();
    setAdminError(null);
    const res = await fetch('/api/admin/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newEmail, role: newRole, note: newNote }),
    });
    const data = (await res.json()) as { record?: AllowedEmailRecord; error?: string };
    if (!res.ok || !data.record) {
      setAdminError(data.error ?? 'Error añadiendo correo');
      return;
    }
    setAllowedEmails((prev) => [data.record!, ...prev.filter((a) => a.email !== data.record!.email)]);
    setNewEmail('');
    setNewNote('');
  }

  async function removeAllowed(email: string) {
    setAdminError(null);
    const res = await fetch('/api/admin/access', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setAdminError(data.error ?? 'No se pudo eliminar');
      return;
    }
    setAllowedEmails((prev) => prev.filter((a) => a.email !== email));
  }

  return (
    <div className="space-y-6">
      {/* User Preferences */}
      <form onSubmit={saveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Perfil y preferencias de examen</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Cuenta:{' '}
          <strong>
            {user.email.endsWith('.local') ? user.email.split('@')[0] : user.email}
          </strong>{' '}
          · Entorno: <span className="font-mono uppercase">{storageMode}</span>
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-bold text-slate-700">Nombre visible</span>
            <input
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold text-slate-700">Tamaño de letra por defecto</span>
            <select
              value={preferredFontSize}
              onChange={(e) => setPreferredFontSize(e.target.value as 'sm' | 'md' | 'lg')}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <option value="sm">Compacto (SM)</option>
              <option value="md">Estándar (MD)</option>
              <option value="lg">Grande / Lectura cómoda (LG)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-slate-700">Fecha estimada examen Tragsa</span>
            <input
              type="date"
              value={targetExamDate}
              onChange={(e) => setTargetExamDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between">
          {savedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" /> {savedMsg}
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>

      {/* Admin Access & Reports Panel */}
      {user.role === 'admin' && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              <h2 className="text-base font-bold text-slate-900">Control de acceso privado (Administración)</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Modo actual:{' '}
              <strong>{isPrivateAccess ? 'Privado (solo correos autorizados)' : 'Registro público abierto'}</strong>.
              Cuando quieras abrir la plataforma a más opositores, simplemente añade correos aquí o cambia{' '}
              <code className="font-mono">PRIVATE_ACCESS_ONLY=false</code> en Vercel.
            </p>

            <form onSubmit={addAllowed} className="mt-4 grid gap-2 sm:grid-cols-12">
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="nuevo-opositor@correo.com"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:col-span-5"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'student' | 'admin')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:col-span-2"
              >
                <option value="student">Opositor</option>
                <option value="admin">Admin</option>
              </select>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Nota (ej. Compañero Tragsa)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:col-span-3"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 sm:col-span-2"
              >
                <Plus className="h-4 w-4" /> Autorizar
              </button>
            </form>

            {adminError && <p className="mt-2 text-xs font-semibold text-rose-600">{adminError}</p>}

            <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
              {allowedEmails.map((rec) => (
                <div key={rec.email} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <div>
                    <span className="font-semibold text-slate-900">{rec.email}</span>
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-600">
                      {rec.role}
                    </span>
                    {rec.note && <span className="ml-2 text-xs text-slate-400">{rec.note}</span>}
                  </div>
                  {rec.email.toLowerCase() !== user.email.toLowerCase() && (
                    <button
                      type="button"
                      onClick={() => void removeAllowed(rec.email)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Revocar acceso"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              {allowedEmails.length === 0 && (
                <div className="p-4 text-xs text-slate-400">
                  Los correos iniciales también pueden gestionarse vía variable de entorno ALLOWED_EMAILS.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900">
                Reportes de preguntas ({initialReports.length})
              </h2>
            </div>
            {initialReports.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No hay incidencias reportadas por ahora.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {initialReports.map((rep) => (
                  <div key={rep.id} className="rounded-xl border border-amber-100 bg-amber-50/40 p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>
                        {rep.questionId} · {rep.reason}
                      </span>
                      <span className="text-slate-400">{formatShortDate(rep.createdAt)}</span>
                    </div>
                    {rep.comment && <p className="mt-1 text-slate-600">{rep.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

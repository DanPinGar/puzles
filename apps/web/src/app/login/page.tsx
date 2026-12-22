import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { getStorageMode, isPrivateAccessOnly } from '@/lib/env';
import { LoginForm } from '@/components/auth/LoginForm';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/40 to-blue-50/60 px-4 py-10">
      <LoginForm storageMode={getStorageMode()} isPrivateAccess={isPrivateAccessOnly()} />
    </div>
  );
}

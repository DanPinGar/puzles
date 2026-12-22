import { NextResponse } from 'next/server';
import { getStorageMode } from '@/lib/env';
import { clearLocalSessionCookie } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';

export async function POST() {
  try {
    if (getStorageMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } else {
      await clearLocalSessionCookie();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

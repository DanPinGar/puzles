import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const addEmailSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  role: z.enum(['student', 'admin']).default('student'),
  note: z.string().max(120).optional(),
});

const removeEmailSchema = z.object({
  email: z.string().email(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Acceso restringido a administradores' }, { status: 403 });
  }

  const repo = getRepository();
  const [allowedEmails, reports] = await Promise.all([
    repo.listAllowedEmails(),
    repo.listQuestionReports(50),
  ]);
  return NextResponse.json({ allowedEmails, reports });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Acceso restringido a administradores' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = addEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Correo inválido' }, { status: 400 });
  }

  const repo = getRepository();
  const record = await repo.addAllowedEmail(parsed.data.email, parsed.data.role, parsed.data.note);
  return NextResponse.json({ record });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Acceso restringido a administradores' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = removeEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Correo inválido' }, { status: 400 });
  }

  if (parsed.data.email.toLowerCase() === user.email.toLowerCase()) {
    return NextResponse.json({ error: 'No puedes eliminar tu propio correo administrador.' }, { status: 400 });
  }

  const repo = getRepository();
  await repo.removeAllowedEmail(parsed.data.email);
  return NextResponse.json({ ok: true });
}

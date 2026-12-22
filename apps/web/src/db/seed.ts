import { CURATED_BANK } from '@psico/engine';
import { getDb } from './index';
import { allowedEmails, curatedQuestions } from './schema';

async function seed() {
  console.log(`Sembrando ${CURATED_BANK.length} preguntas curadas en PostgreSQL...`);
  const db = getDb();

  // Upsert curated bank in batches of 100
  const batchSize = 100;
  for (let i = 0; i < CURATED_BANK.length; i += batchSize) {
    const batch = CURATED_BANK.slice(i, i + batchSize);
    await db
      .insert(curatedQuestions)
      .values(
        batch.map((q) => ({
          id: q.id,
          category: q.category,
          subcategory: q.subcategory,
          difficulty: q.difficulty,
          passageTitle: q.passageTitle ?? null,
          passage: q.passage ?? null,
          prompt: q.prompt,
          stimulusText: q.stimulusText ?? null,
          optionsJson: q.options,
          correctOptionId: q.correctOptionId,
          explanation: q.explanation,
          isActive: true,
        })),
      )
      .onConflictDoNothing();
  }

  // Seed allowed emails from environment if defined
  const envAllowed = (process.env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const envAdmins = new Set(
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );

  if (envAllowed.length > 0) {
    await db
      .insert(allowedEmails)
      .values(
        envAllowed.map((email) => ({
          email,
          role: envAdmins.has(email) ? ('admin' as const) : ('student' as const),
          note: 'Inicializado desde ALLOWED_EMAILS',
        })),
      )
      .onConflictDoNothing();
    console.log(`Correos autorizados sincronizados: ${envAllowed.length}`);
  }

  console.log('Seed completado con éxito.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Error durante el seed:', err);
  process.exit(1);
});

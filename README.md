# PsicoTragsa Pro — Plataforma de Preparación Psicotécnica y Competencial

Plataforma web **PWA (móvil + escritorio)** construida en arquitectura monorepo **TypeScript + Next.js (App Router) + Supabase (PostgreSQL/Auth/RLS) + Drizzle ORM + Vercel** para preparar el examen psicotécnico de carácter general y la prueba competencial de la tasa de reposición específica del **Grupo Tragsa**.

---

## Características principales

### 1. Motor Híbrido de Preguntas (`packages/psychometric-engine`)
- **20 generadores paramétricos infinitos y deterministas** (con solución verificada matemáticamente, distractores plausibles y explicación automática paso a paso), incluyendo **7 renderizadores SVG nítidos**:
  - **Series:** numéricas (constantes, alternas, crecientes, geométricas, huecos intermedios), combinadas alfanuméricas, **relojes digitales 7-segmentos (SVG)**, **dominós cíclicos 0–6 (SVG)**, **matrices geométricas 2×2 (SVG)** y **matrices abstractas Raven 3×3 (SVG)**.
  - **Aptitudes Numéricas:** operaciones combinadas con paréntesis y negativos, números romanos, porcentajes y variaciones, reglas de tres directas e inversas, deducción de operadores (`20 ? (2 ? 2) = 5`), unidades de tiempo/medida, geometría básica y combinatoria/problemas.
  - **Aptitudes Administrativas y Atención:** orden alfabético en 3 formatos (primera/última palabra, serie ordenada, orden indexado `1..5`), rastreo numérico en cadenas largas y conteo de letras distintas / verificación de códigos.
  - **Percepción Visual y Espacial:** identificación de dos figuras idénticas entre 4 variantes rotadas/espejadas (`1, 2, 3, 4` en SVG), rotación espacial quiral (SVG) y conteo de cubos 3D isométricos (SVG).
- **Banco curado masivo en español (>1.000 preguntas verificadas):**
  - Sinónimos, antónimos, no-sinónimos, definiciones de vocabulario culto, analogías verbales y de cultura general, palabras intrusas, ortografía (palabra errónea y serie con incorrección) y **20 textos largos de comprensión lectora (100 preguntas)** con explicaciones detalladas.

### 2. Experiencia fiel de examen y analítica avanzada (`apps/web`)
- **Simulacros preconfigurados y a medida:** formato clásico App (`30 preg. / 20 min`), perfil Tragsa (`40 preg. / 25 min` con penalización `−0,33` configurable: `0`, `−0,25`, `−0,33`, `−0,50`), Sprint 15, Maratón 60 y tests por cualquiera de las **28 subcategorías**.
- **Interfaz ergonómica (móvil + PC):** cronómetro con barra de progreso, ajuste de tamaño de fuente (`A`), favoritas (`♡`), reporte de incidencias (`!`), mapa de preguntas, atajos de teclado (`1–4`, `←`/`→`, `F`), autoguardado en servidor y recuperación ante recargas/cortes de señal.
- **Corrección segura en servidor:** las soluciones nunca se envían al navegador mientras el examen está en curso.
- **Revisión detallada:** tarjetas con código de color (acierto / fallo / sin contestar), desplegables de *Otras respuestas* y *Explicación*, filtros y repaso automático de fallos pendientes.
- **Dashboard analítico:** evolución de notas, precisión por bloque, ranking de subcategorías débiles con entrenamiento en 1 clic, racha de estudio y cuenta atrás al examen.

### 3. Módulo Específico — Prueba Competencial Tragsa
- **60 tríadas de elección forzosa (`Mejor [M]` / `Peor [P]`)** calibradas sobre las 6 competencias corporativas de Tragsa, con **12 pares ocultos de consistencia interna**, gráfico radar, puntuación estimada sobre 20 puntos y veredicto orientativo (`APTO` / `RIESGO`).

---

## Desarrollo local rápido (sin necesidad de configurar Supabase)

```bash
# 1. Instalar dependencias
pnpm install

# 2. Arrancar la web en modo local (usa .local-data/store.json automáticamente)
pnpm dev
```

Abre `http://localhost:3000`. En modo local (`STORAGE_MODE=local`) existen dos cuentas de prueba listas para usar (contraseña `tragsa2026`):
- `daniel@tragsa-prep.local` (Admin)
- `pareja@tragsa-prep.local` (Opositora)

### Verificación y tests
```bash
pnpm typecheck   # Comprobación estricta TypeScript en todo el monorepo
pnpm test        # Vitest en @psico/engine y @psico/web
pnpm build       # Build completo de producción Next.js
```

---

## Despliegue en Producción Gratis (Supabase + Vercel)

### Paso 1 — Configurar Supabase (PostgreSQL + Auth)
1. Crea un proyecto gratuito en [supabase.com](https://supabase.com) (región recomendada: `eu-west-3` París o `eu-central-1` Fráncfort).
2. Ve a **SQL Editor → New Query**, pega el contenido completo de [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) y pulsa **Run**.
   Esto crea todas las tablas, índices, el trigger automático de perfiles y las políticas **Row Level Security (RLS)**.
3. En **Authentication → Providers → Email**, decide si quieres confirmación por correo activa o desactivada (desactivarla acelera el alta inicial de vuestras dos cuentas privadas).
4. Copia tus credenciales desde **Project Settings → API** y **Project Settings → Database (Connection String → Transaction Pooler, puerto 6543)**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DATABASE_URL`
5. *(Opcional, recomendado)* Siembra el banco curado en la tabla `curated_questions` desde tu PC:
   ```bash
   # Con DATABASE_URL en apps/web/.env.local
   pnpm db:seed
   ```
   *(Nota: incluso sin ejecutar el seed, el motor carga el banco base directamente desde `@psico/engine` y lo combina con cualquier pregunta adicional en PostgreSQL).*

### Paso 2 — Desplegar en Vercel conectado a GitHub
1. Entra en [vercel.com](https://vercel.com) → **Add New Project** → importa el repositorio `DanPinGar/puzles`.
2. Configura:
   - **Root Directory:** `apps/web`
   - **Install Command:** `pnpm install` *(Vercel detecta automáticamente el monorepo pnpm)*
   - **Build Command:** `pnpm build`
3. Añade estas **Environment Variables** en Vercel:
   ```env
   STORAGE_MODE=supabase
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
   DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-eu-west-3.pooler.supabase.com:6543/postgres
   PRIVATE_ACCESS_ONLY=true
   ALLOWED_EMAILS=tu-correo@ejemplo.com,correo-pareja@ejemplo.com
   ADMIN_EMAILS=tu-correo@ejemplo.com
   NEXT_PUBLIC_APP_URL=https://tu-app.vercel.app
   ```
4. Pulsa **Deploy**. Cada `git push` a `main` desplegará automáticamente.
5. Para añadir más opositores en el futuro, añade su correo en **Ajustes → Control de acceso privado** o cambia `PRIVATE_ACCESS_ONLY=false` en Vercel para abrir registro público.

### Instalar como App en el móvil (PWA)
- **Android (Chrome):** abre tu URL de Vercel → menú `⋮` → *Añadir a pantalla de inicio / Instalar aplicación*.
- **iPhone (Safari):** abre la URL → botón *Compartir* → *Añadir a pantalla de inicio*.

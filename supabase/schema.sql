-- FinanciApp Schema
-- Plataforma de bienestar financiero para colaboradores

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- COMPANIES
-- ============================================================
create table companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  logo_url text,
  primary_color text default '#10B981',
  created_at timestamptz default now()
);

-- ============================================================
-- PROFILES (extiende auth.users de Supabase)
-- ============================================================
create type user_role as enum ('employee', 'hr_admin', 'company_admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references companies(id),
  role user_role default 'employee',
  full_name text,
  employee_id text,
  department text,
  position text,
  monthly_income numeric(12,2),
  avatar_url text,
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- FINANCIAL DIAGNOSIS
-- ============================================================
create type financial_health_level as enum ('critico', 'en_riesgo', 'estable', 'saludable');

create table financial_diagnoses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  -- Ingresos
  monthly_income numeric(12,2) not null,
  other_income numeric(12,2) default 0,
  -- Gastos fijos
  rent numeric(12,2) default 0,
  food numeric(12,2) default 0,
  transport numeric(12,2) default 0,
  utilities numeric(12,2) default 0,
  other_fixed_expenses numeric(12,2) default 0,
  -- Métricas calculadas
  total_debt numeric(12,2) default 0,
  total_monthly_debt_payments numeric(12,2) default 0,
  debt_to_income_ratio numeric(5,2),
  financial_health financial_health_level,
  health_score integer check (health_score between 0 and 100),
  -- Meta
  completed_at timestamptz default now(),
  created_at timestamptz default now()
);

-- ============================================================
-- DEBTS (deudas individuales)
-- ============================================================
create type debt_type as enum (
  'tarjeta_credito', 'prestamo_personal', 'hipoteca',
  'automotriz', 'nomina', 'familiar', 'otro'
);

create type debt_status as enum ('activa', 'en_reestructura', 'saldada');

create table debts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  diagnosis_id uuid references financial_diagnoses(id),
  name text not null,
  debt_type debt_type not null,
  creditor text,
  original_amount numeric(12,2) not null,
  current_balance numeric(12,2) not null,
  monthly_payment numeric(12,2) not null,
  interest_rate numeric(5,2),
  remaining_months integer,
  status debt_status default 'activa',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- RESTRUCTURING PLANS
-- ============================================================
create type plan_status as enum ('borrador', 'activo', 'completado', 'cancelado');

create table restructuring_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  diagnosis_id uuid references financial_diagnoses(id),
  title text not null default 'Mi Plan de Reestructuración',
  status plan_status default 'activo',
  total_debt numeric(12,2),
  target_monthly_payment numeric(12,2),
  estimated_months integer,
  strategy text, -- 'avalanche' | 'snowball' | 'consolidacion'
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table plan_milestones (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid references restructuring_plans(id) on delete cascade,
  title text not null,
  target_date date,
  completed boolean default false,
  completed_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================================
-- EDUCATION MODULES
-- ============================================================
create type content_type as enum ('article', 'video', 'quiz', 'calculator');

create table education_modules (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  category text not null, -- 'presupuesto', 'deudas', 'ahorro', 'credito', 'inversion'
  content_type content_type not null,
  content jsonb, -- flexible: article body, video url, quiz questions
  duration_minutes integer,
  difficulty text check (difficulty in ('basico', 'intermedio', 'avanzado')),
  points integer default 10,
  order_index integer default 0,
  published boolean default true,
  created_at timestamptz default now()
);

create table module_progress (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  module_id uuid references education_modules(id) on delete cascade,
  completed boolean default false,
  score integer,
  time_spent_minutes integer,
  completed_at timestamptz,
  created_at timestamptz default now(),
  unique(user_id, module_id)
);

-- ============================================================
-- GAMIFICATION
-- ============================================================
create table user_points (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade unique,
  total_points integer default 0,
  level integer default 1,
  updated_at timestamptz default now()
);

create table achievements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  achievement_key text not null,
  title text not null,
  description text,
  earned_at timestamptz default now(),
  unique(user_id, achievement_key)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table financial_diagnoses enable row level security;
alter table debts enable row level security;
alter table restructuring_plans enable row level security;
alter table plan_milestones enable row level security;
alter table module_progress enable row level security;
alter table user_points enable row level security;
alter table achievements enable row level security;

-- Employees solo ven sus propios datos
create policy "users_own_profile" on profiles
  for all using (auth.uid() = id);

create policy "users_own_diagnoses" on financial_diagnoses
  for all using (auth.uid() = user_id);

create policy "users_own_debts" on debts
  for all using (auth.uid() = user_id);

create policy "users_own_plans" on restructuring_plans
  for all using (auth.uid() = user_id);

create policy "users_own_milestones" on plan_milestones
  for all using (
    exists (select 1 from restructuring_plans rp
            where rp.id = plan_milestones.plan_id and rp.user_id = auth.uid())
  );

create policy "users_own_progress" on module_progress
  for all using (auth.uid() = user_id);

create policy "users_own_points" on user_points
  for all using (auth.uid() = user_id);

create policy "users_own_achievements" on achievements
  for all using (auth.uid() = user_id);

-- Módulos de educación son públicos (solo lectura)
alter table education_modules enable row level security;
create policy "education_modules_public_read" on education_modules
  for select using (published = true);

-- Companies son públicas para lectura
alter table companies enable row level security;
create policy "companies_public_read" on companies
  for select using (true);

-- ============================================================
-- SEED: Módulos de educación
-- ============================================================
insert into education_modules (title, description, category, content_type, duration_minutes, difficulty, points, order_index, content) values
(
  'Conoce tu situación financiera real',
  'Aprende a hacer un diagnóstico honesto de tus finanzas personales',
  'presupuesto', 'article', 5, 'basico', 10, 1,
  '{"body": "El primer paso para salir de deudas es conocer exactamente cuánto debes, a quién y a qué tasa. Muchas personas evitan revisar sus estados de cuenta por miedo, pero el desconocimiento solo empeora la situación.\n\n**¿Qué necesitas saber?**\n\n1. **Total de deuda**: suma todos tus saldos actuales\n2. **Pagos mensuales**: cuánto pagas cada mes en total\n3. **Tasas de interés**: qué porcentaje cobra cada acreedor\n4. **Relación deuda-ingreso**: divide tu pago mensual de deudas entre tu ingreso mensual\n\n**Semáforo financiero:**\n\n- 🟢 **Saludable**: menos del 30% de tu ingreso va a deudas\n- 🟡 **En riesgo**: entre 30% y 50%\n- 🔴 **Crítico**: más del 50% de tu ingreso va a deudas\n\nUsar la herramienta de diagnóstico en esta plataforma te dará tu semáforo en minutos."}'
),
(
  'El método de la bola de nieve',
  'Estrategia psicológicamente poderosa para eliminar deudas una por una',
  'deudas', 'article', 7, 'basico', 10, 2,
  '{"body": "El método de la bola de nieve, popularizado por Dave Ramsey, consiste en pagar primero la deuda más pequeña independientemente de la tasa de interés.\n\n**Cómo funciona:**\n\n1. Lista todas tus deudas de menor a mayor saldo\n2. Paga el mínimo en todas, excepto en la más pequeña\n3. Todo dinero extra va a la deuda más pequeña\n4. Cuando la liquidas, ese pago se suma a la siguiente\n\n**¿Por qué funciona?**\n\nCada deuda que eliminas te da motivación y momentum. La sensación de victoria rápida mantiene el compromiso.\n\n**Ejemplo:**\n- Tarjeta A: $2,000 saldo — *ataca primero*\n- Préstamo B: $8,000 saldo\n- Tarjeta C: $15,000 saldo\n\nUsa nuestra calculadora para simular cuánto tiempo tomarás en quedar libre de deudas."}'
),
(
  'El método avalancha: ahorra más intereses',
  'Estrategia matemáticamente óptima para pagar menos intereses',
  'deudas', 'article', 6, 'intermedio', 10, 3,
  '{"body": "El método avalancha prioriza la deuda con la tasa de interés más alta, minimizando el costo total.\n\n**Cómo funciona:**\n\n1. Lista tus deudas de mayor a menor tasa de interés\n2. Paga el mínimo en todas\n3. El dinero extra ataca la deuda con mayor tasa\n4. Al liquidarla, pasa al siguiente\n\n**Comparativa:**\n\n| Método | Velocidad | Ahorro en intereses | Motivación |\n|--------|-----------|--------------------|-----------|\n| Bola de nieve | Media | Menor | Alta |\n| Avalancha | Media | Mayor | Menor |\n\n**¿Cuál elegir?**\n\nSi necesitas victorias rápidas para mantenerte motivado: bola de nieve.\nSi tu objetivo es pagar el menor monto total: avalancha.\n\nNuestra plataforma calcula ambas opciones para que elijas."}'
),
(
  'Presupuesto 50/30/20',
  'La regla más sencilla para organizar tus ingresos',
  'presupuesto', 'article', 5, 'basico', 10, 4,
  '{"body": "La regla 50/30/20 divide tu ingreso neto en tres categorías:\n\n**50% — Necesidades**\nRenta, comida, transporte, servicios básicos, pagos mínimos de deuda.\n\n**30% — Deseos**\nRestaurantes, entretenimiento, ropa no esencial, suscripciones.\n\n**20% — Ahorro y deuda extra**\nFondo de emergencia, pagos extras a deudas, ahorro para metas.\n\n**Cuando tienes deudas críticas:**\n\nSi tu nivel de endeudamiento es alto, ajusta temporalmente a 60/20/20 o incluso 70/10/20 destinando más al pago acelerado de deudas.\n\n**Tip práctico:**\n\nSepara el 20% el día que recibes tu pago, antes de gastar en cualquier otra cosa. Lo que no ves, no lo gastas."}'
),
(
  'Cómo negociar con tus acreedores',
  'Técnicas probadas para renegociar tasas y condiciones de pago',
  'deudas', 'article', 8, 'intermedio', 15, 5,
  '{"body": "Los acreedores prefieren cobrar algo a no cobrar nada. Esto te da poder de negociación.\n\n**Antes de llamar:**\n\n1. Conoce exactamente tu saldo y tasa actual\n2. Investiga tasas del mercado (comparativo)\n3. Define qué quieres: reducción de tasa, extensión de plazo, quita parcial\n4. Ten una oferta concreta en mente\n\n**En la llamada:**\n\n- Sé directo: \"Quiero mantener mi cuenta al corriente, pero necesito una mejor tasa\"\n- Menciona ofertas de competidores\n- Pide hablar con el departamento de retención\n- Registra nombre, fecha y hora de cada conversación\n\n**Frases que funcionan:**\n\n- \"Estoy considerando transferir mi saldo a [banco X] que me ofrece X%\"\n- \"He sido cliente X años, ¿qué pueden hacer por mí?\"\n- \"Si no hay flexibilidad, tendré que explorar otras opciones\"\n\n**Importante:**\n\nSiempre pide cualquier acuerdo POR ESCRITO antes de aceptarlo."}'
),
(
  'Fondo de emergencia: tu escudo financiero',
  'Por qué el ahorro de emergencia es prioritario incluso cuando tienes deudas',
  'ahorro', 'article', 6, 'basico', 10, 6,
  '{"body": "Sin fondo de emergencia, cualquier imprevisto (enfermedad, reparación, desempleo) te obliga a endeudarte más.\n\n**Meta mínima: $5,000 a $10,000 pesos**\n\nEsta cantidad cubre la mayoría de emergencias comunes y evita que recurras a tarjetas de crédito o préstamos de emergencia con tasas altas.\n\n**Meta ideal: 3 meses de gastos**\n\nUna vez libre de deudas, construye un fondo equivalente a 3-6 meses de tus gastos esenciales.\n\n**¿Cómo construirlo mientras pagas deudas?**\n\n1. Primero construye $5,000-$10,000 en una cuenta separada\n2. Luego aplica el método avalancha/bola de nieve\n3. Después construye el fondo completo de 3 meses\n\n**¿Dónde guardar el fondo?**\n\n- Cuenta de ahorro separada (no tu cuenta principal)\n- CETES o instrumento de liquidez inmediata\n- Nunca en inversiones de riesgo o difícil acceso"}'
);

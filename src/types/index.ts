export type UserRole = 'employee' | 'hr_admin' | 'company_admin'
export type FinancialHealthLevel = 'critico' | 'en_riesgo' | 'estable' | 'saludable'
export type DebtType = 'tarjeta_credito' | 'prestamo_personal' | 'hipoteca' | 'automotriz' | 'nomina' | 'familiar' | 'otro'
export type DebtStatus = 'activa' | 'en_reestructura' | 'saldada'
export type PlanStatus = 'borrador' | 'activo' | 'completado' | 'cancelado'
export type ContentType = 'article' | 'video' | 'quiz' | 'calculator'

export interface Company {
  id: string
  name: string
  slug: string
  logo_url?: string
  primary_color: string
}

export interface Profile {
  id: string
  company_id?: string
  role: UserRole
  full_name?: string
  employee_id?: string
  department?: string
  position?: string
  monthly_income?: number
  onboarding_completed: boolean
  created_at: string
}

export interface FinancialDiagnosis {
  id: string
  user_id: string
  monthly_income: number
  other_income: number
  rent: number
  food: number
  transport: number
  utilities: number
  other_fixed_expenses: number
  total_debt: number
  total_monthly_debt_payments: number
  debt_to_income_ratio: number
  financial_health: FinancialHealthLevel
  health_score: number
  completed_at: string
}

export interface Debt {
  id: string
  user_id: string
  diagnosis_id?: string
  name: string
  debt_type: DebtType
  creditor?: string
  original_amount: number
  current_balance: number
  monthly_payment: number
  interest_rate?: number
  remaining_months?: number
  status: DebtStatus
  created_at: string
}

export interface RestructuringPlan {
  id: string
  user_id: string
  title: string
  status: PlanStatus
  total_debt: number
  target_monthly_payment: number
  estimated_months: number
  strategy: 'avalanche' | 'snowball' | 'consolidacion'
  notes?: string
  created_at: string
  milestones?: PlanMilestone[]
}

export interface PlanMilestone {
  id: string
  plan_id: string
  title: string
  target_date?: string
  completed: boolean
  completed_at?: string
}

export interface EducationModule {
  id: string
  title: string
  description: string
  category: string
  content_type: ContentType
  content: Record<string, unknown>
  duration_minutes: number
  difficulty: 'basico' | 'intermedio' | 'avanzado'
  points: number
  order_index: number
}

export interface ModuleProgress {
  id: string
  user_id: string
  module_id: string
  completed: boolean
  score?: number
  completed_at?: string
}

export interface UserPoints {
  user_id: string
  total_points: number
  level: number
}

export const DEBT_TYPE_LABELS: Record<DebtType, string> = {
  tarjeta_credito: 'Tarjeta de crédito',
  prestamo_personal: 'Préstamo personal',
  hipoteca: 'Hipoteca',
  automotriz: 'Crédito automotriz',
  nomina: 'Préstamo de nómina',
  familiar: 'Deuda familiar',
  otro: 'Otro',
}

export const HEALTH_CONFIG: Record<FinancialHealthLevel, { label: string; color: string; bg: string; description: string }> = {
  saludable: {
    label: 'Saludable',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 border-emerald-200',
    description: 'Menos del 30% de tu ingreso va a deudas. ¡Excelente manejo financiero!',
  },
  estable: {
    label: 'Estable',
    color: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-200',
    description: 'Entre 30% y 40% de tu ingreso va a deudas. Hay oportunidad de mejorar.',
  },
  en_riesgo: {
    label: 'En Riesgo',
    color: 'text-amber-600',
    bg: 'bg-amber-50 border-amber-200',
    description: 'Entre 40% y 50% de tu ingreso va a deudas. Toma acción pronto.',
  },
  critico: {
    label: 'Crítico',
    color: 'text-red-600',
    bg: 'bg-red-50 border-red-200',
    description: 'Más del 50% de tu ingreso va a deudas. Necesitas un plan de reestructuración urgente.',
  },
}

import type { FinancialHealthLevel, Debt } from '@/types'

export function calcHealthScore(debtToIncomeRatio: number): number {
  if (debtToIncomeRatio <= 0.1) return 95
  if (debtToIncomeRatio <= 0.2) return 85
  if (debtToIncomeRatio <= 0.3) return 75
  if (debtToIncomeRatio <= 0.4) return 60
  if (debtToIncomeRatio <= 0.5) return 40
  if (debtToIncomeRatio <= 0.6) return 25
  return 10
}

export function calcHealthLevel(debtToIncomeRatio: number): FinancialHealthLevel {
  if (debtToIncomeRatio < 0.3) return 'saludable'
  if (debtToIncomeRatio < 0.4) return 'estable'
  if (debtToIncomeRatio < 0.5) return 'en_riesgo'
  return 'critico'
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

// Calcula el tiempo y costo de pago con método avalancha
export function calcAvalanche(debts: Debt[], extraPayment: number) {
  const sorted = [...debts]
    .filter(d => d.status === 'activa')
    .sort((a, b) => (b.interest_rate ?? 0) - (a.interest_rate ?? 0))
  return calcPayoffSchedule(sorted, extraPayment)
}

// Calcula el tiempo y costo de pago con método bola de nieve
export function calcSnowball(debts: Debt[], extraPayment: number) {
  const sorted = [...debts]
    .filter(d => d.status === 'activa')
    .sort((a, b) => a.current_balance - b.current_balance)
  return calcPayoffSchedule(sorted, extraPayment)
}

interface PayoffResult {
  months: number
  totalInterestPaid: number
  totalPaid: number
  schedule: { month: number; debt: string; payment: number; remaining: number }[]
}

function calcPayoffSchedule(debts: Debt[], extraPayment: number): PayoffResult {
  const balances = debts.map(d => d.current_balance)
  const rates = debts.map(d => (d.interest_rate ?? 0) / 100 / 12)
  const minPayments = debts.map(d => d.monthly_payment)

  let month = 0
  let totalInterest = 0
  let totalPaid = 0
  const schedule: PayoffResult['schedule'] = []
  let freed = 0

  while (balances.some(b => b > 0) && month < 360) {
    month++
    let extra = extraPayment + freed
    freed = 0

    for (let i = 0; i < balances.length; i++) {
      if (balances[i] <= 0) continue
      const interest = balances[i] * rates[i]
      totalInterest += interest
      balances[i] += interest

      const payment = Math.min(minPayments[i], balances[i])
      balances[i] -= payment
      totalPaid += payment

      if (balances[i] <= 0) {
        freed += minPayments[i]
        balances[i] = 0
        schedule.push({ month, debt: `Deuda ${i + 1}`, payment, remaining: 0 })
      }
    }

    // Apply extra to first active debt
    for (let i = 0; i < balances.length; i++) {
      if (balances[i] <= 0 || extra <= 0) continue
      const applied = Math.min(extra, balances[i])
      balances[i] -= applied
      totalPaid += applied
      extra -= applied
    }
  }

  return { months: month, totalInterestPaid: totalInterest, totalPaid, schedule }
}

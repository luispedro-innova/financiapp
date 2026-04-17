'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Debt } from '@/types'
import { DEBT_TYPE_LABELS } from '@/types'
import { calcAvalanche, calcSnowball, formatCurrency } from '@/lib/utils/finance'
import { Target, TrendingDown, AlertTriangle, Loader2 } from 'lucide-react'

export default function ToolsPage() {
  const [debts, setDebts] = useState<Debt[]>([])
  const [loading, setLoading] = useState(true)
  const [extraPayment, setExtraPayment] = useState(500)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'activa')
        .order('current_balance', { ascending: true })

      setDebts(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const activeDebts = debts.filter(d => d.status === 'activa')
  const snowball = activeDebts.length > 0 ? calcSnowball(activeDebts, extraPayment) : null
  const avalanche = activeDebts.length > 0 ? calcAvalanche(activeDebts, extraPayment) : null

  const totalBalance = activeDebts.reduce((s, d) => s + d.current_balance, 0)
  const totalMonthly = activeDebts.reduce((s, d) => s + d.monthly_payment, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mi Plan de Reestructuración</h1>
        <p className="text-gray-500 text-sm mt-1">Compara estrategias y elige la que mejor se adapte a ti</p>
      </div>

      {activeDebts.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
          <p className="font-medium text-amber-900">Sin deudas registradas</p>
          <p className="text-sm text-amber-700 mt-1">Completa tu diagnóstico financiero para ver tu plan de pago.</p>
          <a href="/dashboard/diagnosis">
            <Button className="mt-4 bg-amber-600 hover:bg-amber-700 text-white">Hacer diagnóstico</Button>
          </a>
        </div>
      ) : (
        <>
          {/* Resumen */}
          <div className="grid grid-cols-3 gap-4">
            <SummaryCard label="Deudas activas" value={`${activeDebts.length}`} />
            <SummaryCard label="Deuda total" value={formatCurrency(totalBalance)} highlight />
            <SummaryCard label="Pago mensual actual" value={formatCurrency(totalMonthly)} />
          </div>

          {/* Pago extra */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Pago extra mensual</CardTitle>
              <CardDescription>¿Cuánto dinero extra podrías destinar cada mes al pago de deudas?</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-xs">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <Input
                    type="number"
                    className="pl-7"
                    value={extraPayment}
                    onChange={e => setExtraPayment(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <p className="text-sm text-gray-500">pesos adicionales/mes</p>
              </div>
            </CardContent>
          </Card>

          {/* Comparativa de estrategias */}
          {snowball && avalanche && (
            <Tabs defaultValue="comparativa">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="comparativa">Comparativa</TabsTrigger>
                <TabsTrigger value="snowball">Bola de Nieve</TabsTrigger>
                <TabsTrigger value="avalanche">Avalancha</TabsTrigger>
              </TabsList>

              <TabsContent value="comparativa" className="space-y-4 mt-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <StrategyCard
                    title="Bola de Nieve"
                    subtitle="Victorias rápidas, alta motivación"
                    months={snowball.months}
                    totalInterest={snowball.totalInterestPaid}
                    totalPaid={snowball.totalPaid}
                    color="blue"
                  />
                  <StrategyCard
                    title="Avalancha"
                    subtitle="Mínimo interés pagado"
                    months={avalanche.months}
                    totalInterest={avalanche.totalInterestPaid}
                    totalPaid={avalanche.totalPaid}
                    color="emerald"
                    recommended
                  />
                </div>
                {avalanche.totalInterestPaid < snowball.totalInterestPaid && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm">
                    <span className="font-medium text-emerald-800">Con la estrategia Avalancha ahorrarías </span>
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(snowball.totalInterestPaid - avalanche.totalInterestPaid)}
                    </span>
                    <span className="text-emerald-800"> en intereses respecto a la Bola de Nieve.</span>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="snowball" className="mt-4">
                <DebtList
                  debts={[...activeDebts].sort((a, b) => a.current_balance - b.current_balance)}
                  strategy="snowball"
                  months={snowball.months}
                  extraPayment={extraPayment}
                />
              </TabsContent>

              <TabsContent value="avalanche" className="mt-4">
                <DebtList
                  debts={[...activeDebts].sort((a, b) => (b.interest_rate ?? 0) - (a.interest_rate ?? 0))}
                  strategy="avalanche"
                  months={avalanche.months}
                  extraPayment={extraPayment}
                />
              </TabsContent>
            </Tabs>
          )}
        </>
      )}
    </div>
  )
}

function SummaryCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`text-xl font-bold mt-1 ${highlight ? 'text-red-600' : 'text-gray-900'}`}>{value}</p>
      </CardContent>
    </Card>
  )
}

function StrategyCard({ title, subtitle, months, totalInterest, totalPaid, color, recommended }: {
  title: string
  subtitle: string
  months: number
  totalInterest: number
  totalPaid: number
  color: 'blue' | 'emerald'
  recommended?: boolean
}) {
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  const timeStr = years > 0 ? `${years} años ${remainingMonths > 0 ? `y ${remainingMonths} meses` : ''}` : `${months} meses`

  return (
    <div className={`relative border-2 rounded-xl p-5 ${color === 'emerald' ? 'border-emerald-200 bg-emerald-50' : 'border-blue-200 bg-blue-50'}`}>
      {recommended && (
        <Badge className="absolute -top-3 left-4 bg-emerald-600 text-white text-xs">Recomendado</Badge>
      )}
      <div className="flex items-center gap-2 mb-4">
        {color === 'emerald'
          ? <TrendingDown className="w-5 h-5 text-emerald-600" />
          : <Target className="w-5 h-5 text-blue-600" />
        }
        <div>
          <p className="font-bold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Tiempo libre de deudas</span>
          <span className="font-semibold">{timeStr}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total en intereses</span>
          <span className="font-semibold text-red-600">{formatCurrency(totalInterest)}</span>
        </div>
        <div className="flex justify-between text-sm border-t pt-2">
          <span className="text-gray-700 font-medium">Total pagado</span>
          <span className="font-bold text-gray-900">{formatCurrency(totalPaid)}</span>
        </div>
      </div>
    </div>
  )
}

function DebtList({ debts, strategy, months, extraPayment }: {
  debts: Debt[]
  strategy: 'snowball' | 'avalanche'
  months: number
  extraPayment: number
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          Orden de ataque — {strategy === 'snowball' ? 'Bola de Nieve' : 'Avalancha'}
        </CardTitle>
        <CardDescription>
          {strategy === 'snowball'
            ? 'Ordenado por saldo (menor a mayor)'
            : 'Ordenado por tasa de interés (mayor a menor)'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {debts.map((debt, i) => (
            <div key={debt.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="w-7 h-7 bg-emerald-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                {i + 1}
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm text-gray-900">{debt.name}</p>
                <p className="text-xs text-gray-500">{DEBT_TYPE_LABELS[debt.debt_type]} · {debt.creditor ?? ''}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm">{formatCurrency(debt.current_balance)}</p>
                {debt.interest_rate && (
                  <p className="text-xs text-gray-500">{debt.interest_rate}% anual</p>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-emerald-50 rounded-lg text-sm">
          <p className="text-emerald-800">
            Con {formatCurrency(extraPayment)} extra al mes, quedarás libre de deudas en{' '}
            <strong>{Math.floor(months / 12) > 0 ? `${Math.floor(months / 12)} años y ${months % 12} meses` : `${months} meses`}</strong>.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

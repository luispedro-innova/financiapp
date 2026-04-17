'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { HEALTH_CONFIG, DEBT_TYPE_LABELS, type Debt, type DebtType } from '@/types'
import { calcHealthLevel, calcHealthScore, formatCurrency } from '@/lib/utils/finance'
import { Plus, Trash2, ChevronRight, ChevronLeft, CheckCircle, Loader2 } from 'lucide-react'

type Step = 'ingresos' | 'gastos' | 'deudas' | 'resultado'

interface FormData {
  monthly_income: number
  other_income: number
  rent: number
  food: number
  transport: number
  utilities: number
  other_fixed_expenses: number
}

const EMPTY_FORM: FormData = {
  monthly_income: 0,
  other_income: 0,
  rent: 0,
  food: 0,
  transport: 0,
  utilities: 0,
  other_fixed_expenses: 0,
}

interface DebtForm {
  name: string
  debt_type: DebtType
  creditor: string
  current_balance: number
  monthly_payment: number
  interest_rate: number
}

const EMPTY_DEBT: DebtForm = {
  name: '',
  debt_type: 'tarjeta_credito',
  creditor: '',
  current_balance: 0,
  monthly_payment: 0,
  interest_rate: 0,
}

export default function DiagnosisPage() {
  const [step, setStep] = useState<Step>('ingresos')
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [debts, setDebts] = useState<DebtForm[]>([{ ...EMPTY_DEBT }])
  const [saving, setSaving] = useState(false)
  const [savedDiagnosis, setSavedDiagnosis] = useState<{ health: string; score: number; ratio: number } | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  const steps: Step[] = ['ingresos', 'gastos', 'deudas', 'resultado']
  const stepIndex = steps.indexOf(step)

  function updateForm(field: keyof FormData, value: string) {
    setForm(f => ({ ...f, [field]: parseFloat(value) || 0 }))
  }

  function updateDebt(index: number, field: keyof DebtForm, value: string | number) {
    setDebts(prev => prev.map((d, i) => i === index ? { ...d, [field]: field === 'name' || field === 'creditor' || field === 'debt_type' ? value : parseFloat(value as string) || 0 } : d))
  }

  function addDebt() {
    setDebts(prev => [...prev, { ...EMPTY_DEBT }])
  }

  function removeDebt(index: number) {
    setDebts(prev => prev.filter((_, i) => i !== index))
  }

  const totalIncome = form.monthly_income + form.other_income
  const totalMonthlyDebtPayments = debts.reduce((s, d) => s + d.monthly_payment, 0)
  const totalDebt = debts.reduce((s, d) => s + d.current_balance, 0)
  const dti = totalIncome > 0 ? totalMonthlyDebtPayments / totalIncome : 0
  const healthLevel = calcHealthLevel(dti)
  const healthScore = calcHealthScore(dti)
  const healthConfig = HEALTH_CONFIG[healthLevel]

  async function handleSave() {
    if (!userId) return
    setSaving(true)
    const supabase = createClient()

    const { data: diagData } = await supabase.from('financial_diagnoses').insert({
      user_id: userId,
      monthly_income: form.monthly_income,
      other_income: form.other_income,
      rent: form.rent,
      food: form.food,
      transport: form.transport,
      utilities: form.utilities,
      other_fixed_expenses: form.other_fixed_expenses,
      total_debt: totalDebt,
      total_monthly_debt_payments: totalMonthlyDebtPayments,
      debt_to_income_ratio: dti,
      financial_health: healthLevel,
      health_score: healthScore,
    }).select().single()

    if (diagData) {
      const debtRows = debts
        .filter(d => d.current_balance > 0)
        .map(d => ({
          user_id: userId,
          diagnosis_id: diagData.id,
          name: d.name || 'Deuda sin nombre',
          debt_type: d.debt_type,
          creditor: d.creditor || null,
          original_amount: d.current_balance,
          current_balance: d.current_balance,
          monthly_payment: d.monthly_payment,
          interest_rate: d.interest_rate || null,
          status: 'activa' as const,
        }))

      if (debtRows.length > 0) {
        await supabase.from('debts').insert(debtRows)
      }

      await supabase.from('profiles').update({ monthly_income: form.monthly_income }).eq('id', userId)
    }

    setSavedDiagnosis({ health: healthLevel, score: healthScore, ratio: dti })
    setStep('resultado')
    setSaving(false)
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Diagnóstico financiero</h1>
        <p className="text-gray-500 text-sm mt-1">Completa los 3 pasos para obtener tu semáforo de salud financiera</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2">
        {['Ingresos', 'Gastos', 'Deudas'].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
              i < stepIndex ? 'bg-emerald-500 text-white' :
              i === stepIndex && step !== 'resultado' ? 'bg-emerald-600 text-white' :
              'bg-gray-200 text-gray-500'
            }`}>
              {i < stepIndex ? <CheckCircle className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-sm ${i === stepIndex && step !== 'resultado' ? 'font-medium text-gray-900' : 'text-gray-400'}`}>{s}</span>
            {i < 2 && <ChevronRight className="w-4 h-4 text-gray-300" />}
          </div>
        ))}
      </div>

      {/* Step: Ingresos */}
      {step === 'ingresos' && (
        <Card>
          <CardHeader>
            <CardTitle>Tus ingresos mensuales</CardTitle>
            <CardDescription>Ingresa lo que recibes cada mes (neto, después de impuestos)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CurrencyField label="Salario mensual neto *" value={form.monthly_income} onChange={v => updateForm('monthly_income', v)} />
            <CurrencyField label="Otros ingresos (freelance, rentas, etc.)" value={form.other_income} onChange={v => updateForm('other_income', v)} />
            <div className="bg-emerald-50 rounded-lg p-3 text-sm">
              <span className="text-gray-600">Ingreso total: </span>
              <span className="font-bold text-emerald-700">{formatCurrency(totalIncome)}</span>
            </div>
            <Button onClick={() => setStep('gastos')} disabled={form.monthly_income <= 0} className="w-full bg-emerald-600 hover:bg-emerald-700">
              Continuar <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Step: Gastos */}
      {step === 'gastos' && (
        <Card>
          <CardHeader>
            <CardTitle>Gastos fijos mensuales</CardTitle>
            <CardDescription>Gastos recurrentes sin incluir pagos de deudas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CurrencyField label="Renta / Hipoteca" value={form.rent} onChange={v => updateForm('rent', v)} />
            <CurrencyField label="Alimentación" value={form.food} onChange={v => updateForm('food', v)} />
            <CurrencyField label="Transporte" value={form.transport} onChange={v => updateForm('transport', v)} />
            <CurrencyField label="Servicios (luz, agua, internet)" value={form.utilities} onChange={v => updateForm('utilities', v)} />
            <CurrencyField label="Otros gastos fijos" value={form.other_fixed_expenses} onChange={v => updateForm('other_fixed_expenses', v)} />
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <span className="text-gray-600">Total gastos fijos: </span>
              <span className="font-bold text-gray-900">
                {formatCurrency(form.rent + form.food + form.transport + form.utilities + form.other_fixed_expenses)}
              </span>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep('ingresos')} className="flex-1">
                <ChevronLeft className="w-4 h-4 mr-1" /> Atrás
              </Button>
              <Button onClick={() => setStep('deudas')} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                Continuar <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Deudas */}
      {step === 'deudas' && (
        <Card>
          <CardHeader>
            <CardTitle>Tus deudas actuales</CardTitle>
            <CardDescription>Registra cada deuda para calcular tu nivel de endeudamiento</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {debts.map((debt, i) => (
              <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm text-gray-700">Deuda {i + 1}</p>
                  {debts.length > 1 && (
                    <button onClick={() => removeDebt(i)} className="text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Nombre de la deuda</Label>
                    <Input placeholder="ej. Tarjeta Banamex" value={debt.name} onChange={e => updateDebt(i, 'name', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Tipo</Label>
                    <Select value={debt.debt_type} onValueChange={v => updateDebt(i, 'debt_type', v as DebtType)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(DEBT_TYPE_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Acreedor</Label>
                    <Input placeholder="ej. BBVA" value={debt.creditor} onChange={e => updateDebt(i, 'creditor', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Saldo actual *</Label>
                    <Input type="number" placeholder="0" value={debt.current_balance || ''} onChange={e => updateDebt(i, 'current_balance', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Pago mensual *</Label>
                    <Input type="number" placeholder="0" value={debt.monthly_payment || ''} onChange={e => updateDebt(i, 'monthly_payment', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Tasa anual (%)</Label>
                    <Input type="number" placeholder="ej. 36" value={debt.interest_rate || ''} onChange={e => updateDebt(i, 'interest_rate', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}

            <Button variant="outline" onClick={addDebt} className="w-full text-emerald-600 border-emerald-200 hover:bg-emerald-50">
              <Plus className="w-4 h-4 mr-1" /> Agregar otra deuda
            </Button>

            <div className="bg-gray-50 rounded-lg p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Total deuda:</span>
                <span className="font-bold">{formatCurrency(totalDebt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Pago mensual total:</span>
                <span className="font-bold">{formatCurrency(totalMonthlyDebtPayments)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">% de tu ingreso:</span>
                <span className={`font-bold ${dti > 0.5 ? 'text-red-600' : dti > 0.3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {(dti * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep('gastos')} className="flex-1">
                <ChevronLeft className="w-4 h-4 mr-1" /> Atrás
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Ver resultados
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resultado */}
      {step === 'resultado' && savedDiagnosis && (
        <div className="space-y-4">
          <Card className={`border-2 ${HEALTH_CONFIG[savedDiagnosis.health as keyof typeof HEALTH_CONFIG].bg}`}>
            <CardContent className="pt-6 text-center">
              <p className="text-sm text-gray-500 mb-2">Tu salud financiera</p>
              <p className={`text-4xl font-bold mb-2 ${HEALTH_CONFIG[savedDiagnosis.health as keyof typeof HEALTH_CONFIG].color}`}>
                {HEALTH_CONFIG[savedDiagnosis.health as keyof typeof HEALTH_CONFIG].label}
              </p>
              <Badge variant="outline" className="mb-4">Score: {savedDiagnosis.score}/100</Badge>
              <Progress value={savedDiagnosis.score} className="h-3 mb-4" />
              <p className="text-sm text-gray-600 max-w-sm mx-auto">
                {HEALTH_CONFIG[savedDiagnosis.health as keyof typeof HEALTH_CONFIG].description}
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500">Deuda total</p>
                <p className="text-xl font-bold text-gray-900">{formatCurrency(totalDebt)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-gray-500">Compromiso de ingreso</p>
                <p className="text-xl font-bold text-gray-900">{(savedDiagnosis.ratio * 100).toFixed(1)}%</p>
              </CardContent>
            </Card>
          </div>

          <a href="/dashboard/tools">
            <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
              Ver mi plan de reestructuración →
            </Button>
          </a>
        </div>
      )}
    </div>
  )
}

function CurrencyField({ label, value, onChange }: { label: string; value: number; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}</Label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
        <Input
          type="number"
          className="pl-7"
          placeholder="0"
          value={value || ''}
          onChange={e => onChange(e.target.value)}
        />
      </div>
    </div>
  )
}

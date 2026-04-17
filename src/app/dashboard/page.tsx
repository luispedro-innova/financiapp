import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { HEALTH_CONFIG } from '@/types'
import { formatCurrency } from '@/lib/utils/finance'
import { TrendingDown, BookOpen, Target, ArrowRight, AlertTriangle, CheckCircle } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: diagnosis }, { data: debts }, { data: progress }, { data: modules }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('financial_diagnoses').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).single(),
      supabase.from('debts').select('*').eq('user_id', user.id).eq('status', 'activa'),
      supabase.from('module_progress').select('*').eq('user_id', user.id).eq('completed', true),
      supabase.from('education_modules').select('id').eq('published', true),
    ])

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Colaborador'
  const completedModules = progress?.length ?? 0
  const totalModules = modules?.length ?? 0
  const educationProgress = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0
  const totalDebt = debts?.reduce((s, d) => s + d.current_balance, 0) ?? 0
  const healthConfig = diagnosis ? HEALTH_CONFIG[diagnosis.financial_health as keyof typeof HEALTH_CONFIG] : null

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Hola, {firstName}</h1>
        <p className="text-gray-500 mt-1">Tu resumen de bienestar financiero</p>
      </div>

      {/* Alert si no hay diagnóstico */}
      {!diagnosis && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-amber-900">Completa tu diagnóstico financiero</p>
            <p className="text-sm text-amber-700 mt-0.5">
              Para activar tu plan personalizado necesitamos conocer tu situación financiera actual.
            </p>
            <Link href="/dashboard/diagnosis">
              <Button size="sm" className="mt-3 bg-amber-600 hover:bg-amber-700 text-white">
                Hacer diagnóstico
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Semáforo financiero */}
      {diagnosis && healthConfig && (
        <Card className={`border-2 ${healthConfig.bg}`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Tu salud financiera</p>
                <div className="flex items-center gap-3">
                  <span className={`text-3xl font-bold ${healthConfig.color}`}>{healthConfig.label}</span>
                  <Badge variant="outline" className={healthConfig.color}>
                    Score: {diagnosis.health_score}/100
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 mt-2 max-w-md">{healthConfig.description}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Deuda total activa</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalDebt)}</p>
                <p className="text-sm text-gray-500 mt-1">
                  {(diagnosis.debt_to_income_ratio * 100).toFixed(0)}% de tu ingreso
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <ActionCard
          href="/dashboard/diagnosis"
          icon={<TrendingDown className="w-5 h-5 text-emerald-600" />}
          title={diagnosis ? 'Actualizar diagnóstico' : 'Hacer diagnóstico'}
          description={diagnosis ? `Última vez: ${new Date(diagnosis.completed_at).toLocaleDateString('es-MX')}` : 'Conoce tu situación real'}
          done={!!diagnosis}
        />
        <ActionCard
          href="/dashboard/tools"
          icon={<Target className="w-5 h-5 text-emerald-600" />}
          title="Mi plan de pago"
          description={totalDebt > 0 ? `${formatCurrency(totalDebt)} pendiente` : 'Sin deudas registradas'}
          done={false}
        />
        <ActionCard
          href="/dashboard/education"
          icon={<BookOpen className="w-5 h-5 text-emerald-600" />}
          title="Educación financiera"
          description={`${completedModules}/${totalModules} módulos completados`}
          done={false}
          progress={educationProgress}
        />
      </div>

      {/* Deudas recientes */}
      {debts && debts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Deudas activas</CardTitle>
              <Link href="/dashboard/tools">
                <Button variant="ghost" size="sm" className="text-emerald-600 text-xs">
                  Ver plan <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {debts.slice(0, 4).map(debt => (
                <div key={debt.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{debt.name}</p>
                    <p className="text-xs text-gray-400">{debt.creditor ?? 'Sin acreedor'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm text-gray-900">{formatCurrency(debt.current_balance)}</p>
                    <p className="text-xs text-gray-400">{formatCurrency(debt.monthly_payment)}/mes</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function ActionCard({ href, icon, title, description, done, progress }: {
  href: string
  icon: React.ReactNode
  title: string
  description: string
  done: boolean
  progress?: number
}) {
  return (
    <Link href={href}>
      <div className="bg-white rounded-xl p-4 border border-gray-100 hover:border-emerald-200 hover:shadow-sm transition-all group">
        <div className="flex items-start justify-between mb-3">
          <div className="w-9 h-9 bg-emerald-50 rounded-lg flex items-center justify-center">
            {icon}
          </div>
          {done && <CheckCircle className="w-4 h-4 text-emerald-500" />}
        </div>
        <p className="font-semibold text-sm text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
        {progress !== undefined && (
          <div className="mt-3">
            <Progress value={progress} className="h-1.5" />
            <p className="text-xs text-gray-400 mt-1">{progress}% completado</p>
          </div>
        )}
      </div>
    </Link>
  )
}

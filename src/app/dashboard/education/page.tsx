import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { BookOpen, Clock, CheckCircle, Star } from 'lucide-react'

const CATEGORY_LABELS: Record<string, string> = {
  presupuesto: 'Presupuesto',
  deudas: 'Deudas',
  ahorro: 'Ahorro',
  credito: 'Crédito',
  inversion: 'Inversión',
}

const DIFFICULTY_COLORS = {
  basico: 'bg-emerald-100 text-emerald-700',
  intermedio: 'bg-blue-100 text-blue-700',
  avanzado: 'bg-purple-100 text-purple-700',
}

export default async function EducationPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: modules }, { data: progress }] = await Promise.all([
    supabase.from('education_modules').select('*').eq('published', true).order('order_index'),
    supabase.from('module_progress').select('*').eq('user_id', user.id),
  ])

  const completedIds = new Set(progress?.filter(p => p.completed).map(p => p.module_id) ?? [])
  const totalModules = modules?.length ?? 0
  const completedCount = completedIds.size
  const overallProgress = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  const byCategory = (modules ?? []).reduce<Record<string, typeof modules>>((acc, m) => {
    if (!m) return acc
    if (!acc[m.category]) acc[m.category] = []
    acc[m.category]!.push(m)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Educación Financiera</h1>
        <p className="text-gray-500 text-sm mt-1">Aprende a manejar tus finanzas con módulos cortos y prácticos</p>
      </div>

      {/* Progreso general */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="font-semibold text-gray-900">Tu progreso</p>
              <p className="text-sm text-gray-500">{completedCount} de {totalModules} módulos completados</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-emerald-600">{overallProgress}%</p>
            </div>
          </div>
          <Progress value={overallProgress} className="h-2" />
        </CardContent>
      </Card>

      {/* Módulos por categoría */}
      {Object.entries(byCategory).map(([category, catModules]) => (
        <div key={category}>
          <h2 className="text-base font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            {CATEGORY_LABELS[category] ?? category}
          </h2>
          <div className="space-y-3">
            {catModules?.map(module => {
              if (!module) return null
              const done = completedIds.has(module.id)
              return (
                <Link key={module.id} href={`/dashboard/education/${module.id}`}>
                  <Card className={`hover:shadow-sm transition-all hover:border-emerald-200 ${done ? 'border-emerald-100 bg-emerald-50/30' : ''}`}>
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${done ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                          {done
                            ? <CheckCircle className="w-5 h-5 text-emerald-600" />
                            : <BookOpen className="w-5 h-5 text-gray-400" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`font-medium text-sm ${done ? 'text-emerald-800' : 'text-gray-900'}`}>
                              {module.title}
                            </p>
                            <div className="flex items-center gap-1 shrink-0">
                              <Star className="w-3 h-3 text-amber-400" />
                              <span className="text-xs text-gray-500">{module.points}pts</span>
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{module.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="secondary" className={`text-xs px-2 py-0 ${DIFFICULTY_COLORS[module.difficulty as keyof typeof DIFFICULTY_COLORS]}`}>
                              {module.difficulty}
                            </Badge>
                            <span className="flex items-center gap-1 text-xs text-gray-400">
                              <Clock className="w-3 h-3" />
                              {module.duration_minutes} min
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

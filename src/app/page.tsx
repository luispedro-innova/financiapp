import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { TrendingDown, BookOpen, Target, Shield } from 'lucide-react'

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <div className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <Shield className="w-4 h-4" />
          Plataforma de Bienestar Financiero
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Toma el control de<br />
          <span className="text-emerald-600">tus finanzas personales</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
          Diagnóstico financiero, herramientas de reestructuración de deudas y
          educación personalizada para que alcances la libertad financiera.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/auth/register">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8">
              Empieza ahora
            </Button>
          </Link>
          <Link href="/auth/login">
            <Button size="lg" variant="outline" className="px-8">
              Iniciar sesión
            </Button>
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard
            icon={<TrendingDown className="w-7 h-7 text-emerald-600" />}
            title="Diagnóstico financiero"
            description="Conoce tu semáforo de salud financiera en minutos. Identifica qué tan comprometido está tu ingreso con deudas."
          />
          <FeatureCard
            icon={<Target className="w-7 h-7 text-emerald-600" />}
            title="Plan de reestructuración"
            description="Simulador de estrategias Bola de Nieve y Avalancha. Descubre cuánto puedes ahorrar en intereses."
          />
          <FeatureCard
            icon={<BookOpen className="w-7 h-7 text-emerald-600" />}
            title="Educación financiera"
            description="Módulos cortos y prácticos sobre presupuesto, negociación con acreedores y manejo del crédito."
          />
        </div>
      </div>
    </main>
  )
}

function FeatureCard({ icon, title, description }: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  )
}

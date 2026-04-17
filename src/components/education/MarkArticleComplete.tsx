'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { CheckCircle, Star, Loader2 } from 'lucide-react'

export default function MarkArticleComplete({
  moduleId,
  userId,
  points,
  alreadyCompleted,
}: {
  moduleId: string
  userId: string
  points: number
  alreadyCompleted: boolean
}) {
  const router = useRouter()
  const [done, setDone] = useState(alreadyCompleted)
  const [loading, setLoading] = useState(false)

  async function markComplete() {
    if (done) return
    setLoading(true)
    const supabase = createClient()

    await supabase.from('module_progress').upsert({
      user_id: userId,
      module_id: moduleId,
      completed: true,
      completed_at: new Date().toISOString(),
    })

    const { data: current } = await supabase
      .from('user_points')
      .select('total_points')
      .eq('user_id', userId)
      .single()

    const newTotal = (current?.total_points ?? 0) + points
    const newLevel = Math.floor(newTotal / 100) + 1

    await supabase.from('user_points').upsert({
      user_id: userId,
      total_points: newTotal,
      level: newLevel,
    })

    setDone(true)
    setLoading(false)
    router.refresh()
  }

  return (
    <div className={`rounded-xl p-5 border-2 text-center ${done ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-200'}`}>
      {done ? (
        <div className="space-y-2">
          <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
          <p className="font-semibold text-emerald-800">Módulo completado</p>
          <div className="flex items-center justify-center gap-1 text-sm text-amber-600">
            <Star className="w-4 h-4" />
            <span>+{points} puntos obtenidos</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-600">¿Terminaste de leer este módulo?</p>
          <Button onClick={markComplete} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
            Marcar como completado · +{points} pts
          </Button>
        </div>
      )}
    </div>
  )
}

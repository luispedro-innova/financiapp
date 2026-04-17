'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { Profile } from '@/types'
import { Star, Trophy, Loader2, CheckCircle } from 'lucide-react'

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [points, setPoints] = useState({ total: 0, level: 1 })
  const [completedModules, setCompletedModules] = useState(0)
  const [form, setForm] = useState({ full_name: '', department: '', position: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)

      const [{ data: p }, { data: pts }, { data: prog }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('user_points').select('*').eq('user_id', user.id).single(),
        supabase.from('module_progress').select('id').eq('user_id', user.id).eq('completed', true),
      ])

      if (p) {
        setProfile(p)
        setForm({ full_name: p.full_name ?? '', department: p.department ?? '', position: p.position ?? '' })
      }
      if (pts) setPoints({ total: pts.total_points, level: pts.level })
      setCompletedModules(prog?.length ?? 0)
    }
    load()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) return
    setSaving(true)

    const supabase = createClient()
    await supabase.from('profiles').update({
      full_name: form.full_name,
      department: form.department,
      position: form.position,
    }).eq('id', userId)

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const nextLevelPoints = points.level * 100
  const progressToNext = Math.min((points.total % 100), 100)

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
        <p className="text-gray-500 text-sm mt-1">Tu información y progreso en la plataforma</p>
      </div>

      {/* Gamificación */}
      <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
        <CardContent className="pt-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-bold text-gray-900">Nivel {points.level}</p>
                <p className="text-sm text-gray-500">{points.total} puntos totales</p>
              </div>
            </div>
            <Badge className="bg-emerald-600 text-white">
              <Star className="w-3 h-3 mr-1" />
              {completedModules} módulos
            </Badge>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Progreso al nivel {points.level + 1}</span>
              <span>{progressToNext}/100 pts</span>
            </div>
            <Progress value={progressToNext} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Datos personales */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Información personal</CardTitle>
          <CardDescription>Estos datos son privados y solo los verás tú</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {saved && (
              <Alert className="border-emerald-200 bg-emerald-50">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <AlertDescription className="text-emerald-700">Perfil actualizado correctamente</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label>Nombre completo</Label>
              <Input
                value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                placeholder="Tu nombre"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Departamento</Label>
              <Input
                value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                placeholder="ej. Producción, Operaciones"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Puesto</Label>
              <Input
                value={form.position}
                onChange={e => setForm(f => ({ ...f, position: e.target.value }))}
                placeholder="ej. Operador, Técnico"
              />
            </div>
            <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Guardar cambios
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, Clock, Star } from 'lucide-react'
import MarkArticleComplete from '@/components/education/MarkArticleComplete'

const DIFFICULTY_COLORS = {
  basico: 'bg-emerald-100 text-emerald-700',
  intermedio: 'bg-blue-100 text-blue-700',
  avanzado: 'bg-purple-100 text-purple-700',
}

export default async function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: module } = await supabase
    .from('education_modules')
    .select('*')
    .eq('id', id)
    .eq('published', true)
    .single()

  if (!module) notFound()

  const { data: progress } = await supabase
    .from('module_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('module_id', id)
    .single()

  const content = module.content as { body?: string }
  const body = content?.body ?? ''

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/dashboard/education" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
        <ChevronLeft className="w-4 h-4" /> Volver a Educación
      </Link>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="secondary" className={DIFFICULTY_COLORS[module.difficulty as keyof typeof DIFFICULTY_COLORS]}>
            {module.difficulty}
          </Badge>
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Clock className="w-3 h-3" /> {module.duration_minutes} min
          </span>
          <span className="flex items-center gap-1 text-xs text-amber-500">
            <Star className="w-3 h-3" /> {module.points} puntos
          </span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{module.title}</h1>
        <p className="text-gray-500 text-sm mt-1">{module.description}</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ArticleBody body={body} />
        </CardContent>
      </Card>

      <MarkArticleComplete
        moduleId={id}
        userId={user.id}
        points={module.points}
        alreadyCompleted={progress?.completed ?? false}
      />
    </div>
  )
}

function ArticleBody({ body }: { body: string }) {
  const paragraphs = body.split('\n\n').filter(Boolean)

  return (
    <div className="prose prose-sm max-w-none space-y-4">
      {paragraphs.map((paragraph, i) => {
        if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
          return <h3 key={i} className="font-semibold text-gray-900 text-base">{paragraph.replace(/\*\*/g, '')}</h3>
        }
        const processed = paragraph
          .split(/(\*\*[^*]+\*\*)/g)
          .map((part, j) =>
            part.startsWith('**') && part.endsWith('**')
              ? <strong key={j}>{part.slice(2, -2)}</strong>
              : part
          )
        if (paragraph.startsWith('- ') || paragraph.includes('\n- ')) {
          const items = paragraph.split('\n').filter(l => l.startsWith('- '))
          return (
            <ul key={i} className="list-disc list-inside space-y-1">
              {items.map((item, j) => <li key={j} className="text-gray-700 text-sm">{item.slice(2)}</li>)}
            </ul>
          )
        }
        if (paragraph.includes('|')) {
          const rows = paragraph.split('\n').filter(l => l.includes('|') && !l.match(/^[\s|-]+$/))
          return (
            <div key={i} className="overflow-x-auto">
              <table className="text-xs w-full border-collapse">
                {rows.map((row, ri) => (
                  <tr key={ri} className={ri === 0 ? 'bg-gray-100 font-semibold' : 'border-b border-gray-100'}>
                    {row.split('|').filter(Boolean).map((cell, ci) => (
                      <td key={ci} className="px-3 py-1.5 text-gray-700">{cell.trim()}</td>
                    ))}
                  </tr>
                ))}
              </table>
            </div>
          )
        }
        return <p key={i} className="text-gray-700 text-sm leading-relaxed">{processed}</p>
      })}
    </div>
  )
}

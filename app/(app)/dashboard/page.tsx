import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const LANGUAGES = [
  { id: 'portuguese', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', color: 'bg-green-50 border-green-200 hover:bg-green-100' },
  { id: 'mandarin', name: 'Mandarin', nativeName: '普通话', flag: '🇨🇳', color: 'bg-red-50 border-red-200 hover:bg-red-100' },
]

export default async function DashboardPage() {
  const supabase = await createClient()

  // Get progress summary per language
  const progressData: Record<string, { completed: number; total: number }> = {}

  for (const lang of LANGUAGES) {
    const { data: levels } = await supabase
      .from('levels')
      .select('id')
      .eq('language_id', lang.id)

    if (!levels || levels.length === 0) {
      progressData[lang.id] = { completed: 0, total: 0 }
      continue
    }

    const levelIds = levels.map(l => l.id)

    const { data: lessons } = await supabase
      .from('lessons')
      .select('id')
      .in('level_id', levelIds)

    const { data: { user } } = await supabase.auth.getUser()

    const { data: progress } = await supabase
      .from('user_progress')
      .select('lesson_id')
      .eq('user_id', user!.id)
      .eq('completed', true)

    const totalLessons = lessons?.length ?? 0
    const completedLessons = progress?.length ?? 0

    progressData[lang.id] = { completed: completedLessons, total: totalLessons }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-stone-900 mb-1">Your languages</h1>
      <p className="text-stone-500 text-sm mb-8">Choose a language to continue learning</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {LANGUAGES.map(lang => {
          const { completed, total } = progressData[lang.id]
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0
          return (
            <Link
              key={lang.id}
              href={`/learn/${lang.id}`}
              className={`border rounded-xl p-6 transition-colors ${lang.color}`}
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">{lang.flag}</span>
                <div>
                  <div className="font-semibold text-stone-900">{lang.name}</div>
                  <div className="text-stone-500 text-sm">{lang.nativeName}</div>
                </div>
              </div>
              {total > 0 ? (
                <>
                  <div className="h-1.5 bg-stone-200 rounded-full mb-2">
                    <div
                      className="h-1.5 bg-stone-700 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-stone-500">{completed} / {total} lessons complete</p>
                </>
              ) : (
                <p className="text-xs text-stone-400 italic">Curriculum not yet generated — run the setup script</p>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

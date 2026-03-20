import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { LanguageId } from '@/lib/types'

const LANGUAGE_META: Record<string, { name: string; flag: string }> = {
  portuguese: { name: 'Portuguese', flag: '🇵🇹' },
  mandarin: { name: 'Mandarin', flag: '🇨🇳' },
}

export default async function SkillTreePage({
  params,
}: {
  params: Promise<{ language: string }>
}) {
  const { language } = await params

  if (!['portuguese', 'mandarin'].includes(language)) notFound()

  const languageId = language as LanguageId
  const meta = LANGUAGE_META[language]
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: levels } = await supabase
    .from('levels')
    .select('id, position, title, description')
    .eq('language_id', languageId)
    .order('position')

  if (!levels) notFound()

  // Get all lessons for these levels
  const levelIds = levels.map(l => l.id)
  const { data: lessons } = await supabase
    .from('lessons')
    .select('id, level_id, position')
    .in('level_id', levelIds)

  // Get user progress
  const { data: progress } = await supabase
    .from('user_progress')
    .select('lesson_id, completed')
    .eq('user_id', user!.id)

  const completedSet = new Set(
    (progress ?? []).filter(p => p.completed).map(p => p.lesson_id)
  )

  // Build per-level stats
  const lessonsByLevel: Record<string, string[]> = {}
  for (const lesson of lessons ?? []) {
    if (!lessonsByLevel[lesson.level_id]) lessonsByLevel[lesson.level_id] = []
    lessonsByLevel[lesson.level_id].push(lesson.id)
  }

  // Determine which levels are unlocked (previous level fully complete, or first)
  function isLevelUnlocked(index: number): boolean {
    if (index === 0) return true
    const prevLevel = levels![index - 1]
    const prevLessons = lessonsByLevel[prevLevel.id] ?? []
    return prevLessons.length > 0 && prevLessons.every(id => completedSet.has(id))
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <span className="text-3xl">{meta.flag}</span>
        <h1 className="text-2xl font-semibold text-stone-900">{meta.name}</h1>
      </div>
      <p className="text-stone-500 text-sm mb-8">Complete each level to unlock the next</p>

      <div className="space-y-3">
        {levels.map((level, i) => {
          const levelLessons = lessonsByLevel[level.id] ?? []
          const completedCount = levelLessons.filter(id => completedSet.has(id)).length
          const total = levelLessons.length
          const isComplete = total > 0 && completedCount === total
          const unlocked = isLevelUnlocked(i)
          const inProgress = unlocked && completedCount > 0 && !isComplete

          return (
            <div key={level.id}>
              {unlocked ? (
                <Link
                  href={`/learn/${language}/${level.id}`}
                  className={`block border rounded-xl p-5 transition-colors ${
                    isComplete
                      ? 'bg-stone-900 border-stone-900 text-white'
                      : 'bg-white border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <LevelRow
                    level={level}
                    completedCount={completedCount}
                    total={total}
                    isComplete={isComplete}
                    inProgress={inProgress}
                    unlocked={true}
                  />
                </Link>
              ) : (
                <div className="border rounded-xl p-5 bg-stone-50 border-stone-100 opacity-50 cursor-not-allowed">
                  <LevelRow
                    level={level}
                    completedCount={completedCount}
                    total={total}
                    isComplete={isComplete}
                    inProgress={inProgress}
                    unlocked={false}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function LevelRow({
  level,
  completedCount,
  total,
  isComplete,
  inProgress,
  unlocked,
}: {
  level: { position: number; title: string; description: string }
  completedCount: number
  total: number
  isComplete: boolean
  inProgress: boolean
  unlocked: boolean
}) {
  return (
    <div className="flex items-start gap-4">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 mt-0.5 ${
        isComplete ? 'bg-white text-stone-900' :
        unlocked ? 'bg-stone-100 text-stone-600' :
        'bg-stone-200 text-stone-400'
      }`}>
        {isComplete ? '✓' : level.position}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className={`font-medium text-sm ${isComplete ? 'text-white' : 'text-stone-900'}`}>
            {level.title}
          </span>
          {inProgress && (
            <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">
              In progress
            </span>
          )}
          {!unlocked && (
            <span className="text-xs text-stone-400">Locked</span>
          )}
        </div>
        <p className={`text-xs leading-relaxed ${isComplete ? 'text-stone-300' : 'text-stone-500'}`}>
          {level.description}
        </p>
        {total > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <div className={`h-1 flex-1 rounded-full ${isComplete ? 'bg-white/30' : 'bg-stone-100'}`}>
              <div
                className={`h-1 rounded-full transition-all ${isComplete ? 'bg-white' : 'bg-stone-600'}`}
                style={{ width: total > 0 ? `${(completedCount / total) * 100}%` : '0%' }}
              />
            </div>
            <span className={`text-xs shrink-0 ${isComplete ? 'text-stone-300' : 'text-stone-400'}`}>
              {completedCount}/{total}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

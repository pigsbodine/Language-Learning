import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'

export default async function LevelPage({
  params,
}: {
  params: Promise<{ language: string; levelId: string }>
}) {
  const { language, levelId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: level } = await supabase
    .from('levels')
    .select('id, position, title, description, language_id')
    .eq('id', levelId)
    .single()

  if (!level || level.language_id !== language) notFound()

  const { data: lessons } = await supabase
    .from('lessons')
    .select('id, position, title, generated')
    .eq('level_id', levelId)
    .order('position')

  if (!lessons) notFound()

  const { data: progress } = await supabase
    .from('user_progress')
    .select('lesson_id, completed')
    .eq('user_id', user!.id)
    .in('lesson_id', lessons.map(l => l.id))

  const completedSet = new Set(
    (progress ?? []).filter(p => p.completed).map(p => p.lesson_id)
  )

  function isLessonUnlocked(index: number): boolean {
    if (index === 0) return true
    return completedSet.has(lessons![index - 1].id)
  }

  return (
    <div>
      <div className="mb-6">
        <Link href={`/learn/${language}`} className="text-sm text-stone-500 hover:text-stone-900 mb-3 inline-block">
          ← Back
        </Link>
        <h1 className="text-xl font-semibold text-stone-900">{level.title}</h1>
        <p className="text-stone-500 text-sm mt-1">{level.description}</p>
      </div>

      <div className="space-y-2">
        {lessons.map((lesson, i) => {
          const unlocked = isLessonUnlocked(i)
          const completed = completedSet.has(lesson.id)

          return (
            <div key={lesson.id}>
              {unlocked && lesson.generated ? (
                <Link
                  href={`/learn/${language}/${levelId}/${lesson.id}`}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
                    completed
                      ? 'bg-stone-900 border-stone-900 text-white'
                      : 'bg-white border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    completed ? 'bg-white text-stone-900' : 'bg-stone-100 text-stone-600'
                  }`}>
                    {completed ? '✓' : lesson.position}
                  </div>
                  <span className={`text-sm font-medium ${completed ? 'text-white' : 'text-stone-900'}`}>
                    {lesson.title}
                  </span>
                </Link>
              ) : (
                <div className={`flex items-center gap-4 p-4 rounded-xl border ${
                  !lesson.generated
                    ? 'bg-stone-50 border-stone-100 opacity-60'
                    : 'bg-stone-50 border-stone-100 opacity-40'
                } cursor-not-allowed`}>
                  <div className="w-7 h-7 rounded-full bg-stone-200 flex items-center justify-center text-xs font-semibold shrink-0 text-stone-400">
                    {lesson.position}
                  </div>
                  <span className="text-sm font-medium text-stone-400">
                    {lesson.generated ? lesson.title : 'Not yet generated'}
                  </span>
                  {!unlocked && <span className="ml-auto text-xs text-stone-400">Locked</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

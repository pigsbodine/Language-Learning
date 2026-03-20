import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import LessonRunner from '@/components/LessonRunner'
import { Exercise, VocabularyItem } from '@/lib/types'

export default async function LessonPage({
  params,
}: {
  params: Promise<{ language: string; levelId: string; lessonId: string }>
}) {
  const { language, levelId, lessonId } = await params
  const supabase = await createClient()

  const { data: lesson } = await supabase
    .from('lessons')
    .select('id, title, level_id, generated')
    .eq('id', lessonId)
    .single()

  if (!lesson || lesson.level_id !== levelId || !lesson.generated) notFound()

  const [{ data: exercises }, { data: vocabulary }] = await Promise.all([
    supabase
      .from('exercises')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('position'),
    supabase
      .from('vocabulary')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('position'),
  ])

  if (!exercises || !vocabulary) notFound()

  return (
    <div>
      <h1 className="text-lg font-semibold text-stone-900 mb-8 text-center">{lesson.title}</h1>
      <LessonRunner
        lessonId={lessonId}
        lessonTitle={lesson.title}
        exercises={exercises as Exercise[]}
        vocabulary={vocabulary as VocabularyItem[]}
        backHref={`/learn/${language}/${levelId}`}
      />
    </div>
  )
}

import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import LessonRunner from '@/components/LessonRunner'
import { Exercise } from '@/lib/types'

export default async function CustomLessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>
}) {
  const { lessonId } = await params
  const supabase = await createClient()

  const { data: lesson } = await supabase
    .from('custom_lessons')
    .select('id, title, language_id')
    .eq('id', lessonId)
    .single()

  if (!lesson) notFound()

  const { data: exercises } = await supabase
    .from('custom_exercises')
    .select('*')
    .eq('custom_lesson_id', lessonId)
    .order('position')

  if (!exercises) notFound()

  // Build vocabulary items from word_intro exercises for the runner
  const vocabulary = exercises
    .filter(e => e.type === 'word_intro')
    .map((e, i) => ({
      id: e.id,
      lesson_id: lessonId,
      target_text: e.correct_answer,
      romanisation: e.prompt_romanisation,
      english: e.prompt ?? '',
      position: i + 1,
    }))

  // Map custom_exercises to Exercise shape
  const mappedExercises: Exercise[] = exercises.map(e => ({
    id: e.id,
    lesson_id: lessonId,
    position: e.position,
    type: e.type,
    prompt: e.prompt,
    prompt_romanisation: e.prompt_romanisation,
    correct_answer: e.correct_answer,
    options: e.options,
    blank_position: e.blank_position,
  }))

  return (
    <div>
      <h1 className="text-lg font-semibold text-stone-900 mb-8 text-center">{lesson.title}</h1>
      <LessonRunner
        lessonId={lessonId}
        lessonTitle={lesson.title}
        exercises={mappedExercises}
        vocabulary={vocabulary}
        backHref="/custom-text"
        isCustom={true}
      />
    </div>
  )
}

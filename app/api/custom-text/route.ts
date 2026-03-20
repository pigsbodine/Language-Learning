import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateCustomLesson } from '@/lib/generation'
import { LanguageId } from '@/lib/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { language, text, title } = await request.json()

  if (!language || !text) {
    return NextResponse.json({ error: 'Missing language or text' }, { status: 400 })
  }

  if (!['portuguese', 'mandarin'].includes(language)) {
    return NextResponse.json({ error: 'Invalid language' }, { status: 400 })
  }

  const generated = await generateCustomLesson(language as LanguageId, text)

  // Save custom lesson
  const { data: customLesson, error: lessonError } = await supabase
    .from('custom_lessons')
    .insert({
      user_id: user.id,
      language_id: language,
      title: title || generated.title,
      source_text: text,
    })
    .select()
    .single()

  if (lessonError) return NextResponse.json({ error: lessonError.message }, { status: 500 })

  // Save exercises
  if (generated.exercises.length > 0) {
    const exerciseRows = generated.exercises.map((e, i) => ({
      custom_lesson_id: customLesson.id,
      position: i + 1,
      type: e.type,
      prompt: e.prompt,
      prompt_romanisation: e.prompt_romanisation,
      correct_answer: e.correct_answer,
      options: e.options,
      blank_position: e.blank_position,
    }))
    await supabase.from('custom_exercises').insert(exerciseRows)
  }

  // Save vocabulary items as word_intro exercises are already included

  return NextResponse.json({ id: customLesson.id, title: generated.title })
}

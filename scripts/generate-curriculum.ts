/**
 * One-time curriculum generation script.
 * Run with: npx tsx scripts/generate-curriculum.ts
 *
 * Requires environment variables:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   ANTHROPIC_API_KEY
 *
 * Generates all lessons for the specified language (or both).
 * Usage: npx tsx scripts/generate-curriculum.ts portuguese
 *        npx tsx scripts/generate-curriculum.ts mandarin
 *        npx tsx scripts/generate-curriculum.ts all
 */

import { createClient } from '@supabase/supabase-js'
import { generateLesson } from '../lib/generation'
import { CURRICULUM, LanguageId, PORTUGUESE_LEVELS, MANDARIN_LEVELS } from '../lib/curriculum'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function generateForLanguage(languageId: LanguageId) {
  console.log(`\n=== Generating curriculum for ${languageId} ===\n`)
  const levels = CURRICULUM[languageId]

  for (const levelData of levels) {
    console.log(`\nLevel ${levelData.position}: ${levelData.title}`)

    // Upsert level
    const { data: level, error: levelError } = await supabase
      .from('levels')
      .upsert({
        language_id: languageId,
        position: levelData.position,
        title: levelData.title,
        description: levelData.description,
      }, { onConflict: 'language_id,position' })
      .select()
      .single()

    if (levelError) {
      console.error(`  Failed to upsert level: ${levelError.message}`)
      continue
    }

    for (let lessonPos = 1; lessonPos <= levelData.lessonCount; lessonPos++) {
      // Check if lesson already generated
      const { data: existingLesson } = await supabase
        .from('lessons')
        .select('id, generated')
        .eq('level_id', level.id)
        .eq('position', lessonPos)
        .single()

      if (existingLesson?.generated) {
        console.log(`  Lesson ${lessonPos}: already generated, skipping`)
        continue
      }

      console.log(`  Lesson ${lessonPos}/${levelData.lessonCount}: generating...`)

      try {
        const generated = await generateLesson(
          languageId,
          levelData.title,
          levelData.description,
          lessonPos,
          levelData.lessonCount
        )

        // Upsert lesson
        const { data: lesson, error: lessonError } = await supabase
          .from('lessons')
          .upsert({
            id: existingLesson?.id,
            level_id: level.id,
            position: lessonPos,
            title: generated.title,
            generated: true,
          }, { onConflict: 'level_id,position' })
          .select()
          .single()

        if (lessonError) {
          console.error(`    Failed to upsert lesson: ${lessonError.message}`)
          continue
        }

        // Clear existing vocabulary/exercises if regenerating
        if (existingLesson?.id) {
          await supabase.from('vocabulary').delete().eq('lesson_id', lesson.id)
          await supabase.from('exercises').delete().eq('lesson_id', lesson.id)
        }

        // Insert vocabulary
        if (generated.vocabulary.length > 0) {
          const vocabRows = generated.vocabulary.map((v, i) => ({
            lesson_id: lesson.id,
            target_text: v.target_text,
            romanisation: v.romanisation,
            english: v.english,
            position: i + 1,
          }))
          const { error: vocabError } = await supabase.from('vocabulary').insert(vocabRows)
          if (vocabError) console.error(`    Vocab error: ${vocabError.message}`)
        }

        // Insert exercises
        if (generated.exercises.length > 0) {
          const exerciseRows = generated.exercises.map((e, i) => ({
            lesson_id: lesson.id,
            position: i + 1,
            type: e.type,
            prompt: e.prompt,
            prompt_romanisation: e.prompt_romanisation,
            correct_answer: e.correct_answer,
            options: e.options,
            blank_position: e.blank_position,
          }))
          const { error: exError } = await supabase.from('exercises').insert(exerciseRows)
          if (exError) console.error(`    Exercise error: ${exError.message}`)
        }

        console.log(`    ✓ "${generated.title}" — ${generated.vocabulary.length} words, ${generated.exercises.length} exercises`)

        // Rate limiting: pause between API calls
        await sleep(1000)
      } catch (err) {
        console.error(`    Failed to generate lesson: ${err}`)
        await sleep(2000)
      }
    }
  }

  console.log(`\n✓ ${languageId} curriculum complete`)
}

async function main() {
  const arg = process.argv[2] || 'all'

  if (arg === 'portuguese' || arg === 'all') {
    await generateForLanguage('portuguese')
  }
  if (arg === 'mandarin' || arg === 'all') {
    await generateForLanguage('mandarin')
  }

  console.log('\nDone.')
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})

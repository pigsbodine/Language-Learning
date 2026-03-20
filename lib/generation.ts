import Anthropic from '@anthropic-ai/sdk'
import { LanguageId } from './types'

const client = new Anthropic()

export interface GeneratedLesson {
  title: string
  vocabulary: {
    target_text: string
    romanisation: string | null
    english: string
  }[]
  exercises: {
    type: string
    prompt: string | null
    prompt_romanisation: string | null
    correct_answer: string
    options: string[] | null
    blank_position: number | null
  }[]
}

function buildLessonPrompt(
  language: LanguageId,
  levelTitle: string,
  levelDescription: string,
  lessonPosition: number,
  totalLessons: number
): string {
  const langName = language === 'portuguese' ? 'Portuguese (European)' : 'Mandarin Chinese (Simplified)'
  const romanisationNote = language === 'mandarin'
    ? 'Include pinyin romanisation for all Chinese vocabulary and prompts.'
    : 'No romanisation needed for Portuguese.'
  const level = language === 'portuguese' ? 'beginner to intermediate' : 'upper intermediate to advanced'

  return `You are a language curriculum designer creating lesson content for a serious language learning app.

Language: ${langName}
Level theme: "${levelTitle}"
Theme description: ${levelDescription}
This is lesson ${lessonPosition} of ${totalLessons} within this theme.
Target learner level: ${level}

${romanisationNote}

Generate a complete lesson in valid JSON with this exact structure:
{
  "title": "short lesson title",
  "vocabulary": [
    {
      "target_text": "word or phrase in ${langName}",
      "romanisation": ${language === 'mandarin' ? '"pinyin here"' : 'null'},
      "english": "English translation"
    }
  ],
  "exercises": [
    {
      "type": "word_intro|matching|multiple_choice|fill_blank|translate_to_english|translate_to_target",
      "prompt": "the question, sentence, or null for word_intro",
      "prompt_romanisation": ${language === 'mandarin' ? '"pinyin for prompt if applicable, else null"' : 'null'},
      "correct_answer": "the correct answer string",
      "options": ["array", "of", "choices"] or null,
      "blank_position": 2 or null
    }
  ]
}

Rules:
- Vocabulary: 8-12 items, directly relevant to "${levelTitle}" at lesson ${lessonPosition}/${totalLessons} (progress through subtopics across lessons).
- Exercises must follow this sequence and structure:
  1. One "word_intro" per vocabulary item (prompt null, correct_answer is the target_text, options null) — these are shown as flashcards
  2. 3-4 "matching" exercises: prompt is the English word, correct_answer is the target language word, options is array of 4 target language words (correct + 3 distractors from the lesson vocabulary)
  3. 3-4 "multiple_choice" exercises: prompt is a sentence in English asking how to say something, correct_answer is the target language phrase, options is array of 4 choices
  4. 2-3 "fill_blank" exercises: prompt is a sentence in the target language with one word replaced by "___", correct_answer is the missing word, options is array of 4 choices, blank_position is the 0-indexed position of the blank word
  5. 2-3 "translate_to_english" exercises: prompt is a full sentence in the target language, correct_answer is the English translation, options null
  6. 2-3 "translate_to_target" exercises: prompt is a full sentence in English, correct_answer is the target language translation, options null

- For fill_blank and multiple_choice, always provide exactly 4 options including the correct answer.
- All sentences should use vocabulary from this lesson where possible.
- Return only the JSON object, no markdown, no explanation.`
}

export async function generateLesson(
  language: LanguageId,
  levelTitle: string,
  levelDescription: string,
  lessonPosition: number,
  totalLessons: number
): Promise<GeneratedLesson> {
  const prompt = buildLessonPrompt(language, levelTitle, levelDescription, lessonPosition, totalLessons)

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''

  // Strip markdown code blocks if present
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '').trim()

  return JSON.parse(cleaned) as GeneratedLesson
}

export async function generateCustomLesson(
  language: LanguageId,
  sourceText: string
): Promise<GeneratedLesson> {
  const langName = language === 'portuguese' ? 'Portuguese (European)' : 'Mandarin Chinese (Simplified)'
  const romanisationNote = language === 'mandarin'
    ? 'Include pinyin romanisation for all Chinese vocabulary and prompts.'
    : 'No romanisation needed for Portuguese.'

  const prompt = `You are a language curriculum designer creating lesson content from a user-supplied text.

Language: ${langName}
${romanisationNote}

The user has provided the following text to learn from:
---
${sourceText.slice(0, 3000)}
---

Extract the most useful and interesting vocabulary from this text (8-15 items) and create exercises to help the user learn it.

Generate a complete lesson in valid JSON with this exact structure:
{
  "title": "short descriptive title based on the text topic",
  "vocabulary": [
    {
      "target_text": "word or phrase in ${langName}",
      "romanisation": ${language === 'mandarin' ? '"pinyin here"' : 'null'},
      "english": "English translation"
    }
  ],
  "exercises": [
    {
      "type": "word_intro|matching|multiple_choice|fill_blank|translate_to_english|translate_to_target",
      "prompt": "the question, sentence, or null for word_intro",
      "prompt_romanisation": ${language === 'mandarin' ? '"pinyin for prompt if applicable, else null"' : 'null'},
      "correct_answer": "the correct answer string",
      "options": ["array", "of", "choices"] or null,
      "blank_position": 2 or null
    }
  ]
}

Rules:
- Vocabulary: 8-15 items extracted from the text, prioritise words/phrases that are interesting, non-obvious, or topic-specific.
- Follow this exercise sequence:
  1. One "word_intro" per vocabulary item
  2. 3-4 "matching" exercises
  3. 3-4 "multiple_choice" exercises
  4. 2-3 "fill_blank" exercises using sentences from or based on the source text
  5. 2-3 "translate_to_english" exercises using sentences from the source text
  6. 2-3 "translate_to_target" exercises
- For fill_blank and multiple_choice, always provide exactly 4 options.
- Return only the JSON object, no markdown, no explanation.`

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '').trim()

  return JSON.parse(cleaned) as GeneratedLesson
}

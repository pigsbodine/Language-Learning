export type LanguageId = 'portuguese' | 'mandarin'

export interface Language {
  id: LanguageId
  name: string
  native_name: string
  flag: string
}

export interface Level {
  id: string
  language_id: LanguageId
  position: number
  title: string
  description: string
}

export interface Lesson {
  id: string
  level_id: string
  position: number
  title: string
  generated: boolean
}

export interface VocabularyItem {
  id: string
  lesson_id: string
  target_text: string
  romanisation: string | null
  english: string
  position: number
}

export type ExerciseType =
  | 'word_intro'
  | 'matching'
  | 'multiple_choice'
  | 'fill_blank'
  | 'translate_to_english'
  | 'translate_to_target'

export interface Exercise {
  id: string
  lesson_id: string
  position: number
  type: ExerciseType
  prompt: string | null
  prompt_romanisation: string | null
  correct_answer: string
  options: string[] | null
  blank_position: number | null
}

export interface UserProgress {
  lesson_id: string
  completed: boolean
  completed_at: string | null
}

export interface CustomLesson {
  id: string
  user_id: string
  language_id: LanguageId
  title: string
  source_text: string
  created_at: string
}

// For lesson session state
export interface LessonSession {
  exercises: Exercise[]
  vocabulary: VocabularyItem[]
  currentIndex: number
  answers: Record<string, boolean>
}

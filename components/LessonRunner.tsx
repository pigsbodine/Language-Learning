'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import WordIntro from './exercises/WordIntro'
import Matching from './exercises/Matching'
import MultipleChoice from './exercises/MultipleChoice'
import FillBlank from './exercises/FillBlank'
import Translation from './exercises/Translation'
import { Exercise, VocabularyItem } from '@/lib/types'

interface Props {
  lessonId: string
  lessonTitle: string
  exercises: Exercise[]
  vocabulary: VocabularyItem[]
  backHref: string
  isCustom?: boolean
}

type Phase = 'running' | 'incorrect_review' | 'complete'

export default function LessonRunner({
  lessonId,
  lessonTitle,
  exercises,
  vocabulary,
  backHref,
  isCustom = false,
}: Props) {
  const router = useRouter()

  // Queue: start with all exercises, add back incorrect ones
  const [queue, setQueue] = useState<Exercise[]>(exercises)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [incorrectIds, setIncorrectIds] = useState<Set<string>>(new Set())
  const [waitingForNext, setWaitingForNext] = useState(false)
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null)
  const [phase, setPhase] = useState<Phase>('running')
  const [saving, setSaving] = useState(false)

  const current = queue[currentIndex]
  const progress = currentIndex / queue.length

  // Find vocabulary for word_intro
  const vocabForIntro = current?.type === 'word_intro'
    ? vocabulary.find(v => v.target_text === current.correct_answer)
    : null

  const handleResult = useCallback((correct: boolean) => {
    setLastCorrect(correct)
    setWaitingForNext(true)
    if (!correct) {
      setIncorrectIds(prev => new Set([...prev, current.id]))
    }
  }, [current])

  function handleNext() {
    setWaitingForNext(false)
    setLastCorrect(null)

    const nextIndex = currentIndex + 1

    if (nextIndex >= queue.length) {
      // Check if there are incorrect exercises to retry
      const incorrectExercises = exercises.filter(e => incorrectIds.has(e.id))
      if (incorrectExercises.length > 0) {
        // Add incorrect ones back to queue for retry
        setQueue([...queue, ...incorrectExercises])
        // Clear incorrect set so we track second attempt separately
        setIncorrectIds(new Set())
        setCurrentIndex(nextIndex)
      } else {
        // All done
        setPhase('complete')
        markComplete()
      }
    } else {
      setCurrentIndex(nextIndex)
    }
  }

  async function markComplete() {
    setSaving(true)
    const endpoint = isCustom ? '/api/progress?type=custom' : '/api/progress'
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId }),
    })
    setSaving(false)
  }

  if (phase === 'complete') {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-20">
        <div className="text-5xl">✓</div>
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-stone-900 mb-2">Lesson complete</h2>
          <p className="text-stone-500 text-sm">{saving ? 'Saving progress...' : 'Your progress has been saved.'}</p>
        </div>
        <button
          onClick={() => router.push(backHref)}
          className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
        >
          Continue
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => router.push(backHref)}
          className="text-stone-400 hover:text-stone-700 text-sm"
        >
          ✕
        </button>
        <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden">
          <div
            className="h-2 bg-stone-700 rounded-full transition-all duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <span className="text-xs text-stone-400 shrink-0">
          {currentIndex + 1} / {queue.length}
        </span>
      </div>

      {/* Exercise */}
      <div className="bg-white border border-stone-200 rounded-2xl p-8">
        {current.type === 'word_intro' && vocabForIntro && (
          <WordIntro
            key={current.id}
            targetText={vocabForIntro.target_text}
            romanisation={vocabForIntro.romanisation}
            english={vocabForIntro.english}
            onContinue={handleNext}
          />
        )}

        {current.type === 'matching' && (
          <div key={current.id}>
            <Matching
              prompt={current.prompt ?? ''}
              options={current.options ?? []}
              correctAnswer={current.correct_answer}
              onResult={handleResult}
            />
            {waitingForNext && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {current.type === 'multiple_choice' && (
          <div key={current.id}>
            <MultipleChoice
              prompt={current.prompt ?? ''}
              promptRomanisation={current.prompt_romanisation}
              options={current.options ?? []}
              correctAnswer={current.correct_answer}
              onResult={handleResult}
            />
            {waitingForNext && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {current.type === 'fill_blank' && (
          <div key={current.id}>
            <FillBlank
              prompt={current.prompt ?? ''}
              promptRomanisation={current.prompt_romanisation}
              options={current.options ?? []}
              correctAnswer={current.correct_answer}
              onResult={handleResult}
            />
            {waitingForNext && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {(current.type === 'translate_to_english' || current.type === 'translate_to_target') && (
          <div key={current.id}>
            <Translation
              type={current.type}
              prompt={current.prompt ?? ''}
              promptRomanisation={current.prompt_romanisation}
              correctAnswer={current.correct_answer}
              onResult={handleResult}
            />
            {waitingForNext && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

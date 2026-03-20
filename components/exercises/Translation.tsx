'use client'

import { useState } from 'react'

interface Props {
  type: 'translate_to_english' | 'translate_to_target'
  prompt: string
  promptRomanisation: string | null
  correctAnswer: string
  onResult: (correct: boolean) => void
}

function normalise(s: string) {
  return s.trim().toLowerCase().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ')
}

export default function Translation({ type, prompt, promptRomanisation, correctAnswer, onResult }: Props) {
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [correct, setCorrect] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitted) return
    const isCorrect = normalise(input) === normalise(correctAnswer)
    setCorrect(isCorrect)
    setSubmitted(true)
    onResult(isCorrect)
  }

  const label = type === 'translate_to_english'
    ? 'Translate to English'
    : 'Translate to the target language'

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs text-stone-400 uppercase tracking-wide mb-3">{label}</p>
        <p className="text-xl text-stone-900 font-medium">{prompt}</p>
        {promptRomanisation && (
          <p className="text-stone-500 mt-1 text-sm">{promptRomanisation}</p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={submitted}
          placeholder="Type your translation..."
          rows={3}
          className="w-full px-4 py-3 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-stone-400 resize-none disabled:bg-stone-50 disabled:text-stone-500"
        />
        {!submitted && (
          <button
            type="submit"
            disabled={!input.trim()}
            className="self-start px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 disabled:opacity-40 transition-colors"
          >
            Check
          </button>
        )}
      </form>

      {submitted && (
        <div className={`rounded-xl p-4 text-sm ${correct ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {correct ? (
            <span>Correct!</span>
          ) : (
            <div>
              <p className="font-medium mb-1">Not quite. A correct answer is:</p>
              <p className="font-mono">{correctAnswer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

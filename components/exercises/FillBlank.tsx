'use client'

import { useState } from 'react'

interface Props {
  prompt: string
  promptRomanisation: string | null
  options: string[]
  correctAnswer: string
  onResult: (correct: boolean) => void
}

export default function FillBlank({ prompt, promptRomanisation, options, correctAnswer, onResult }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const answered = selected !== null

  function handleSelect(option: string) {
    if (answered) return
    setSelected(option)
    onResult(option === correctAnswer)
  }

  // Display sentence with blank highlighted
  const displayPrompt = prompt.replace('___', '______')

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs text-stone-400 uppercase tracking-wide mb-3">Fill in the blank</p>
        <p className="text-xl text-stone-900 font-medium">{displayPrompt}</p>
        {promptRomanisation && (
          <p className="text-stone-500 mt-1 text-sm">{promptRomanisation}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {options.map(option => {
          const isSelected = selected === option
          const isCorrect = option === correctAnswer
          let classes = 'w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors '
          if (!answered) {
            classes += 'border-stone-200 hover:border-stone-400 bg-white'
          } else if (isCorrect) {
            classes += 'border-green-500 bg-green-50 text-green-800'
          } else if (isSelected) {
            classes += 'border-red-400 bg-red-50 text-red-800'
          } else {
            classes += 'border-stone-200 bg-stone-50 text-stone-400'
          }
          return (
            <button key={option} className={classes} onClick={() => handleSelect(option)}>
              {option}
            </button>
          )
        })}
      </div>

      {answered && (
        <div className={`rounded-xl p-4 text-sm ${selected === correctAnswer ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {selected === correctAnswer ? (
            <span>Correct!</span>
          ) : (
            <span>Incorrect. The answer is: <strong>{correctAnswer}</strong></span>
          )}
        </div>
      )}
    </div>
  )
}

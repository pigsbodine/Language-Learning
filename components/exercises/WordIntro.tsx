interface Props {
  targetText: string
  romanisation: string | null
  english: string
  onContinue: () => void
}

export default function WordIntro({ targetText, romanisation, english, onContinue }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-8 py-12">
      <div className="text-center">
        <div className="text-5xl font-light text-stone-900 mb-3">{targetText}</div>
        {romanisation && (
          <div className="text-xl text-stone-500 mb-2">{romanisation}</div>
        )}
        <div className="text-2xl text-stone-600">{english}</div>
      </div>
      <button
        onClick={onContinue}
        className="px-8 py-3 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 transition-colors"
      >
        Got it
      </button>
    </div>
  )
}

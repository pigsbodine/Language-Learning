'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface CustomLesson {
  id: string
  title: string
  language_id: string
  created_at: string
}

const LANG_FLAGS: Record<string, string> = {
  portuguese: '🇵🇹',
  mandarin: '🇨🇳',
}

export default function CustomTextPage() {
  const router = useRouter()
  const [language, setLanguage] = useState<string>('portuguese')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>([])

  useEffect(() => {
    async function fetchCustomLessons() {
      const supabase = createClient()
      const { data } = await supabase
        .from('custom_lessons')
        .select('id, title, language_id, created_at')
        .order('created_at', { ascending: false })
      setCustomLessons(data ?? [])
    }
    fetchCustomLessons()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setLoading(true)
    setError(null)

    const res = await fetch('/api/custom-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, text, title }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Something went wrong')
      setLoading(false)
      return
    }

    router.push(`/custom-text/${data.id}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold text-stone-900 mb-1">Custom text</h1>
      <p className="text-stone-500 text-sm mb-8">
        Paste any text in your target language and we will extract vocabulary and build a lesson from it.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5 mb-12">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Language</label>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          >
            <option value="portuguese">🇵🇹 Portuguese</option>
            <option value="mandarin">🇨🇳 Mandarin</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">
            Title <span className="text-stone-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. News article about the economy"
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Text</label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste your text here..."
            rows={8}
            required
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-400 resize-y"
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="px-6 py-2.5 bg-stone-900 text-white text-sm font-medium rounded-xl hover:bg-stone-700 disabled:opacity-40 transition-colors"
        >
          {loading ? 'Generating lesson...' : 'Generate lesson'}
        </button>
      </form>

      {customLessons.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-stone-900 mb-4">Previous custom lessons</h2>
          <div className="space-y-2">
            {customLessons.map(lesson => (
              <Link
                key={lesson.id}
                href={`/custom-text/${lesson.id}`}
                className="flex items-center gap-3 p-4 bg-white border border-stone-200 rounded-xl hover:border-stone-400 transition-colors"
              >
                <span className="text-lg">{LANG_FLAGS[lesson.language_id] ?? ''}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-stone-900 truncate">{lesson.title}</div>
                  <div className="text-xs text-stone-400">
                    {new Date(lesson.created_at).toLocaleDateString('en-GB')}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

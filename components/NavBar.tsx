'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function NavBar({ email }: { email: string }) {
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/dashboard" className="text-lg font-semibold tracking-tight text-stone-900">
          Lingua
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-sm text-stone-600 hover:text-stone-900">
            Home
          </Link>
          <Link href="/custom-text" className="text-sm text-stone-600 hover:text-stone-900">
            Custom Text
          </Link>
          <button
            onClick={signOut}
            className="text-sm text-stone-500 hover:text-stone-900"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}

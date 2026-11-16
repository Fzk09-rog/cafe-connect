import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { getMyCard, saveToken } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase'

export default function CardLinkPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!token || !isSupabaseConfigured) {
        setFailed(true)
        return
      }
      try {
        const card = await getMyCard(token)
        if (cancelled) return
        if (!card) {
          setFailed(true)
          return
        }
        saveToken(card.cafe_slug, token)
        navigate(`/cafe/${card.cafe_slug}`, { replace: true })
      } catch {
        if (!cancelled) setFailed(true)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [token, navigate])

  if (!failed) {
    return (
      <div className="flex items-center justify-center gap-3 px-4 py-24 text-coffee-700">
        <Loader2 className="animate-spin" size={22} /> Opening your card…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <h1 className="text-3xl font-bold">This card link isn't valid</h1>
      <p className="mt-3 text-charcoal/75">
        It may have been replaced when the card was recovered on another phone, or the membership
        was deleted. Open the café page and use "Recover your card".
      </p>
      <Link to="/" className="btn-primary mt-8">
        Back to home
      </Link>
    </div>
  )
}

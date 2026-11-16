import { Link } from 'react-router-dom'
import { Coffee } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-beige text-coffee-600">
        <Coffee size={26} />
      </span>
      <h1 className="text-3xl font-bold">We couldn't find that page</h1>
      <p className="mt-3 text-charcoal/75">
        The café link may be mistyped, or the café may not be set up yet.
      </p>
      <Link to="/" className="btn-primary mt-8">
        Back to home
      </Link>
    </div>
  )
}

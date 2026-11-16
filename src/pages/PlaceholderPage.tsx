import { Link } from 'react-router-dom'
import { Hammer } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
  phase: string
  description: string
}

export default function PlaceholderPage({ title, phase, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-beige text-coffee-600">
        <Hammer size={26} />
      </span>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 inline-block rounded-full bg-beige px-3 py-1 text-xs font-medium text-coffee-700">
        Planned for {phase}
      </p>
      <p className="mt-5 text-charcoal/75">{description}</p>
      <Link to="/" className="btn-primary mt-8">
        Back to home
      </Link>
    </div>
  )
}

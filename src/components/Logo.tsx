import { Coffee } from 'lucide-react'
import { SITE_NAME } from '../lib/config'

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? 'bg-cream text-coffee-700' : 'bg-coffee-600 text-cream'
        }`}
      >
        <Coffee size={20} strokeWidth={2} />
      </span>
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          light ? 'text-cream' : 'text-coffee-900'
        }`}
      >
        {SITE_NAME}
      </span>
    </span>
  )
}

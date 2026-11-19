import { Crown } from 'lucide-react'
import type { ReactNode } from 'react'

export default function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Crown size={26} className="shrink-0 text-gold" aria-hidden="true" />
      <h2 className="text-2xl font-semibold">{children}</h2>
      <span className="h-px flex-1 bg-gold/70" aria-hidden="true" />
    </div>
  )
}

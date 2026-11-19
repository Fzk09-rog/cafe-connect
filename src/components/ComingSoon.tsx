import { Clock } from 'lucide-react'
import type { ReactNode } from 'react'

export default function ComingSoon({ children }: { children: ReactNode }) {
  return (
    <span className="btn-disabled" aria-disabled="true">
      <Clock size={16} />
      {children}
      <span className="rounded-full bg-frost/70 px-2 py-0.5 text-xs">Coming soon</span>
    </span>
  )
}

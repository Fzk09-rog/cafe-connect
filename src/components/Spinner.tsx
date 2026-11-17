import { Loader2 } from 'lucide-react'

export default function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 px-4 py-20 text-coffee-700">
      <Loader2 className="animate-spin" size={22} /> {label}
    </div>
  )
}

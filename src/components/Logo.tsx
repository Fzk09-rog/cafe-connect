import { SITE_NAME } from '../lib/config'

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl font-display text-2xl font-bold ${
          light ? 'bg-paper text-navy-700' : 'bg-navy-700 text-white'
        }`}
      >
        {SITE_NAME.charAt(0)}
      </span>
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          light ? 'text-paper' : 'text-navy-900'
        }`}
      >
        {SITE_NAME}
      </span>
    </span>
  )
}

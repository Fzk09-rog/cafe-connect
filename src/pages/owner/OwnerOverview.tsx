import { useEffect, useMemo, useState } from 'react'
import { Users, UserPlus, BellRing, Gift } from 'lucide-react'
import type { ReactNode } from 'react'
import { fetchOwnerCustomers, fetchPublishedOfferCount } from '../../lib/dashboardApi'
import type { OwnerCustomer } from '../../lib/dashboardApi'
import { formatDate } from '../../lib/format'
import Spinner from '../../components/Spinner'
import { useOwner } from './OwnerLayout'

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <div className="surface !p-4 sm:!p-5">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-beige text-coffee-600">
        {icon}
      </span>
      <p className="font-display text-3xl font-bold text-coffee-900">{value}</p>
      <p className="mt-0.5 text-sm text-charcoal/65">{label}</p>
    </div>
  )
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export default function OwnerOverview() {
  const { cafe } = useOwner()
  const [rows, setRows] = useState<OwnerCustomer[] | null>(null)
  const [offerCount, setOfferCount] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [customers, offers] = await Promise.all([
          fetchOwnerCustomers(cafe.id),
          fetchPublishedOfferCount(cafe.id),
        ])
        if (cancelled) return
        setRows(customers)
        setOfferCount(offers)
      } catch {
        if (!cancelled) setFailed(true)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [cafe.id])

  const summary = useMemo(() => {
    if (!rows) return null
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    const counts = new Map<string, number>()
    for (const row of rows) {
      const key = dayKey(new Date(row.joined_at))
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const days: { label: string; count: number }[] = []
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now - i * 24 * 60 * 60 * 1000)
      days.push({
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        count: counts.get(dayKey(d)) ?? 0,
      })
    }
    return {
      total: rows.length,
      newThisWeek: rows.filter((r) => new Date(r.joined_at).getTime() >= weekAgo).length,
      optedIn: rows.filter((r) => r.marketing_consent).length,
      days,
      maxDay: Math.max(1, ...days.map((d) => d.count)),
      recent: rows.slice(0, 5),
    }
  }, [rows])

  if (failed) {
    return <p className="surface text-sm text-red-800">We couldn't load your dashboard. Please refresh.</p>
  }
  if (!summary) return <Spinner />

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <StatCard icon={<Users size={20} />} label="Memberships issued" value={summary.total} />
        <StatCard icon={<UserPlus size={20} />} label="New this week" value={summary.newThisWeek} />
        <StatCard icon={<BellRing size={20} />} label="Opted in to offers" value={summary.optedIn} />
        <StatCard icon={<Gift size={20} />} label="Active offers" value={offerCount} />
      </div>

      <section className="surface">
        <h2 className="text-lg font-semibold">New members, last 14 days</h2>
        <div className="mt-4 flex h-36 items-end gap-1.5" role="img" aria-label="Bar chart of new members per day">
          {summary.days.map((day, index) => (
            <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-charcoal/50">{day.count > 0 ? day.count : ''}</span>
              <div
                className="w-full rounded-t-md bg-coffee-500/80"
                style={{ height: `${Math.max(4, (day.count / summary.maxDay) * 100)}%`, opacity: day.count === 0 ? 0.25 : 1 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-charcoal/50">
          <span>{summary.days[0].label}</span>
          <span>{summary.days[summary.days.length - 1].label}</span>
        </div>
      </section>

      <section className="surface">
        <h2 className="text-lg font-semibold">Recent registrations</h2>
        {summary.recent.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal/65">
            No members yet. Share your café page or QR code to get your first one.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-sand/60">
            {summary.recent.map((row) => (
              <li key={row.membership_id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="font-medium text-coffee-900">{row.customer_name}</span>
                <span className="text-charcoal/60">
                  <span className="font-mono">{row.membership_code}</span> · {formatDate(row.joined_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

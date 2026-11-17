import { Fragment, useEffect, useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { fetchOwnerCustomers, fetchVisits } from '../../lib/dashboardApi'
import type { OwnerCustomer, VisitRow } from '../../lib/dashboardApi'
import { downloadCsv, toCsv } from '../../lib/csv'
import { formatDate, formatDateTime } from '../../lib/format'
import Spinner from '../../components/Spinner'
import { useOwner } from './OwnerLayout'

export default function OwnerCustomers() {
  const { cafe } = useOwner()
  const [rows, setRows] = useState<OwnerCustomer[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [consent, setConsent] = useState('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [visits, setVisits] = useState<Record<string, VisitRow[] | 'error'>>({})

  useEffect(() => {
    let cancelled = false
    fetchOwnerCustomers(cafe.id)
      .then((data) => {
        if (!cancelled) setRows(data)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [cafe.id])

  const filtered = useMemo(() => {
    if (!rows) return []
    const term = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (status !== 'all' && row.status !== status) return false
      if (consent === 'yes' && !row.marketing_consent) return false
      if (consent === 'no' && row.marketing_consent) return false
      if (term === '') return true
      return (
        row.customer_name.toLowerCase().includes(term) ||
        row.membership_code.toLowerCase().includes(term)
      )
    })
  }, [rows, search, status, consent])

  async function toggleRow(row: OwnerCustomer) {
    if (openId === row.membership_id) {
      setOpenId(null)
      return
    }
    setOpenId(row.membership_id)
    if (visits[row.membership_id] === undefined) {
      try {
        const list = await fetchVisits(row.membership_id)
        setVisits((prev) => ({ ...prev, [row.membership_id]: list }))
      } catch {
        setVisits((prev) => ({ ...prev, [row.membership_id]: 'error' }))
      }
    }
  }

  function exportCsv() {
    const header = ['Name', 'Membership ID', 'Status', 'Stamps', 'Joined', 'Accepts offers', 'Phone', 'Email']
    const body = filtered.map((r) => [
      r.customer_name,
      r.membership_code,
      r.status,
      r.stamps,
      formatDate(r.joined_at),
      r.marketing_consent ? 'Yes' : 'No',
      r.phone,
      r.email,
    ])
    downloadCsv(`${cafe.slug}-customers.csv`, toCsv([header, ...body]))
  }

  if (failed) {
    return <p className="surface text-sm text-red-800">We couldn't load your customers. Please refresh.</p>
  }
  if (!rows) return <Spinner />

  return (
    <section className="surface space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Customers</h2>
          <p className="text-sm text-charcoal/65">
            {filtered.length} of {rows.length} shown
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
          <input
            className="field !pl-9"
            placeholder="Search name or ID"
            aria-label="Search customers"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="field" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="field" aria-label="Filter by offers consent" value={consent} onChange={(e) => setConsent(e.target.value)}>
          <option value="all">Everyone</option>
          <option value="yes">Accepts offers</option>
          <option value="no">Does not accept offers</option>
        </select>
      </div>

      <p className="text-xs text-charcoal/55">
        Phone and email are shown, and included in the export, only for customers who agreed to
        receive offers from your café.
      </p>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-charcoal/60">No customers match.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-sand text-xs uppercase tracking-wide text-charcoal/55">
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Membership ID</th>
                <th className="py-2 pr-3 font-medium">Stamps</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const open = openId === row.membership_id
                const visitList = visits[row.membership_id]
                return (
                  <Fragment key={row.membership_id}>
                    <tr
                      className="cursor-pointer border-b border-sand/50 hover:bg-beige/40"
                      onClick={() => toggleRow(row)}
                    >
                      <td className="py-3 pr-3 font-medium text-coffee-900">
                        <button type="button" className="text-left underline-offset-2 hover:underline" aria-expanded={open}>
                          {row.customer_name}
                        </button>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs">{row.membership_code}</td>
                      <td className="py-3 pr-3">{row.stamps}</td>
                      <td className="py-3 pr-3 capitalize">{row.status}</td>
                      <td className="py-3">{formatDate(row.joined_at)}</td>
                    </tr>
                    {open && (
                      <tr className="border-b border-sand/50 bg-beige/40">
                        <td colSpan={5} className="px-3 py-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1 text-sm">
                              <p>
                                <span className="text-charcoal/55">Phone: </span>
                                {row.marketing_consent ? (row.phone ?? 'Not given') : 'Not shared'}
                              </p>
                              <p>
                                <span className="text-charcoal/55">Email: </span>
                                {row.marketing_consent ? (row.email ?? 'Not given') : 'Not shared'}
                              </p>
                              <p>
                                <span className="text-charcoal/55">Offers: </span>
                                {row.marketing_consent ? 'Agreed to receive offers' : 'Has not agreed'}
                              </p>
                            </div>
                            <div className="text-sm">
                              <p className="mb-1 text-charcoal/55">Recent visits</p>
                              {visitList === undefined && <p>Loading…</p>}
                              {visitList === 'error' && <p className="text-red-800">Couldn't load visits.</p>}
                              {Array.isArray(visitList) && visitList.length === 0 && <p>No visits recorded yet.</p>}
                              {Array.isArray(visitList) && visitList.length > 0 && (
                                <ul className="space-y-0.5">
                                  {visitList.map((v) => (
                                    <li key={v.id}>
                                      {formatDateTime(v.visited_at)} ·{' '}
                                      {v.note ?? `+${v.stamps_added} stamp${v.stamps_added === 1 ? '' : 's'}`}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

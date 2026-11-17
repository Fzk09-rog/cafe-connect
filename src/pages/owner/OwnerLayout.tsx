import { useState } from 'react'
import { NavLink, Outlet, useOutletContext } from 'react-router-dom'
import { ExternalLink, LogOut } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import type { CafeRef } from '../../lib/auth'

export interface OwnerContext {
  cafe: CafeRef
}

export function useOwner(): OwnerContext {
  return useOutletContext<OwnerContext>()
}

const links = [
  { to: '/owner', label: 'Overview', end: true },
  { to: '/owner/customers', label: 'Customers', end: false },
  { to: '/owner/stamps', label: 'Stamp desk', end: false },
  { to: '/owner/profile', label: 'Café profile', end: false },
  { to: '/owner/offers', label: 'Offers', end: false },
  { to: '/owner/qr', label: 'QR code', end: false },
  { to: '/owner/settings', label: 'Settings', end: false },
]

export default function OwnerLayout() {
  const { ownerCafes, isSuperAdmin, signOut } = useAuth()
  const [selectedId, setSelectedId] = useState<string>(ownerCafes[0]?.id ?? '')
  const cafe = ownerCafes.find((c) => c.id === selectedId) ?? ownerCafes[0]
  if (!cafe) return null
  const context: OwnerContext = { cafe }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-coffee-500">Café dashboard</p>
          {ownerCafes.length > 1 ? (
            <select
              aria-label="Choose café"
              className="field mt-1 !w-auto font-display text-lg font-semibold"
              value={cafe.id}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {ownerCafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <h1 className="text-2xl font-bold sm:text-3xl">{cafe.name}</h1>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/cafe/${cafe.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary !px-4 !py-2"
          >
            <ExternalLink size={15} /> Public page
          </a>
          {isSuperAdmin && (
            <NavLink to="/admin" className="btn-secondary !px-4 !py-2">
              Platform admin
            </NavLink>
          )}
          <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => signOut()}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>

      <nav aria-label="Dashboard" className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-2 whitespace-nowrap">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `inline-block rounded-full px-4 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-coffee-600 text-cream shadow-soft'
                      : 'bg-white text-coffee-700 hover:bg-beige'
                  }`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div key={cafe.id}>
        <Outlet context={context} />
      </div>
    </div>
  )
}

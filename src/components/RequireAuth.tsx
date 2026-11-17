import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../lib/auth'
import Spinner from './Spinner'

export function NoAccess() {
  const { isSuperAdmin, ownerCafes, signOut } = useAuth()
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-beige text-coffee-600">
        <ShieldAlert size={26} />
      </span>
      <h1 className="text-3xl font-bold">No access to this area</h1>
      <p className="mt-3 text-charcoal/75">
        This account is not set up for this page. If you think it should be, please contact the
        CafeConnect administrator.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {ownerCafes.length > 0 && (
          <Link to="/owner" className="btn-primary">
            Café dashboard
          </Link>
        )}
        {isSuperAdmin && (
          <Link to="/admin" className="btn-primary">
            Platform admin
          </Link>
        )}
        <button type="button" className="btn-secondary" onClick={() => signOut()}>
          Sign out
        </button>
      </div>
    </div>
  )
}

// This only decides which screen to show. The real protection is in the database,
// which refuses to hand out data to anyone who is not allowed.
export default function RequireAuth({
  need,
  children,
}: {
  need: 'owner' | 'admin'
  children: ReactNode
}) {
  const { loading, session, isSuperAdmin, ownerCafes } = useAuth()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace />
  const allowed = need === 'admin' ? isSuperAdmin : ownerCafes.length > 0
  if (!allowed) return <NoAccess />
  return <>{children}</>
}

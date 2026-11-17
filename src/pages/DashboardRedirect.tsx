import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Spinner from '../components/Spinner'
import { NoAccess } from '../components/RequireAuth'

export default function DashboardRedirect() {
  const { loading, session, isSuperAdmin, ownerCafes } = useAuth()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace />
  if (ownerCafes.length > 0) return <Navigate to="/owner" replace />
  if (isSuperAdmin) return <Navigate to="/admin" replace />
  return <NoAccess />
}

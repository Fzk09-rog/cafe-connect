import { Link, Outlet } from 'react-router-dom'
import Logo from './Logo'
import { useAuth } from '../lib/auth'
import { SITE_ADDRESS, SITE_NAME } from '../lib/config'

export default function SiteLayout() {
  const { session } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-20 border-b border-sand/60 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label={`${SITE_NAME} home`}>
            <Logo />
          </Link>
          <Link to={session ? '/dashboard' : '/login'} className="btn-secondary !px-4 !py-2">
            {session ? 'Dashboard' : 'Staff login'}
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="no-print border-t border-sand/60 bg-beige/50">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-coffee-700/80 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} {SITE_NAME}</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/privacy" className="underline">
              Privacy notice
            </Link>
            <span>{SITE_ADDRESS}</span>
          </span>
        </div>
      </footer>
    </div>
  )
}

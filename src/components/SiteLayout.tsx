import { Link, Outlet } from 'react-router-dom'
import { ChevronRight, LayoutGrid } from 'lucide-react'
import Logo from './Logo'
import Waves from './Waves'
import { useAuth } from '../lib/auth'
import { SITE_ADDRESS, SITE_NAME } from '../lib/config'

export default function SiteLayout() {
  const { session } = useAuth()
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-paper">
      <Waves />

      <header className="no-print relative z-20 border-b border-frost/80">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label={`${SITE_NAME} home`}>
            <Logo />
          </Link>
          {/* Only people who are signed in see this. Staff reach the login page with /login. */}
          {session && (
            <Link to="/dashboard" className="btn-secondary !px-4 !py-2">
              <LayoutGrid size={15} /> Dashboard <ChevronRight size={15} />
            </Link>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1">
        <Outlet />
      </main>

      <footer className="no-print relative z-10 border-t border-frost/80">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 py-6 pl-4 pr-28 text-sm text-navy-700/80 sm:flex-row sm:items-center sm:justify-between sm:pl-48 sm:pr-6">
          <span>
            © {new Date().getFullYear()} {SITE_NAME}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to="/privacy" className="underline">
              Privacy notice
            </Link>
            <span aria-hidden="true">|</span>
            <span>{SITE_ADDRESS}</span>
          </span>
        </div>
      </footer>
    </div>
  )
}

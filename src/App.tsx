import { Suspense, lazy } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import RequireAuth from './components/RequireAuth'
import Spinner from './components/Spinner'
import CafePage from './pages/CafePage'
import CardLinkPage from './pages/CardLinkPage'
import PrivacyPage from './pages/PrivacyPage'
import LoginPage from './pages/LoginPage'
import DashboardRedirect from './pages/DashboardRedirect'
import NotFoundPage from './pages/NotFoundPage'
const OwnerOffers = lazy(() => import('./pages/owner/OwnerOffers'))
const OwnerQr = lazy(() => import('./pages/owner/OwnerQr'))
const OwnerNotifications = lazy(() => import('./pages/owner/OwnerNotifications'))
const OwnerLayout = lazy(() => import('./pages/owner/OwnerLayout'))
const OwnerOverview = lazy(() => import('./pages/owner/OwnerOverview'))
const OwnerCustomers = lazy(() => import('./pages/owner/OwnerCustomers'))
const StampDesk = lazy(() => import('./pages/owner/StampDesk'))
const OwnerProfile = lazy(() => import('./pages/owner/OwnerProfile'))
const OwnerSettings = lazy(() => import('./pages/owner/OwnerSettings'))
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<CafePage />} />
        <Route path="/cafe/*" element={<Navigate to="/" replace />} />
        <Route path="/card/:token" element={<CardLinkPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardRedirect />} />

        <Route
          path="/owner"
          element={
            <RequireAuth need="owner">
              <OwnerLayout />
            </RequireAuth>
          }
        >
          <Route index element={<OwnerOverview />} />
          <Route path="customers" element={<OwnerCustomers />} />
          <Route path="stamps" element={<StampDesk />} />
          <Route path="profile" element={<OwnerProfile />} />
          <Route path="offers" element={<OwnerOffers />} />
          <Route path="notifications" element={<OwnerNotifications />} />
          <Route path="qr" element={<OwnerQr />} />
          <Route path="settings" element={<OwnerSettings />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireAuth need="admin">
              <AdminPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  )
}

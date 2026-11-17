import { Routes, Route } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import RequireAuth from './components/RequireAuth'
import HomePage from './pages/HomePage'
import CafePage from './pages/CafePage'
import CardLinkPage from './pages/CardLinkPage'
import PrivacyPage from './pages/PrivacyPage'
import LoginPage from './pages/LoginPage'
import DashboardRedirect from './pages/DashboardRedirect'
import PlaceholderPage from './pages/PlaceholderPage'
import NotFoundPage from './pages/NotFoundPage'
import OwnerLayout from './pages/owner/OwnerLayout'
import OwnerOverview from './pages/owner/OwnerOverview'
import OwnerCustomers from './pages/owner/OwnerCustomers'
import StampDesk from './pages/owner/StampDesk'
import OwnerProfile from './pages/owner/OwnerProfile'
import OwnerSettings from './pages/owner/OwnerSettings'
import AdminPage from './pages/admin/AdminPage'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/cafe/:slug" element={<CafePage />} />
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
          <Route
            path="offers"
            element={
              <PlaceholderPage
                title="Offers and promotions"
                phase="Phase 5"
                description="Create, edit and publish offers for your café here."
              />
            }
          />
          <Route
            path="qr"
            element={
              <PlaceholderPage
                title="QR code"
                phase="Phase 6"
                description="Download a print-ready QR code for your counter here."
              />
            }
          />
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
  )
}

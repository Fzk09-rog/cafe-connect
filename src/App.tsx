import { Routes, Route } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import HomePage from './pages/HomePage'
import CafePage from './pages/CafePage'
import PlaceholderPage from './pages/PlaceholderPage'
import NotFoundPage from './pages/NotFoundPage'
import PrivacyPage from './pages/PrivacyPage'
import CardLinkPage from './pages/CardLinkPage'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/cafe/:slug" element={<CafePage />} />
        <Route path="/card/:token" element={<CardLinkPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route
          path="/owner"
          element={
            <PlaceholderPage
              title="Café owner dashboard"
              phase="Phase 4"
              description="Secure owner login, customer records and offers management will be built here."
            />
          }
        />
        <Route
          path="/admin"
          element={
            <PlaceholderPage
              title="Platform administration"
              phase="Phase 4"
              description="Only the platform administrator will be able to add cafés and create owner accounts. There is no public sign-up for this area."
            />
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

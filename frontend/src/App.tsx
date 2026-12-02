import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AssessmentPage } from './pages/AssessmentPage'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import { KnowledgePage } from './pages/KnowledgePage'
import { SettingsPage } from './pages/SettingsPage'
import { TextScannerPage } from './pages/TextScannerPage'
import { TrainingPage } from './pages/TrainingPage'
import { UrlScannerPage } from './pages/UrlScannerPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/url" element={<UrlScannerPage />} />
        <Route path="/text" element={<TextScannerPage />} />
        <Route path="/knowledge" element={<KnowledgePage />} />
        <Route path="/assessment" element={<AssessmentPage />} />
        <Route path="/training" element={<TrainingPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}

import { Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppShell } from './components/common/AppShell'
import { CoverGate } from './components/common/CoverPage'
import { useGameLoop } from './hooks/useGameLoop'
import { useLiveMarket } from './hooks/useLiveMarket'
import Home from './pages/Home'
import Lobby from './pages/Lobby'
import TablePage from './pages/Table'
import Profile from './pages/Profile'
import DevProgress from './pages/DevProgress'

export default function App() {
  useGameLoop()
  useLiveMarket()
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="lobby/:id" element={<Lobby />} />
          <Route path="table/:id" element={<TablePage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="dev/progress" element={<DevProgress />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
      <CoverGate />
    </MotionConfig>
  )
}

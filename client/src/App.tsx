import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/common/AppShell'
import { useGameLoop } from './hooks/useGameLoop'
import Home from './pages/Home'
import Lobby from './pages/Lobby'
import TablePage from './pages/Table'
import Profile from './pages/Profile'
import DevProgress from './pages/DevProgress'

export default function App() {
  useGameLoop()
  return (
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
  )
}

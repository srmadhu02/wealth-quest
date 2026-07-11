import { Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AvatarChat from './pages/AvatarChat.jsx'
import QuestBoard from './pages/QuestBoard.jsx'
import GoalTracker from './pages/GoalTracker.jsx'
import SkillTree from './pages/SkillTree.jsx'

export default function App() {
  return (
    <div className="min-h-screen bg-night font-body">
      <NavBar />
      <main className="w-[95%] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<Onboarding />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/avatar" element={<AvatarChat />} />
          <Route path="/quests" element={<QuestBoard />} />
          <Route path="/goals" element={<GoalTracker />} />
          <Route path="/skill-tree" element={<SkillTree />} />
        </Routes>
      </main>
    </div>
  )
}

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import Register from './pages/Register'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import Dashboard from './pages/Dashboard'
import SkillProfile from './pages/SkillProfile'
import Profile from './pages/Profile'
import UserDirectory from './pages/UserDirectory'
import BookSession from './pages/BookSession'
import SwapProposal from './pages/SwapProposal'
import Wallet from './pages/Wallet'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/users/:userId" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/skill-profile" element={<ProtectedRoute><SkillProfile /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><UserDirectory /></ProtectedRoute>} />
        <Route path="/book-session/:userId" element={<ProtectedRoute><BookSession /></ProtectedRoute>} />
        <Route path="/proposals" element={<ProtectedRoute><SwapProposal /></ProtectedRoute>} />
        <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />

        {/* Default Landing Page & Fallback */}
        <Route path="/" element={<Landing />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

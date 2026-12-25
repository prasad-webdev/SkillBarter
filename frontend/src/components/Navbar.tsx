import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/axios'

interface NotificationItem {
  id: string
  message: string
  isRead: boolean
  type: string
  createdAt: string
}

export default function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications')
      const list: NotificationItem[] = res.data.notifications || []
      setNotifications(list)
      setUnreadCount(
        typeof res.data.unreadCount === 'number'
          ? res.data.unreadCount
          : list.filter((n) => !n.isRead).length
      )
    } catch {
      // Ignore transient network errors during polling
    }
  }

  useEffect(() => {
    setMobileMenuOpen(false)
    fetchNotifications()
    const timer = setInterval(fetchNotifications, 15000)
    return () => clearInterval(timer)
  }, [location.pathname])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleOpenBell = () => {
    const next = !open
    setOpen(next)
    if (next) fetchNotifications()
  }

  const handleNotificationClick = async (item: NotificationItem) => {
    try {
      if (!item.isRead) {
        await api.patch(`/notifications/${item.id}/read`)
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        )
        setUnreadCount((c) => Math.max(0, c - 1))
      }
    } catch {}
    setOpen(false)
    if (item.type === 'PROPOSAL') {
      navigate('/proposals')
    } else if (item.type === 'PAYMENT') {
      navigate('/wallet')
    } else {
      navigate('/dashboard')
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch {}
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const navLinkClass = (path: string) =>
    location.pathname === path
      ? 'text-[#1e2670] bg-indigo-50 px-3 py-1.5 rounded-full font-semibold text-sm whitespace-nowrap'
      : 'text-gray-600 hover:text-[#1e2670] px-2.5 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap'

  const mobileLinkClass = (path: string) =>
    location.pathname === path
      ? 'block w-full text-left text-[#1e2670] bg-indigo-50 px-4 py-2.5 rounded-xl font-semibold text-sm'
      : 'block w-full text-left text-gray-700 hover:bg-indigo-50/60 hover:text-[#1e2670] px-4 py-2.5 rounded-xl text-sm font-medium transition-colors'

  const navLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/users', label: 'Find Users' },
    { to: '/proposals', label: 'Proposals' },
    { to: '/wallet', label: 'Wallet' },
    { to: '/skill-profile', label: 'My Skills' },
    { to: '/profile', label: 'Profile' },
  ]

  return (
    <nav className="bg-white/95 backdrop-blur-md shadow-sm border-b border-indigo-100 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link to="/dashboard" className="flex items-center shrink-0">
          <img
            src="/images/logo-wordmark.jpg"
            alt="SkillBarter"
            className="h-7 sm:h-8 object-contain"
          />
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-1 lg:gap-3">
          {navLinks.map((item) => (
            <Link key={item.to} to={item.to} className={navLinkClass(item.to)}>
              {item.label}
            </Link>
          ))}
        </div>

        {/* Right Controls: Notification Bell (Desktop + Mobile), Desktop Logout, Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Notification Bell Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                handleOpenBell()
              }}
              aria-label="Notifications"
              className="relative p-2 rounded-full hover:bg-indigo-50 text-gray-700 hover:text-[#1e2670] transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {open && (
              <div className="fixed left-3 right-3 top-[68px] sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-2xl border border-indigo-100 overflow-hidden z-30">
                <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between">
                  <span className="font-bold text-sm text-[#1e2670]">
                    Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs font-semibold text-[#1e2670] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-400">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50/50 transition-colors flex items-start gap-2.5 ${
                          n.isRead ? 'bg-white' : 'bg-blue-50/60'
                        }`}
                      >
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
                            n.isRead ? 'bg-gray-300' : 'bg-[#1e2670]'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs ${n.isRead ? 'text-gray-600' : 'font-semibold text-gray-900'}`}>
                            {n.message}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="hidden md:inline-flex text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Logout
          </button>

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setMobileMenuOpen((prev) => !prev)
            }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-gray-700 hover:bg-indigo-50 hover:text-[#1e2670] transition-colors"
          >
            {mobileMenuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-indigo-100 bg-white/95 backdrop-blur-md px-4 py-3 space-y-1 shadow-lg">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={mobileLinkClass(item.to)}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false)
              logout()
            }}
            className="w-full text-left text-red-600 hover:bg-red-50 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors mt-1"
          >
            Logout
          </button>
        </div>
      )}
    </nav>
  )
}

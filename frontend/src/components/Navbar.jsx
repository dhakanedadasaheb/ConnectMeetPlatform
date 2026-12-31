
import { UserButton, useAuth, useUser } from '@clerk/react'
import {
  BotIcon,
  Building2,
  FileTextIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  VideoIcon
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const API_URL = 'http://localhost:8080/api'

const Navbar = () => {
  const { isSignedIn, user } = useUser()
  const { getToken } = useAuth()
  const location = useLocation()
  const [hasOrganizationAccess, setHasOrganizationAccess] = useState(false)

  const userName = user?.fullName || user?.firstName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'User'

  useEffect(() => {
    let active = true

    const checkOrganizationMembership = async () => {
      if (!isSignedIn) {
        setHasOrganizationAccess(false)
        return
      }

      try {
        const token = await getToken()
        if (!token) return

        const response = await fetch(`${API_URL}/organization-members/my-membership`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (!response.ok) {
          if (active) setHasOrganizationAccess(false)
          return
        }

        const data = await response.json()

        if (active) {
          setHasOrganizationAccess(
            Array.isArray(data) &&
            data.some(item =>
              item.status === 'APPROVED' &&
              ['MEMBER', 'ORG_ADMIN'].includes(item.role)
            )
          )
        }
      } catch {
        if (active) setHasOrganizationAccess(false)
      }
    }

    checkOrganizationMembership()

    return () => {
      active = false
    }
  }, [isSignedIn, getToken])

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboardIcon },
    { path: '/sessions', label: 'Meetings', short: 'Meetings', icon: HistoryIcon },
    ...(hasOrganizationAccess
      ? [{ path: '/organization-meetings', label: 'Organization', short: 'Organization', icon: Building2 }]
      : []),
    { path: '/recordings', label: 'Recordings', short: 'Recordings', icon: VideoIcon },
    { path: '/notes', label: 'Meeting Notes', short: 'Notes', icon: FileTextIcon },
    { path: '/chatbot', label: 'Chatbot', short: 'Chatbot', icon: BotIcon }
  ]

  const navClass = (path) => `relative flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold whitespace-nowrap transition-all duration-300 ${
    location.pathname === path || (path === '/organization-meetings' && location.pathname.startsWith('/organization-meetings/'))
      ? 'text-blue-700 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm'
      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
  }`

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/70 bg-white/85 backdrop-blur-2xl">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16">
        <div className="min-h-[76px] flex items-center justify-between gap-4">
          <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0 group">
            <div className="relative w-10 h-10 flex items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 shadow-lg shadow-blue-600/25 group-hover:shadow-blue-600/40 group-hover:-translate-y-0.5 transition-all duration-300">
              <img src="/logo.svg" alt="ConnectMeet logo" className="w-7 h-7 object-contain" />
              <span className="absolute -inset-1 rounded-2xl border border-blue-400/20 group-hover:scale-110 transition-transform duration-300" />
            </div>
            <div className="flex flex-col">
              <span className="text-[21px] leading-tight font-extrabold tracking-tight text-slate-900">
                ConnectMeet<span className="text-blue-600">.</span>
              </span>
              <span className="hidden sm:block text-[9px] font-bold tracking-[2.2px] uppercase text-slate-400">
                Connect. Collaborate. Create.
              </span>
            </div>
          </Link>

          {isSignedIn && (
            <nav className="hidden lg:flex items-center gap-1 p-1.5 rounded-2xl border border-slate-200/70 bg-slate-50/80">
              {navItems.map(({ path, label, icon: Icon }) => (
                <Link key={path} to={path} className={navClass(path)}>
                  <Icon size={16} strokeWidth={2.2} />
                  <span>{label}</span>
                  {location.pathname === path && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-[3px] rounded-full bg-blue-600" />
                  )}
                </Link>
              ))}
            </nav>
          )}

          {isSignedIn && (
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-2.5 pl-3 pr-2.5 py-1.5 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="text-right max-w-32">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Welcome back</p>
                  <p className="text-sm font-bold text-slate-800 truncate">{userName}</p>
                </div>
                <div className="p-0.5 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100">
                  <UserButton afterSignOutUrl="/login" />
                </div>
              </div>
              <div className="md:hidden p-1 rounded-xl border border-slate-200 bg-white shadow-sm">
                <UserButton afterSignOutUrl="/login" />
              </div>
            </div>
          )}
        </div>

        {isSignedIn && (
          <nav className="lg:hidden flex items-center gap-2 pb-3 overflow-x-auto scrollbar-hide">
            {navItems.map(({ path, short, icon: Icon }) => (
              <Link key={path} to={path} className={navClass(path)}>
                <Icon size={16} strokeWidth={2.2} />
                <span>{short}</span>
                {location.pathname === path && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-[3px] rounded-full bg-blue-600" />
                )}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}

export default Navbar

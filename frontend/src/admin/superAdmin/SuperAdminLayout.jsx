
import { useClerk, useUser } from '@clerk/react'
import {
  Building2,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X
} from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

const navigation = [
  {
    name: 'Dashboard',
    path: '/super-admin',
    icon: LayoutDashboard,
    end: true
  },
  {
    name: 'Organizations',
    path: '/super-admin/organizations',
    icon: Building2
  },
  {
    name: 'Organization Requests',
    path: '/super-admin/requests',
    icon: ClipboardList
  },
  {
    name: 'Register Organization',
    path: '/super-admin/organization-register',
    icon: Building2
  }
]

export default function SuperAdminLayout() {
  const { signOut } = useClerk()
  const { user } = useUser()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      await signOut()
      toast.success('Logged out successfully')
      navigate('/super-admin/login', { replace: true })
    } catch (error) {
      console.error('Super Admin logout failed:', error)
      toast.error('Logout failed. Please try again.')
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#101b35] text-white transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold">ConnectMeet</h1>
              <p className="text-xs text-blue-300">Super Admin Portal</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pt-7 pb-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Platform Management
          </p>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-4">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon size={19} />
                  {item.name}
                </span>
                <ChevronRight size={16} />
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold">
              {user?.firstName?.charAt(0) || 'S'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {user?.fullName || 'Super Admin'}
              </p>
              <p className="truncate text-xs text-slate-400">
                {user?.primaryEmailAddress?.emailAddress || 'Administrator'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loggingOut ? (
              <span>Logging out...</span>
            ) : (
              <>
                <LogOut size={18} />
                Logout
              </>
            )}
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>
            <div>
              <p className="text-sm font-bold text-slate-800">Super Admin</p>
              <p className="text-xs text-slate-500">Platform Control Center</p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
            <ShieldCheck size={16} />
            Administrator
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

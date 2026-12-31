import { useClerk } from '@clerk/react'
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

const OrganizationAdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { signOut } = useClerk()
  const navigate = useNavigate()

  const navigation = [
    { name: 'Dashboard', path: '/organization-admin', icon: LayoutDashboard, end: true },
    { name: 'Members', path: '/organization-admin/members', icon: Users },
    { name: 'Meetings', path: '/organization-admin/meetings', icon: CalendarDays },
    { name: 'Permissions', path: '/organization-admin/permissions', icon: ShieldCheck }
  ]

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className='min-h-screen bg-[#f5f7fb] text-slate-900'>
      {sidebarOpen && (
        <div
          className='fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden'
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className='flex h-[84px] items-center justify-between border-b border-slate-100 px-6'>
          <div className='flex items-center gap-3'>
            <div className='flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/25'>
              <Building2 size={23} />
            </div>
            <div>
              <h1 className='text-xl font-extrabold tracking-tight text-slate-950'>ConnectMeet</h1>
              <p className='mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600'>Organization Portal</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className='rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 lg:hidden'>
            <X size={20} />
          </button>
        </div>

        <div className='px-5 py-8'>
          <div className='mb-5 flex items-center justify-between px-3'>
            <p className='text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400'>Workspace</p>
            <span className='rounded-full bg-blue-50 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-blue-600'>Admin</span>
          </div>
          <nav className='space-y-2'>
            {navigation.map(item => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `group relative flex items-center gap-3.5 rounded-2xl px-4 py-3.5 text-[13px] font-semibold transition-all duration-200 ${isActive ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600'}`}>
                        <Icon size={19} />
                      </span>
                      <span className='flex-1'>{item.name}</span>
                      {isActive ? <ChevronRight size={17} className='text-white/80' /> : <ChevronRight size={16} className='opacity-0 transition group-hover:translate-x-1 group-hover:opacity-50' />}
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className='mt-auto px-5 pb-5'>
          <div className='mb-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-indigo-50 to-white p-4'>
            <div className='mb-3 flex items-center gap-2'>
              <div className='flex h-8 w-8 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm'>
                <ShieldCheck size={17} />
              </div>
              <div>
                <p className='text-xs font-bold text-slate-800'>Admin Workspace</p>
                <p className='text-[10px] text-slate-500'>Organization management</p>
              </div>
            </div>
            <div className='flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600'>
              <CheckCircle2 size={13} />
              Secure portal
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className='flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-3 text-sm font-semibold text-slate-500 transition hover:border-red-100 hover:bg-red-50 hover:text-red-600'
          >
            <LogOut size={18} />
            Sign Out
          </button>
          <div className='mt-5 border-t border-slate-100 pt-4 text-center'>
            <p className='text-[10px] font-semibold tracking-wide text-slate-400'>CONNECTMEET ORGANIZATION PORTAL</p>
            <p className='mt-1 text-[10px] text-slate-300'>© 2026 ConnectMeet</p>
          </div>
        </div>
      </aside>

      <div className='min-h-screen lg:pl-[280px]'>
        <header className='sticky top-0 z-30 flex h-[84px] items-center justify-between border-b border-slate-200/70 bg-white/85 px-5 backdrop-blur-2xl sm:px-8 lg:px-10'>
          <div className='flex items-center gap-4'>
            <button onClick={() => setSidebarOpen(true)} className='rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 lg:hidden'>
              <Menu size={20} />
            </button>
            <div>
              <div className='flex items-center gap-2'>
                <h2 className='text-base font-extrabold tracking-tight text-slate-900 sm:text-lg'>Organization Portal</h2>
                <span className='hidden rounded-full bg-blue-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-blue-600 sm:inline-flex'>Management</span>
              </div>
              <p className='mt-1 text-xs text-slate-500'>Manage your organization on ConnectMeet</p>
            </div>
          </div>

          <div className='flex items-center gap-3'>
            <div className='hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 sm:flex'>
              <span className='h-2 w-2 rounded-full bg-emerald-500' />
              <span className='text-[11px] font-semibold text-emerald-700'>Workspace Active</span>
            </div>
            <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-extrabold text-white shadow-md shadow-blue-600/20'>
              A
            </div>
          </div>
        </header>

        <main className='mx-auto w-full max-w-[1600px] p-5 sm:p-7 lg:p-9'>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default OrganizationAdminLayout
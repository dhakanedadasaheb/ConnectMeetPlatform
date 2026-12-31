import { Toaster } from 'react-hot-toast'
import { Navigate, Route, Routes } from 'react-router-dom'
import OrganizationAdminDashboard from './admin/organizationAdmin/OrganizationAdminDashboard'
import OrganizationAdminLayout from './admin/organizationAdmin/OrganizationAdminLayout'
import OrganizationAdminProtectedRoute from './admin/organizationAdmin/OrganizationAdminProtectedRoute'
import OrganizationMembers from './admin/organizationAdmin/OrganizationMembers'
import OrganizationRegister from './admin/superAdmin/OrganizationRegister'
import OrganizationRequests from './admin/superAdmin/OrganizationRequests'
import Organizations from './admin/superAdmin/Organizations'
import SuperAdminDashboard from './admin/superAdmin/SuperAdminDashboard'
import SuperAdminLayout from './admin/superAdmin/SuperAdminLayout'
import SuperAdminLogin from './admin/superAdmin/SuperAdminLogin'
import SuperAdminProtectedRoute from './admin/superAdmin/SuperAdminProtectedRoute'
import ProtectedLayout from './components/ProtectedLayout'
import ProtectedRoute from './components/ProtectedRoute'
import AllMeetingNotes from './pages/AllMeetingNotes'
import Chatbot from './pages/Chatbot'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import MeetingRoom from './pages/MeetingRoom'
import OrganizationMeetings from './pages/OrganizationMeetings'
import Recordings from './pages/Recordings'
import Sessions from './pages/Sessions'

const OrganizationPermissions = () => {
  return (
    <div className='rounded-3xl border border-slate-200 bg-white p-8'>
      <h1 className='text-2xl font-bold text-slate-900'>Organization Permissions</h1>
      <p className='mt-2 text-sm text-slate-500'>
        Permission management will be available here.
      </p>
    </div>
  )
}

const App = () => {
  return (
    <>
      <Toaster position='top-right' />
      <Routes>
        <Route path='/login' element={<Login mode='login' />} />
        <Route path='/register' element={<Login mode='register' />} />
        <Route path='/super-admin/login' element={<SuperAdminLogin />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<ProtectedLayout />}>
            <Route path='/dashboard' element={<Dashboard />} />
            <Route path='/sessions' element={<Sessions />} />
            <Route path='/recordings' element={<Recordings />} />
            <Route path='/notes' element={<AllMeetingNotes />} />
            <Route path='/chatbot' element={<Chatbot />} />
          </Route>

          <Route path='/meeting/:meetingId' element={<MeetingRoom />} />

          <Route element={<SuperAdminProtectedRoute />}>
            <Route path='/super-admin' element={<SuperAdminLayout />}>
              <Route index element={<SuperAdminDashboard />} />
              <Route path='organizations' element={<Organizations />} />
              <Route path='requests' element={<OrganizationRequests />} />
              <Route path='organization-register' element={<OrganizationRegister />} />
            </Route>
          </Route>

          <Route element={<OrganizationAdminProtectedRoute />}>
            <Route path='/organization-admin' element={<OrganizationAdminLayout />}>
              <Route index element={<Navigate to='dashboard' replace />} />
              <Route path='dashboard' element={<OrganizationAdminDashboard />} />
              <Route path='members' element={<OrganizationMembers />} />
              <Route path='meetings' element={<OrganizationMeetings />} />
              <Route path='permissions' element={<OrganizationPermissions />} />
            </Route>
          </Route>
        </Route>

        <Route path='/' element={<Navigate to='/dashboard' replace />} />
        <Route path='*' element={<Navigate to='/dashboard' replace />} />
      </Routes>
    </>
  )
}

export default App
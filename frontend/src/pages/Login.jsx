
import { SignIn, SignUp, useUser } from '@clerk/react'
import { ArrowLeft, CheckCircle2, ShieldCheck, Users, Video, Zap } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'

const Login = ({ mode = 'login' }) => {
  const isRegister = mode === 'register'
  const { isLoaded, isSignedIn } = useUser()

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="h-10 w-10 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
      </div>
    )
  }

  if (isSignedIn) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-[1180px] min-h-[680px] grid lg:grid-cols-2 overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.10)]">
        <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-900 p-10 xl:p-14 text-white">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative z-10">
            <Link to="/login" className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/15 backdrop-blur">
                <Video size={25} />
              </div>
              <span className="text-2xl font-extrabold tracking-tight">
                ConnectMeet<span className="text-blue-300">.</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 my-12">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100 backdrop-blur">
              <Zap size={14} className="text-yellow-300" />
              Meetings made simple
            </div>
            <h1 className="max-w-lg text-4xl xl:text-5xl font-extrabold leading-[1.15] tracking-tight">
              {isRegister ? 'Start connecting with your team.' : 'Bring your team closer, wherever they are.'}
            </h1>
            <p className="mt-6 max-w-md text-sm xl:text-base leading-7 text-blue-100/90">
              A simple space for video meetings, collaboration, conversations, and productive teamwork.
            </p>

            <div className="mt-10 space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Video size={18} />
                </div>
                <span className="text-sm font-medium text-white/90">High-quality video meetings</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Users size={18} />
                </div>
                <span className="text-sm font-medium text-white/90">Real-time team collaboration</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <ShieldCheck size={18} />
                </div>
                <span className="text-sm font-medium text-white/90">Secure account authentication</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-6">
            <span className="text-xs text-blue-100/70">Connect. Collaborate. Create.</span>
            <span className="text-xs text-blue-100/70">© 2026 ConnectMeet</span>
          </div>
        </div>

        <div className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10 lg:px-10 xl:px-14">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/login" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
                <Video size={21} />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                ConnectMeet<span className="text-blue-600">.</span>
              </span>
            </Link>
            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
              {isRegister ? 'CREATE ACCOUNT' : 'WELCOME BACK'}
            </span>
          </div>

          <div className="mx-auto w-full max-w-[400px]">
            <Link to="/dashboard" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-blue-600">
              <ArrowLeft size={14} />
              Back to home
            </Link>

            <div className="mb-7">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                {isRegister ? <Users size={24} /> : <ShieldCheck size={24} />}
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                {isRegister ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {isRegister
                  ? 'Join ConnectMeet and start collaborating with your team.'
                  : 'Sign in to continue to your ConnectMeet workspace.'}
              </p>
            </div>

            <div className="flex justify-center">
              {isRegister ? (
                <SignUp
                  routing="path"
                  path="/register"
                  signInUrl="/login"
                  forceRedirectUrl="/dashboard"
                  appearance={{
                    elements: {
                      rootBox: 'w-full',
                      card: 'w-full shadow-none border-0 p-0',
                      headerTitle: 'hidden',
                      headerSubtitle: 'hidden',
                      footer: 'mt-5',
                      formButtonPrimary: 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20',
                      formFieldInput: 'rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-100',
                      socialButtonsBlockButton: 'rounded-xl border-slate-200 hover:bg-slate-50',
                      footerActionLink: 'text-blue-600 hover:text-blue-700'
                    }
                  }}
                />
              ) : (
                <SignIn
                  routing="path"
                  path="/login"
                  signUpUrl="/register"
                  forceRedirectUrl="/dashboard"
                  appearance={{
                    elements: {
                      rootBox: 'w-full',
                      card: 'w-full shadow-none border-0 p-0',
                      headerTitle: 'hidden',
                      headerSubtitle: 'hidden',
                      footer: 'mt-5',
                      formButtonPrimary: 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20',
                      formFieldInput: 'rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-100',
                      socialButtonsBlockButton: 'rounded-xl border-slate-200 hover:bg-slate-50',
                      footerActionLink: 'text-blue-600 hover:text-blue-700'
                    }
                  }}
                />
              )}
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
              <CheckCircle2 size={14} className="text-emerald-500" />
              Your account is protected with secure authentication.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login

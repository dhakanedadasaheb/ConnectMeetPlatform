
import { ArrowRightIcon, CalendarDaysIcon, VideoIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

const EmptySessions = () => {
  return (
    <div className='relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-white px-5 py-14 text-center shadow-sm transition-all duration-300 hover:border-blue-200 hover:shadow-[0_12px_35px_-15px_rgba(37,99,235,0.18)] sm:px-10 sm:py-20 xl:py-24'>
      <div className='pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-blue-100/50 blur-3xl' />
      <div className='pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-indigo-100/40 blur-3xl' />

      <div className='relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm'>
        <div className='absolute inset-2 rounded-2xl border border-blue-100/70' />
        <CalendarDaysIcon className='h-9 w-9 text-blue-600' />
        <div className='absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white bg-blue-600 text-white shadow-md'>
          <VideoIcon className='h-4 w-4' />
        </div>
      </div>

      <div className='relative'>
        <span className='mb-3 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700'>
          Meeting History
        </span>

        <h3 className='text-xl font-bold tracking-tight text-slate-900 sm:text-2xl'>
          No meeting history yet
        </h3>

        <p className='mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500'>
          Once you create or join meeting calls, your meeting sessions, participants, and chat logs will appear here.
        </p>
      </div>

      <Link
        to='/dashboard'
        className='group relative mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_5px_15px_-5px_rgba(37,99,235,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-[0_8px_20px_-5px_rgba(37,99,235,0.45)] focus:outline-none focus:ring-4 focus:ring-blue-100'
      >
        Start a Meeting
        <ArrowRightIcon className='h-4 w-4 transition-transform duration-200 group-hover:translate-x-1' />
      </Link>

      <p className='relative mt-4 text-xs text-slate-400'>
        Your meeting activity will be saved here.
      </p>
    </div>
  )
}

export default EmptySessions

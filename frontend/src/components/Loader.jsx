
import { VideoIcon } from "lucide-react"

const Loader = ({ text = "Loading..." }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-slate-50 text-slate-900">
      <div className="absolute -left-32 -top-32 size-96 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-indigo-200/30 blur-3xl" />

      <div className="relative flex flex-col items-center">
        <div className="relative flex size-24 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600 border-r-indigo-500" />
          <div className="absolute inset-3 rounded-full border border-blue-100/80 bg-white shadow-lg shadow-blue-500/10" />
          <VideoIcon className="relative z-10 size-8 text-blue-600" />
        </div>

        <div className="mt-7 flex flex-col items-center gap-2">
          <h2 className="text-lg font-bold tracking-tight text-slate-800">
            ConnectMeet
          </h2>
          <p className="text-sm font-medium text-slate-500 animate-pulse">
            {text}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-1.5">
          <span className="size-1.5 animate-pulse rounded-full bg-blue-600" />
          <span className="size-1.5 animate-pulse rounded-full bg-blue-500 [animation-delay:150ms]" />
          <span className="size-1.5 animate-pulse rounded-full bg-indigo-500 [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  )
}

export default Loader

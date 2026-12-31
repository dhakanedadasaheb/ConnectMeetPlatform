
import { Video } from 'lucide-react'

const Footer = () => {
  return (
    <footer className="w-full mt-auto bg-white border-t border-slate-100">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Video size={17} />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-800">
              ConnectMeet<span className="text-blue-600">.</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium text-center">
            © 2026 ConnectMeet. All rights reserved.
          </p>
          <p className="text-xs font-medium text-slate-500">
            Connect. Collaborate. Create.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer


import { Outlet } from 'react-router-dom'
import ChatbotWidget from './ChatbotWidget'
import Footer from './Footer'
import Navbar from './Navbar'

const ProtectedLayout = () => {
  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col font-sans bg-[url('/layout_bg.png')] bg-cover bg-center bg-no-repeat">
      <Navbar />
      <main className="flex-1 w-full">
        <Outlet />
      </main>
      <Footer />
      <ChatbotWidget />
    </div>
  )
}

export default ProtectedLayout

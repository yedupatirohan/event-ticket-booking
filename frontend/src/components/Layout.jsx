import { Outlet } from 'react-router-dom'

import Navbar from './Navbar'

export default function Layout() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-100 via-indigo-100 to-violet-200 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-[30rem] w-[30rem] rounded-full bg-indigo-400/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-fuchsia-400/25 blur-3xl" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(79,70,229,0.18) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div className="relative">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

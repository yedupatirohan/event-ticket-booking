import { Outlet } from 'react-router-dom'

// Decorative panel shown next to the Login and Register forms on wide screens.
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div aria-hidden="true" className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative z-10 text-white">
          <p className="mb-4 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1 text-sm backdrop-blur">
            Concerts &middot; Shows &middot; Festivals
          </p>
          <h2 className="text-5xl font-extrabold leading-tight tracking-tight">
            Your next unforgettable night starts here.
          </h2>
          <p className="mt-5 max-w-md text-lg text-indigo-100">
            Discover live events near you and reserve your seats in a few clicks.
          </p>
          <ul className="mt-10 space-y-4 text-indigo-50">
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">&#10003;</span>
              Instant seat confirmation
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">&#10003;</span>
              Fair booking, no double-selling
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">&#10003;</span>
              Easy cancellations before the show
            </li>
          </ul>
        </div>
      </aside>

      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  )
}

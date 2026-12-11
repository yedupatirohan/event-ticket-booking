// Dark gradient banner shared by the logged-in pages.
export default function PageHero({ eyebrow, title, subtitle }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-800 px-8 py-10 text-white shadow-lg">
      <div aria-hidden="true" className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-fuchsia-500/30 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-indigo-400/30 blur-3xl" />
      <div className="relative">
        <p className="mb-2 text-sm font-medium uppercase tracking-widest text-indigo-200">{eyebrow}</p>
        <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-xl text-indigo-100">{subtitle}</p>
      </div>
    </div>
  )
}

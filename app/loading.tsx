/**
 * NEW FILE. No loading.tsx existed anywhere in app/, so route
 * transitions had no visible in-between state.
 */
export default function GlobalLoading() {
  return (
    <div className="mx-auto flex max-w-7xl justify-center px-5 py-24 sm:px-8">
      <p className="text-sm font-semibold text-slate-500">Loading…</p>
    </div>
  );
}
export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white text-slate-900">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-3 shadow-sm">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
          SF
        </span>
        <div>
          <div className="text-xs font-bold text-slate-900">
            Initializing 3D India &amp; World Globe
          </div>
          <div className="text-[11px] text-slate-500">
            Syncing Open-Meteo, INSAT, USGS, GDELT &amp; CCTV feeds...
          </div>
        </div>
      </div>
    </div>
  );
}

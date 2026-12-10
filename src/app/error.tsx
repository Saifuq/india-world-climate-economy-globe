"use client";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center text-slate-900">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-slate-50/70 p-6 shadow-sm">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
          SF
        </div>
        <h2 className="font-editorial mt-3 text-xl font-semibold text-slate-950">
          Temporary Display Interruption
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          A telemetry layer or map tile took too long to respond ({error.message || "unexpected state"}).
          You can reset the workspace safely without losing live URL presets.
        </p>
        <button
          onClick={() => reset()}
          className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-950"
        >
          Reload Workspace
        </button>
      </div>
    </div>
  );
}

import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 text-slate-500 ${
        fullScreen ? 'min-h-screen bg-slate-50' : 'py-16'
      }`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

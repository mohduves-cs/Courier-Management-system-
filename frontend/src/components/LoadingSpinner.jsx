import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-navy-800" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

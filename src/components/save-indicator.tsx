'use client';

interface SaveIndicatorProps {
  status: 'idle' | 'saving' | 'saved' | 'error';
}

export default function SaveIndicator({ status }: SaveIndicatorProps) {
  if (status === 'idle') return null;

  return (
    <span className="text-xs font-medium font-data">
      {status === 'saving' && (
        <span className="text-amber-500">Saving...</span>
      )}
      {status === 'saved' && (
        <span className="text-green-500">Saved ✓</span>
      )}
      {status === 'error' && (
        <span className="text-red-500">Save error</span>
      )}
    </span>
  );
}

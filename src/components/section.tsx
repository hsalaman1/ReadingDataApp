'use client';

import { useState, ReactNode } from 'react';

interface SectionProps {
  title: string;
  children: ReactNode;
  color?: string;
  badge?: string | null;
  defaultOpen?: boolean;
}

export default function Section({
  title,
  children,
  color = '#3b82f6',
  badge,
  defaultOpen = true,
}: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mb-4 border border-slate-200 rounded-xl overflow-hidden bg-white">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-3.5 cursor-pointer flex items-center justify-between text-left"
        style={{
          background: color + '10',
          borderLeft: `4px solid ${color}`,
          borderBottom: open ? '1px solid #e2e8f0' : 'none',
        }}
      >
        <div className="flex items-center gap-2.5">
          <span className="font-heading text-base text-slate-900">{title}</span>
          {badge && (
            <span
              className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: color + '20', color }}
            >
              {badge}
            </span>
          )}
        </div>
        <span
          className="text-lg text-slate-400 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        >
          ▾
        </span>
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

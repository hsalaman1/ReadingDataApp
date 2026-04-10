'use client';

import { useState, useEffect } from 'react';
import { STUDENTS } from '@/lib/constants';
import { useRouter } from 'next/navigation';
import { getUpcomingPlansForStudent } from '@/lib/storage';

export default function Home() {
  const router = useRouter();
  const [planCounts, setPlanCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const counts: Record<string, number> = {};
    for (const s of STUDENTS) {
      counts[s.id] = getUpcomingPlansForStudent(s.id).length;
    }
    setPlanCounts(counts);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <div style={{ maxWidth: '500px' }} className="mx-auto px-5 py-10">
        <div className="text-center mb-10">
          <div
            className="text-xs font-semibold tracking-widest uppercase mb-2"
            style={{ color: '#3b82f6' }}
          >
            Reading Session
          </div>
          <h1 className="font-heading text-2xl text-slate-900 m-0">Data Collection</h1>
          <div className="text-sm text-slate-500 mt-2">Select a student to begin</div>
        </div>

        <div className="grid gap-3">
          {STUDENTS.filter((s) => s.is_active).map((student) => (
            <button
              key={student.id}
              onClick={() => router.push(`/session/setup?student=${student.id}`)}
              className="tap-target px-6 py-5 rounded-2xl bg-white cursor-pointer flex items-center justify-between"
              style={{
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div className="text-left">
                <div className="font-heading text-xl text-slate-900">
                  {student.name}
                  {(planCounts[student.id] || 0) > 0 && (
                    <span
                      className="ml-2 px-1.5 py-0.5 rounded-full text-xs font-semibold align-middle"
                      style={{ background: '#dbeafe', color: '#1e40af' }}
                    >
                      {planCounts[student.id]} plan{planCounts[student.id] > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>
              <div
                className="text-sm font-semibold"
                style={{ color: '#3b82f6' }}
              >
                →
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 flex justify-center gap-6">
          <button
            onClick={() => router.push('/plans')}
            className="text-xs text-slate-400 cursor-pointer bg-transparent border-none underline"
          >
            Plan Lessons
          </button>
          <button
            onClick={() => router.push('/history')}
            className="text-xs text-slate-400 cursor-pointer bg-transparent border-none underline"
          >
            View Session History
          </button>
        </div>
      </div>
    </div>
  );
}

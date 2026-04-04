'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { STUDENTS, READING_LEVEL_SHORT } from '@/lib/constants';
import { Session } from '@/lib/types';
import { getSessionsForStudent, getAllSessions } from '@/lib/storage';

function HistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentId = searchParams.get('student');

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedStudent, setSelectedStudent] = useState(studentId || '');

  useEffect(() => {
    if (selectedStudent) {
      setSessions(getSessionsForStudent(selectedStudent));
    } else {
      setSessions(getAllSessions().sort((a, b) => b.session_date.localeCompare(a.session_date)));
    }
  }, [selectedStudent]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div style={{ maxWidth: '600px' }} className="mx-auto px-5 py-5">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/')}
            className="bg-transparent border-none cursor-pointer text-sm font-semibold"
            style={{ color: '#3b82f6' }}
          >
            ← Back
          </button>
          <h2 className="font-heading text-xl m-0">Session History</h2>
          <div style={{ width: '40px' }} />
        </div>

        {/* Student filter */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <button
            onClick={() => setSelectedStudent('')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              !selectedStudent ? 'text-white' : 'text-slate-600 bg-white'
            }`}
            style={{
              background: !selectedStudent ? '#3b82f6' : undefined,
              border: !selectedStudent ? 'none' : '1px solid #e2e8f0',
            }}
          >
            All
          </button>
          {STUDENTS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedStudent(s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                selectedStudent === s.id ? 'text-white' : 'text-slate-600 bg-white'
              }`}
              style={{
                background: selectedStudent === s.id ? '#3b82f6' : undefined,
                border: selectedStudent === s.id ? 'none' : '1px solid #e2e8f0',
              }}
            >
              {s.initials}
            </button>
          ))}
        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-slate-400 text-sm">No sessions found</div>
            <button
              onClick={() => router.push('/')}
              className="mt-4 px-6 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-semibold cursor-pointer border-none"
            >
              Start a Session
            </button>
          </div>
        ) : (
          <div className="grid gap-2.5">
            {sessions.map((sess) => {
              const stu = STUDENTS.find((s) => s.id === sess.student_id);
              return (
                <button
                  key={sess.id}
                  onClick={() => router.push(`/session/${sess.id}/summary`)}
                  className="w-full px-4 py-3.5 rounded-xl bg-white cursor-pointer flex items-center justify-between text-left"
                  style={{ border: '1px solid #e2e8f0' }}
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {stu?.initials || 'Unknown'} — {sess.session_date}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {sess.status === 'completed' ? 'Completed' : 'In Progress'}
                      {sess.report ? ' · Report saved' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {stu && (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                          background:
                            stu.reading_level === 'emergent_early' ? '#fef3c7' : '#dbeafe',
                          color:
                            stu.reading_level === 'emergent_early' ? '#92400e' : '#1e40af',
                        }}
                      >
                        {READING_LEVEL_SHORT[stu.reading_level]}
                      </span>
                    )}
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        background: sess.status === 'completed' ? '#22c55e' : '#f59e0b',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-slate-500">Loading...</p>
        </div>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}

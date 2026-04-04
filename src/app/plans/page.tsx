'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { STUDENTS, READING_LEVEL_SHORT } from '@/lib/constants';
import { LessonPlan } from '@/lib/types';
import { getAllLessonPlans } from '@/lib/storage';

export default function PlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<LessonPlan[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');

  useEffect(() => {
    const allPlans = getAllLessonPlans();
    setPlans(allPlans);
  }, []);

  const filtered = selectedStudent
    ? plans.filter((p) => p.student_id === selectedStudent)
    : plans;

  // Sort: planned first (by date ascending), then used (by date descending)
  const sorted = [...filtered].sort((a, b) => {
    if (a.status === 'planned' && b.status !== 'planned') return -1;
    if (a.status !== 'planned' && b.status === 'planned') return 1;
    if (a.status === 'planned') return a.planned_date.localeCompare(b.planned_date);
    return b.planned_date.localeCompare(a.planned_date);
  });

  const today = new Date().toISOString().split('T')[0];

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
          <h2 className="font-heading text-xl m-0">Lesson Plans</h2>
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

        {sorted.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-slate-400 text-sm">No lesson plans yet</div>
            <div className="text-slate-400 text-xs mt-1">
              Create one to prepare for upcoming sessions
            </div>
          </div>
        ) : (
          <div className="grid gap-2.5 mb-5">
            {sorted.map((plan) => {
              const stu = STUDENTS.find((s) => s.id === plan.student_id);
              const isPast = plan.planned_date < today && plan.status === 'planned';
              return (
                <button
                  key={plan.id}
                  onClick={() => router.push(`/plans/${plan.id}`)}
                  className="w-full px-4 py-3.5 rounded-xl bg-white cursor-pointer flex items-center justify-between text-left"
                  style={{ border: '1px solid #e2e8f0' }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-slate-900">
                      {stu?.initials || 'Unknown'} — {plan.planned_date}
                    </div>
                    {plan.label && (
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {plan.label}
                      </div>
                    )}
                    {plan.config.phonics1_skill && (
                      <div className="text-xs text-slate-400 mt-0.5">
                        Phonics: {plan.config.phonics1_skill}
                        {plan.config.passage_title && ` | Passage: ${plan.config.passage_title}`}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-3">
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
                    {plan.status === 'used' ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{ background: '#dcfce7', color: '#166534' }}
                      >
                        Used
                      </span>
                    ) : isPast ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{ background: '#fef3c7', color: '#92400e' }}
                      >
                        Overdue
                      </span>
                    ) : plan.planned_date === today ? (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{ background: '#dbeafe', color: '#1e40af' }}
                      >
                        Today
                      </span>
                    ) : (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: '#3b82f6' }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Create new plan - student selection */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-500 mb-2 text-center">
            Create a new plan
          </div>
          <div className="grid gap-2">
            {STUDENTS.filter((s) => s.is_active).map((student) => (
              <button
                key={student.id}
                onClick={() => {
                  const planId = uuidv4();
                  router.push(`/plans/${planId}?student=${student.id}`);
                }}
                className="w-full px-4 py-3 rounded-xl bg-white cursor-pointer flex items-center justify-between"
                style={{ border: '1px dashed #cbd5e1' }}
              >
                <span className="text-sm font-semibold text-slate-700">
                  + Plan for {student.name}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-semibold"
                  style={{
                    background:
                      student.reading_level === 'emergent_early' ? '#fef3c7' : '#dbeafe',
                    color:
                      student.reading_level === 'emergent_early' ? '#92400e' : '#1e40af',
                  }}
                >
                  {READING_LEVEL_SHORT[student.reading_level]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

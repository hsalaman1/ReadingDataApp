'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { STUDENTS } from '@/lib/constants';
import { Student, LessonPlan, LessonPlanConfig } from '@/lib/types';
import {
  getLessonPlan,
  saveLessonPlan,
  deleteLessonPlan,
  getLastSessionConfig,
  getUpcomingPlansForStudent,
} from '@/lib/storage';
import SessionConfigForm from '@/components/session-config-form';
import Section from '@/components/section';
import { use } from 'react';

const defaultConfig: LessonPlanConfig = {
  phonics1_level: '',
  phonics1_lesson: '',
  phonics1_skill: '',
  phonics1_words: [],
  phonics2_level: '',
  phonics2_lesson: '',
  phonics2_skill: '',
  phonics2_words: [],
  passage_title: '',
  passage_skill: '',
  passage_level: '',
  ran_words: [],
  ran_phrases: [],
  comprehension_q1: '',
  comprehension_q2: '',
  comprehension_q3: '',
  show_lesson2: false,
};

function PlanEditContent({ planId }: { planId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentIdParam = searchParams.get('student');

  const [student, setStudent] = useState<Student | null>(null);
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [config, setConfig] = useState<LessonPlanConfig>(defaultConfig);
  const [plannedDate, setPlannedDate] = useState('');
  const [label, setLabel] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCopyPicker, setShowCopyPicker] = useState(false);

  useEffect(() => {
    const existing = getLessonPlan(planId);
    if (existing) {
      setPlan(existing);
      setConfig(existing.config);
      setPlannedDate(existing.planned_date);
      setLabel(existing.label || '');
      const stu = STUDENTS.find((s) => s.id === existing.student_id);
      setStudent(stu || null);
    } else if (studentIdParam) {
      // New plan
      setIsNew(true);
      const stu = STUDENTS.find((s) => s.id === studentIdParam);
      setStudent(stu || null);
      // Default to tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setPlannedDate(tomorrow.toISOString().split('T')[0]);

      // Pre-populate from most recent plan or last session
      if (stu) {
        const existingPlans = getUpcomingPlansForStudent(stu.id);
        if (existingPlans.length > 0) {
          const lastPlan = existingPlans[existingPlans.length - 1];
          setConfig(lastPlan.config);
        } else {
          const lastSections = getLastSessionConfig(stu.id);
          if (lastSections) {
            const newConfig = { ...defaultConfig };
            let phonicsIndex = 0;
            for (const section of lastSections) {
              const c = section.config as Record<string, unknown>;
              if (section.section_type === 'phonics_instruction') {
                if (phonicsIndex === 0) {
                  newConfig.phonics1_level = (c.level as string) || '';
                  newConfig.phonics1_lesson = (c.lesson as string) || '';
                  newConfig.phonics1_skill = (c.skill as string) || '';
                  newConfig.phonics1_words = (c.words as string[]) || [];
                } else {
                  newConfig.phonics2_level = (c.level as string) || '';
                  newConfig.phonics2_lesson = (c.lesson as string) || '';
                  newConfig.phonics2_skill = (c.skill as string) || '';
                  newConfig.phonics2_words = (c.words as string[]) || [];
                  newConfig.show_lesson2 = true;
                }
                phonicsIndex++;
              }
              if (section.section_type === 'passage_running_record') {
                newConfig.passage_title = (c.passage_title as string) || '';
                newConfig.passage_skill = (c.skill as string) || '';
                newConfig.passage_level = (c.level as string) || '';
              }
              if (section.section_type === 'fluency_ran_words') {
                newConfig.ran_words = (c.words as string[]) || [];
              }
              if (section.section_type === 'fluency_ran_phrases') {
                newConfig.ran_phrases = (c.phrases as string[]) || [];
              }
              if (section.section_type === 'comprehension') {
                const q = c.questions as Record<string, string> | undefined;
                if (q) {
                  newConfig.comprehension_q1 = q.concrete || '';
                  newConfig.comprehension_q2 = q.inference || '';
                  newConfig.comprehension_q3 = q.evaluate || '';
                }
              }
            }
            setConfig(newConfig);
          }
        }
      }
    }
  }, [planId, studentIdParam]);

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Plan not found</p>
      </div>
    );
  }

  const isUsed = plan?.status === 'used';
  const isEE = student.reading_level === 'emergent_early';

  const handleSave = () => {
    const today = new Date().toISOString().split('T')[0];
    const planData: LessonPlan = {
      id: planId,
      student_id: student.id,
      planned_date: plannedDate,
      created_at: plan?.created_at || today,
      updated_at: today,
      status: 'planned',
      label: label || undefined,
      config,
    };
    saveLessonPlan(planData);
    router.push('/plans');
  };

  const handleDelete = () => {
    deleteLessonPlan(planId);
    router.push('/plans');
  };

  const handleCopyToStudent = (targetStudentId: string) => {
    const targetStudent = STUDENTS.find((s) => s.id === targetStudentId);
    if (!targetStudent) return;
    const newId = uuidv4();
    const today = new Date().toISOString().split('T')[0];
    const copiedConfig = { ...config };
    // Clear comprehension if copying to E/E student
    if (targetStudent.reading_level === 'emergent_early') {
      copiedConfig.comprehension_q1 = '';
      copiedConfig.comprehension_q2 = '';
      copiedConfig.comprehension_q3 = '';
    }
    const newPlan: LessonPlan = {
      id: newId,
      student_id: targetStudentId,
      planned_date: plannedDate,
      created_at: today,
      updated_at: today,
      status: 'planned',
      label: label ? `${label} (copy)` : undefined,
      config: copiedConfig,
    };
    saveLessonPlan(newPlan);
    router.push(`/plans/${newId}`);
  };

  const handleCopyAsNew = () => {
    const newId = uuidv4();
    const today = new Date().toISOString().split('T')[0];
    const newPlan: LessonPlan = {
      id: newId,
      student_id: student.id,
      planned_date: today,
      created_at: today,
      updated_at: today,
      status: 'planned',
      label: label ? `${label} (copy)` : undefined,
      config,
    };
    saveLessonPlan(newPlan);
    router.push(`/plans/${newId}`);
  };

  const inputClass = 'w-full px-3.5 py-2.5 rounded-lg text-sm';
  const inputStyle = { border: '1px solid #cbd5e1' };

  return (
    <div className="min-h-screen bg-slate-50">
      <div style={{ maxWidth: '600px' }} className="mx-auto px-5 py-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push('/plans')}
            className="bg-transparent border-none cursor-pointer text-sm font-semibold"
            style={{ color: '#3b82f6' }}
          >
            ← Back
          </button>
          <div className="text-right">
            <div className="font-heading text-lg text-slate-900">{student.name}</div>
            <div className="text-xs text-slate-500">
              {isEE ? 'Emergent & Early' : 'Transitional & Fluent'}
            </div>
          </div>
        </div>

        <h2 className="font-heading text-xl text-slate-900 mb-5">
          {isUsed ? 'View Lesson Plan' : isNew ? 'New Lesson Plan' : 'Edit Lesson Plan'}
        </h2>

        {isUsed && (
          <div
            className="rounded-xl px-4 py-3 mb-4 text-xs"
            style={{ background: '#dcfce7', border: '1px solid #bbf7d0', color: '#166534' }}
          >
            This plan was used for a session on {plan?.planned_date}. It is read-only.
          </div>
        )}

        {/* Date */}
        <Section title="Planned Date" color="#6366f1">
          <input
            type="date"
            value={plannedDate}
            onChange={(e) => setPlannedDate(e.target.value)}
            className={inputClass}
            style={inputStyle}
            readOnly={isUsed}
          />
        </Section>

        {/* Label */}
        <Section title="Label (Optional)" color="#64748b">
          <input
            placeholder="e.g., Lesson 133 + aw passage"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={inputClass}
            style={inputStyle}
            readOnly={isUsed}
          />
        </Section>

        <SessionConfigForm
          config={config}
          onConfigChange={setConfig}
          readingLevel={student.reading_level}
          readOnly={isUsed}
        />

        {/* Actions */}
        <div className="grid gap-2.5 mt-2">
          {isUsed ? (
            <>
              <button
                onClick={handleCopyAsNew}
                className="w-full py-4 rounded-xl border-none text-white text-base font-bold cursor-pointer tap-target"
                style={{ background: '#3b82f6', boxShadow: '0 4px 12px rgba(59,130,246,0.3)' }}
              >
                Copy as New Plan
              </button>
              {plan?.used_session_id && (
                <button
                  onClick={() => router.push(`/session/${plan.used_session_id}/summary`)}
                  className="w-full py-3.5 rounded-xl text-slate-600 text-sm font-semibold cursor-pointer bg-white"
                  style={{ border: '1px solid #e2e8f0' }}
                >
                  View Session →
                </button>
              )}
            </>
          ) : (
            <>
              <button
                onClick={handleSave}
                className="w-full py-4 rounded-xl border-none text-white text-base font-bold cursor-pointer tap-target"
                style={{ background: '#22c55e', boxShadow: '0 4px 12px rgba(34,197,94,0.3)' }}
              >
                Save Plan
              </button>

              {/* Copy to another student */}
              <button
                onClick={() => setShowCopyPicker(!showCopyPicker)}
                className="w-full py-3.5 rounded-xl text-blue-600 text-sm font-semibold cursor-pointer bg-white"
                style={{ border: '1px solid #bfdbfe' }}
              >
                Copy to Another Student
              </button>

              {showCopyPicker && (
                <div
                  className="rounded-xl px-4 py-3 mb-1"
                  style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}
                >
                  <div className="text-xs text-slate-500 mb-2">Select a student:</div>
                  <div className="grid gap-1.5">
                    {STUDENTS.filter((s) => s.is_active && s.id !== student.id).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => handleCopyToStudent(s.id)}
                        className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer bg-white text-slate-700"
                        style={{ border: '1px solid #e2e8f0' }}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isNew && (
                <>
                  {!showDeleteConfirm ? (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full py-3.5 rounded-xl text-red-500 text-sm font-semibold cursor-pointer bg-white"
                      style={{ border: '1px solid #fecaca' }}
                    >
                      Delete Plan
                    </button>
                  ) : (
                    <div
                      className="rounded-xl px-4 py-3"
                      style={{ background: '#fef2f2', border: '1px solid #fecaca' }}
                    >
                      <div className="text-sm text-red-700 mb-2">
                        Delete this lesson plan?
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={handleDelete}
                          className="flex-1 py-2.5 rounded-lg border-none text-white text-sm font-semibold cursor-pointer"
                          style={{ background: '#ef4444' }}
                        >
                          Yes, Delete
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          className="flex-1 py-2.5 rounded-lg text-slate-600 text-sm font-semibold cursor-pointer bg-white"
                          style={{ border: '1px solid #e2e8f0' }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PlanEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: planId } = use(params);
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-slate-500">Loading...</p>
        </div>
      }
    >
      <PlanEditContent planId={planId} />
    </Suspense>
  );
}
